const TRENDS = {
  stores: { name: "점포 수", unit: "곳", up: "늘었습니다", down: "줄었습니다" },
  rent: { name: "월세 중간값", unit: "만 원", up: "올랐습니다", down: "내렸습니다" },
};
const trendRange = () => {
  const end = Math.max(...chosen().map(a => lastIndex(a[state.metric])), 1);
  return { end, from: Math.max(0, end - state.span + 1) };
};
const trendLines = () => {
  const { from, end } = trendRange(),
    out = [];
  for (const a of chosen()) {
    if (state.metric === "rent" && a.rentDeals < MIN_DEALS) continue;
    const same = state.metric === "rent" && out.find(l => l.a.rentUnit === a.rentUnit);
    if (same) {
      same.all.push(a);
      continue;
    }
    const pts = a[state.metric].map((v, i) => ({ i, v })).filter(p => p.v != null && p.i >= from && p.i <= end);
    if (pts.length < 2) continue;
    const s = pts[0],
      e = pts.at(-1);
    out.push({ a, all: [a], name: state.metric === "rent" ? unitName(a) : a.name, pts, s, e, pct: ((e.v - s.v) / s.v) * 100 });
  }
  return out;
};

let hover = null;
const drawChart = () => {
  const svg = $("chart"),
    W = svg.clientWidth,
    H = svg.clientHeight;
  if (!W) return;
  const ls = trendLines(),
    M = TRENDS[state.metric],
    { from, end } = trendRange(),
    n = end - from;
  const all = ls.flatMap(l => l.pts.map(p => p.v));
  $("tip").hidden = true;
  $("axisNote").textContent = "";
  if (!all.length) {
    svg.innerHTML = `<text x="0" y="40">거래가 적어 그릴 수 있는 자료가 없습니다.</text>`;
    return;
  }
  const lo0 = Math.min(...all),
    hi0 = Math.max(...all);
  const step = [1, 2, 5, 10, 20, 50, 100, 200, 250, 500].find(s => (hi0 - lo0) / s <= 5) || 1000;
  const lo = Math.floor(lo0 / step - 0.2) * step,
    hi = Math.ceil(hi0 / step + 0.2) * step;
  $("axisNote").textContent = lo === 0 ? "" : "세로축은 0부터 시작하지 않습니다. ";
  const L = hi >= 10000 ? 56 : 44,
    R = W < 600 ? 88 : 132,
    T = 16,
    B = 32;
  const x = i => L + ((i - from) / n) * (W - L - R),
    y = v => T + ((hi - v) / (hi - lo)) * (H - T - B);
  let g = "";
  for (let v = lo; v <= hi; v += step)
    g += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="#e4e6ea"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${format(v)}</text>`;
  const every = Math.ceil((n + 1) / Math.max(2, Math.floor((W - L - R) / 52)));
  for (let i = end; i >= from; i -= every) g += `<text x="${x(i)}" y="${H - 8}" text-anchor="middle">${QUARTERS[i]}</text>`;
  const tags = ls.map(l => ({ l, y: y(l.e.v) })).sort((p, q) => p.y - q.y);
  tags.forEach((t, i) => {
    if (i) t.y = Math.max(t.y, tags[i - 1].y + 50);
  });
  const over = tags.at(-1).y + 22 - (H - B);
  if (over > 0) tags.forEach(t => (t.y -= over));
  for (const { l, y: ty } of tags) {
    const { c, w, dash } = lineStyle(l.a);
    g += `<polyline points="${l.pts.map(p => `${x(p.i)},${y(p.v)}`).join(" ")}" fill="none" stroke="${c}" stroke-width="${w}" stroke-dasharray="${dash}" stroke-linejoin="round" stroke-linecap="round"/>`;
    for (const p of [l.s, l.e]) g += `<circle cx="${x(p.i)}" cy="${y(p.v)}" r="5" fill="${c}" stroke="#fff" stroke-width="2"/>`;
    const one = signShape(l.name, "", 26),
      sp = one.w <= R - 12 ? one : smallSignShape(l.name, "", R - 12);
    g += `<g class="sg" transform="translate(${W - R + 12} ${Math.max(0, ty + 6 - sp.h)})">${sp.g}</g><text x="${W - R + 16}" y="${Math.max(sp.h + 17, ty + 23)}">${format(l.e.v)}${M.unit}</text>`;
  }
  svg.innerHTML = g + `<line id="hair" y1="${T}" y2="${H - B}" stroke="#1b1d22" visibility="hidden"/>`;
  svg.setAttribute(
    "aria-label",
    `${M.name} 분기별 변화. ` + ls.map(l => `${l.name} ${format(l.s.v)}에서 ${format(l.e.v)}${M.unit}`).join(", "),
  );
  drawChart.show = i => {
    hover = i;
    const h = $("hair"),
      tip = $("tip");
    if (i == null) {
      h.setAttribute("visibility", "hidden");
      tip.hidden = true;
      return;
    }
    h.setAttribute("x1", x(i));
    h.setAttribute("x2", x(i));
    h.setAttribute("visibility", "visible");
    tip.innerHTML =
      `${quarterName(QUARTERS[i])}` +
      ls
        .map(l => {
          const p = l.pts.find(p => p.i === i);
          return `<div>${lineKey(l.a)}<b class="num">${p ? format(p.v) + M.unit : "자료 없음"}</b>${escapeHtml(l.name)}</div>`;
        })
        .join("");
    tip.hidden = false;
    tip.style.left = Math.max(0, Math.min(W - tip.offsetWidth, x(i) > W / 2 ? x(i) - tip.offsetWidth - 12 : x(i) + 12)) + "px";
  };
  drawChart.at = px => Math.max(from, Math.min(end, from + Math.round(((px - L) / (W - L - R)) * n)));
};
const drawChange = () => {
  const M = TRENDS[state.metric],
    ls = trendLines(),
    as = chosen();
  const seg = (id, cur, xs) =>
    ($(id).innerHTML = xs.map(([v, t]) => `<button data-${id}="${v}" aria-pressed="${v === cur}">${t}</button>`).join(""));
  seg("metric", state.metric, [
    ["stores", "점포 수"],
    ["rent", "월세"],
  ]);
  seg("span", state.span, [
    [8, "최근 8분기"],
    [12, "전체 기간"],
  ]);
  const big = [...ls].sort((p, q) => Math.abs(q.pct) - Math.abs(p.pct));
  const what = state.metric === "stores" ? "점포가" : "월세가";
  $("chTitle").textContent = big[0]
    ? `${josa(big[0].name, "은/는")} ${what} ${changeText(big[0], M)}`
    : `${M.name} 변화를 판단하기 어렵습니다`;
  $("chName").textContent = `${M.name} (${M.unit})`;
  const gaps = [];
  for (const a of as) if (lastIndex(a[state.metric]) < 0) gaps.push(`${josa(a.name, "은/는")} ${M.name} 자료가 없습니다.`);
  if (state.metric === "rent") {
    gaps.push("월세는 행정동별 자료가 없어 법정동이나 구 전체 값을 보여 줍니다.");
    gaps.push("고른 지불 방식과 방 크기에 상관없이, 반전세를 포함한 40㎡ 이하 월세 계약의 변화입니다.");
    for (const l of ls)
      if (l.all.length > 1) gaps.push(`${josa(joinNames(l.all), "은/는")} 같은 ${l.name} 자료라 선이 하나입니다.`);
    for (const l of ls)
      if (l.a.rentDeals < 30)
        gaps.push(`${josa(l.name, "은/는")} 최근 분기 거래가 ${l.a.rentDeals}건이라 값이 크게 흔들릴 수 있습니다.`);
  }
  for (const a of as)
    if (state.metric === "rent" && lastIndex(a.rent) >= 0 && a.rentDeals < MIN_DEALS)
      gaps.push(`${josa(a.name, "은/는")} 거래가 ${a.rentDeals}건뿐이라 월세 그래프에 넣지 않았습니다.`);
  for (const l of ls)
    if (l.s.i > trendRange().from)
      gaps.push(`${josa(l.name, "은/는")} ${quarterName(QUARTERS[l.s.i])}부터 자료가 있어 있는 기간만 보여 줍니다.`);
  $("gaps").textContent = gaps.join(" ");
  const st = big
    .slice(0, 2)
    .map(
      (l, i) =>
        `${i && l.s.i === big[0].s.i ? "같은 기간" : `${quarterName(QUARTERS[l.s.i])}부터 ${quarterName(QUARTERS[l.e.i])}까지`} ${escapeHtml(l.name)}의 ${josa(M.name, "은/는")} ${changeText(l, M)}.`,
    );
  st.push("이 자료만으로 바뀐 이유나 앞으로의 변화는 알 수 없습니다.");
  $("story").innerHTML = st.map(t => `<p>${t}</p>`).join("");
  $("delta").innerHTML =
    `<thead><tr><th>동네</th><th>${M.name} 변화</th><th>최근 1년 개업 점포</th><th>최근 1년 폐업 점포</th></tr></thead><tbody>` +
    as
      .map(a => {
        const l = ls.find(l => l.all.includes(a)),
          cnt = v => (v == null ? "자료 없음" : `${format(v)}곳`);
        return `<tr><th scope="row">${l ? lineKey(l.a) : lineKey(a)}<span class="vh">${escapeHtml(a.name)}</span>${dongSign(a, 28, $("delta").clientWidth / 4 - (isPhone() ? 8 : 52))}</th><td>${l ? `<b>${l.pct > 0 ? "+" : l.pct < 0 ? "−" : ""}${percent(l.pct)}</b><br><span class="sub">${format(l.s.v)} → ${format(l.e.v)}</span>` : state.metric === "rent" && lastIndex(a.rent) >= 0 ? "판단 어려움" : "자료 없음"}</td><td>${cnt(a.opened)}</td><td>${cnt(a.closed)}</td></tr>`;
      })
      .join("") +
    "</tbody>";
  $("raw").innerHTML =
    `<thead><tr><th>분기</th>${ls.map(l => `<th>${escapeHtml(l.name)}</th>`).join("")}</tr></thead><tbody>` +
    QUARTERS.slice(trendRange().from, trendRange().end + 1)
      .map((q, j) => {
        const i = trendRange().from + j;
        return `<tr><th scope="row">${q}</th>${ls
          .map(l => {
            const p = l.pts.find(p => p.i === i);
            return `<td>${p ? format(p.v) : "자료 없음"}</td>`;
          })
          .join("")}</tr>`;
      })
      .join("") +
    "</tbody>";
  $("helped").setAttribute("aria-pressed", state.helped);
  $("helped").textContent = state.helped ? "도움이 됐다고 표시함" : "선택에 도움이 됐어요";
  drawChart();
};

$("helped").addEventListener("click", () => {
  state.helped = !state.helped;
  draw();
});

const chart = $("chart");
chart.addEventListener("pointermove", e => drawChart.show?.(drawChart.at(e.clientX - chart.getBoundingClientRect().left)));
chart.addEventListener("pointerdown", e => drawChart.show?.(drawChart.at(e.clientX - chart.getBoundingClientRect().left)));
chart.addEventListener("pointerleave", () => drawChart.show?.(null));
chart.addEventListener("blur", () => drawChart.show?.(null));
chart.addEventListener("keydown", e => {
  const s = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
  if (!s) return;
  e.preventDefault();
  const { from: min, end: max } = trendRange();
  drawChart.show?.(Math.max(min, Math.min(max, (hover ?? max + 1) + s)));
});
Object.assign(ACTIONS, {
  metric: v => {
    state.metric = v;
    draw();
    focusOn(`[data-metric="${v}"]`);
  },
  span: v => {
    state.span = Number(v);
    draw();
    focusOn(`[data-span="${v}"]`);
  },
});
