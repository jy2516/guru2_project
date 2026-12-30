const NAVY = "#003764";
const pen = document.createElement("canvas").getContext("2d");
const textWidth = (t, size) => {
  pen.font = `700 ${size}px Pretendard, sans-serif`;
  return pen.measureText(t).width;
};
const toPoints = p => p.map(q => q.map(n => n.toFixed(1)).join()).join(" ");
const signShape = (text, sub, h, dir = "both", bg = NAVY, fg = "#fff") => {
  const fs = h * (sub ? 0.4 : 0.5),
    ss = h * 0.24,
    tip = h * 0.3;
  const l = dir === "both" || dir === "left" ? tip : 0,
    r = dir === "both" || dir === "right" ? tip : 0;
  const w = Math.max(textWidth(text, fs), sub ? textWidth(sub, ss) : 0) + h * 0.7 + l + r;
  const shape = k => [
    [l + (l ? k * 0.5 : k), k],
    [w - r - (r ? k * 0.5 : k), k],
    ...(r ? [[w - k * 1.3, h / 2]] : []),
    [w - r - (r ? k * 0.5 : k), h - k],
    [l + (l ? k * 0.5 : k), h - k],
    ...(l ? [[k * 1.3, h / 2]] : []),
  ];
  const cx = l + (w - l - r) / 2,
    j = `stroke-linejoin="round"`;
  return {
    w,
    h,
    g: `<polygon points="${toPoints(shape(h * 0.04))}" fill="${bg}" stroke="${bg}" stroke-width="${h * 0.08}" ${j}/><polygon points="${toPoints(shape(h * 0.1))}" fill="none" stroke="${fg}" stroke-width="${Math.max(1, h * 0.045)}" ${j}/>
    <text x="${cx}" y="${sub ? h * 0.52 : h * 0.675}" font-size="${fs}" fill="${fg}">${escapeHtml(text)}</text>${sub ? `<text x="${cx}" y="${h * 0.8}" font-size="${ss}" fill="${fg}">${escapeHtml(sub)}</text>` : ""}`,
  };
};
const sign = (text, sub, h, dir, bg, fg) => {
  const p = signShape(text, sub, h, dir, bg, fg);
  return `<svg class="sign" width="${p.w.toFixed(1)}" height="${h}" viewBox="0 0 ${p.w.toFixed(1)} ${h}" aria-hidden="true">${p.g}</svg>`;
};
const drawSign = p =>
  `<svg class="sign" width="${p.w.toFixed(1)}" height="${p.h.toFixed(1)}" viewBox="0 0 ${p.w.toFixed(1)} ${p.h.toFixed(1)}" aria-hidden="true">${p.g}</svg>`;
const splitName = t => {
  const m = t.match(/^(\D{2,}?)(제?\d.*)$/);
  if (m && m[2].length <= 6) return [m[1], m[2]];
  const cuts = [...t].map((c, i) => (c === "·" ? i + 1 : 0)).filter(Boolean),
    at = cuts.sort((a, b) => Math.abs(a - t.length / 2) - Math.abs(b - t.length / 2))[0] || Math.ceil(t.length / 2);
  return [t.slice(0, at), t.slice(at)];
};
const smallSignShape = (text, sub, max) => {
  const tip = 9,
    pad = 12,
    wide = (ls, fs) => Math.max(...ls.map(l => textWidth(l, fs)), sub ? textWidth(sub, 11) : 0) + 2 * (tip + pad / 2);
  let lines = [text],
    fs = [16, 15, 14, 13].find(f => wide([text], f) <= max);
  if (!fs) {
    lines = splitName(text);
    fs = [14, 13, 12].find(f => wide(lines, f) <= max) || 11;
  }
  const w = wide(lines, fs),
    lh = fs * 1.2,
    h = 14 + lines.length * lh + (sub ? 13 : 0);
  const shape = k => [
    [tip + k * 0.5, k],
    [w - tip - k * 0.5, k],
    [w - k * 1.2, h / 2],
    [w - tip - k * 0.5, h - k],
    [tip + k * 0.5, h - k],
    [k * 1.2, h / 2],
  ];
  return {
    w,
    h,
    g: `<polygon points="${toPoints(shape(1.2))}" fill="${NAVY}" stroke="${NAVY}" stroke-width="2.4" stroke-linejoin="round"/><polygon points="${toPoints(shape(3.6))}" fill="none" stroke="#fff" stroke-width="1.3" stroke-linejoin="round"/>${lines.map((l, i) => `<text x="${w / 2}" y="${7 + lh * i + fs * 0.95}" font-size="${fs}" fill="#fff">${escapeHtml(l)}</text>`).join("")}${sub ? `<text x="${w / 2}" y="${h - 9}" font-size="11" fill="#fff">${escapeHtml(sub)}</text>` : ""}`,
  };
};
const dongSign = (a, h, max = Infinity) => {
  const sub = h >= 40 ? a.gu : "",
    p = signShape(a.name, sub, h);
  return drawSign(p.w <= max ? p : smallSignShape(a.name, sub, max));
};
const house = (top, main, h, bg = NAVY, fg = "#fff", edge = fg === "#fff" ? bg : fg) => {
  const fs = h * 0.25,
    ts = h * 0.16,
    w = Math.max(textWidth(main, fs), textWidth(top, ts)) + h * 0.36,
    roof = h * 0.17;
  const shape = k => [
    [k, roof + k * 0.6],
    [w / 2, k],
    [w - k, roof + k * 0.6],
    [w - k, h - k],
    [k, h - k],
  ];
  return `<svg class="sign" width="${w.toFixed(1)}" height="${h}" viewBox="0 0 ${w.toFixed(1)} ${h}" aria-hidden="true"><polygon points="${toPoints(shape(h * 0.03))}" fill="${bg}" stroke="${edge}" stroke-width="${h * 0.05}" stroke-linejoin="round"/><polygon points="${toPoints(shape(h * 0.07))}" fill="none" stroke="${fg}" stroke-width="${h * 0.022}" stroke-linejoin="round"/>
    <path d="M${h * 0.07} ${h * 0.47}H${w - h * 0.07}" stroke="${fg}" stroke-width="${h * 0.022}"/><text x="${w / 2}" y="${h * 0.385}" font-size="${ts}" fill="${fg}">${escapeHtml(top)}</text><text x="${w / 2}" y="${h * 0.785}" font-size="${fs}" fill="${fg}">${escapeHtml(main)}</text></svg>`;
};
