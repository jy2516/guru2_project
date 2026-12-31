const map = $("map");
let box = null,
  anim = 0;
const bounds = {};
const guBounds = id =>
  (bounds[id] ||= (() => {
    const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
    p.setAttribute("d", findGu(id).d);
    map.append(p);
    const b = p.getBBox();
    p.remove();
    return b;
  })());
const mapTarget = () => {
  const b = state.gu ? guBounds(state.gu) : { x: 0, y: 0, width: MAP_SIZE[0], height: MAP_SIZE[1] };
  const W = map.clientWidth,
    H = map.clientHeight,
    top = 72,
    side = W < 600 ? 12 : 40,
    foot = 28;
  const k = Math.max(b.width / (W - side * 2), b.height / (H - top - foot));
  return { x: b.x + b.width / 2 - (W * k) / 2, y: b.y + b.height / 2 - (top + (H - top - foot) / 2) * k, w: W * k, h: H * k };
};
const setMapBox = b => {
  box = b;
  map.setAttribute("viewBox", `${b.x} ${b.y} ${b.w} ${b.h}`);
};
const drawMap = move => {
  if (!map.clientWidth) return;
  const on = new Set(state.areas),
    t = mapTarget();
  map.classList.toggle("near-pale", !!state.gu);
  $("shapes").innerHTML =
    GU.map(g => `<path d="${g.d}" class="gu${g.id === state.gu ? " cur" : ""}" data-gu="${g.id}"/>`).join("") +
    DONG.filter(d => d.gu === state.gu || on.has(d.id))
      .map(d => `<path d="${d.d}" class="dong${on.has(d.id) ? " on" : ""}" data-area="${d.id}"/>`)
      .join("");
  $("where").textContent = state.gu ? findGu(state.gu).name : "서울 전체";
  $("zoomout").hidden = !state.gu;
  cancelAnimationFrame(anim);
  if (move && box && !matchMedia("(prefers-reduced-motion:reduce)").matches) {
    $("labels").innerHTML = "";
    const f = box,
      t0 = performance.now();
    const step = now => {
      const p = Math.min(1, (now - t0) / 320),
        e = 1 - (1 - p) ** 3,
        m = c => f[c] + (t[c] - f[c]) * e;
      setMapBox({ x: m("x"), y: m("y"), w: m("w"), h: m("h") });
      p < 1 ? (anim = requestAnimationFrame(step)) : drawLabels();
    };
    anim = requestAnimationFrame(step);
  } else {
    setMapBox(t);
    drawLabels();
  }
};
const drawLabels = () => {
  const small = map.clientWidth < 600,
    th = small ? 26 : 28;
  const k = box.w / map.clientWidth,
    on = new Set(state.areas),
    tags = [];
  const add = (at, p, attr, cls, name, pressed) =>
    tags.push({
      ax: (at[0] - box.x) / k,
      ay: (at[1] - box.y) / k,
      x: (at[0] - box.x) / k,
      y: (at[1] - box.y) / k,
      p,
      attr,
      cls,
      name,
      pressed,
    });
  if (state.gu) {
    for (const d of DONG)
      if (d.gu === state.gu)
        add(
          d.at,
          signShape(d.name, "", on.has(d.id) ? (small ? 28 : 34) : th),
          `data-area="${d.id}"`,
          on.has(d.id) ? "on" : "",
          d.name,
          on.has(d.id),
        );
  } else for (const g of GU) add(g.at, signShape(g.name, "", th), `data-gu="${g.id}"`, "", g.name);
  for (let n = 0; n < 200; n++) {
    let hit = false;
    for (let i = 0; i < tags.length; i++)
      for (let j = i + 1; j < tags.length; j++) {
        const a = tags[i],
          b = tags[j],
          dx = (a.p.w + b.p.w) / 2 + 3 - Math.abs(a.x - b.x),
          dy = (a.p.h + b.p.h) / 2 + 3 - Math.abs(a.y - b.y);
        if (dx <= 0 || dy <= 0) continue;
        hit = true;
        if (dy <= dx) {
          const s = ((a.y <= b.y ? -1 : 1) * dy) / 2;
          a.y += s;
          b.y -= s;
        } else {
          const s = ((a.x <= b.x ? -1 : 1) * dx) / 2;
          a.x += s;
          b.x -= s;
        }
      }
    for (const t of tags) {
      t.x = Math.max(t.p.w / 2 + 2, Math.min(map.clientWidth - t.p.w / 2 - 2, t.x));
      t.y = Math.max(t.p.h / 2 + 64, Math.min(map.clientHeight - t.p.h / 2 - 2, t.y));
    }
    if (!hit) break;
  }
  const clear = (x, y, t) =>
    tags.every(b => Math.abs(b.x - x) > (b.p.w + textWidth(t, 14)) / 2 + 2 || Math.abs(b.y - y + 5) > b.p.h / 2 + 9);
  const near = state.gu
    ? GU.filter(g => g.id !== state.gu)
        .map(g => {
          const x = (g.at[0] - box.x) / k,
            y = (g.at[1] - box.y) / k;
          return x > 50 && y > 70 && x < map.clientWidth - 50 && y < map.clientHeight - 20 && clear(x, y, g.name)
            ? `<text class="near" x="${x}" y="${y}">${g.name}</text>`
            : "";
        })
        .join("")
    : "";
  $("labels").setAttribute("transform", `translate(${box.x} ${box.y}) scale(${k})`);
  $("labels").innerHTML =
    near +
    tags
      .map(
        t =>
          `<g class="tag ${t.cls}" ${t.attr} role="button" tabindex="0" aria-label="${escapeHtml(t.name)}"${t.pressed == null ? "" : ` aria-pressed="${t.pressed}"`} transform="translate(${t.x - t.p.w / 2} ${t.y - t.p.h / 2})">${t.p.g}</g>`,
      )
      .join("");
};

let messageTimer = 0;
const showMessage = t => {
  clearTimeout(messageTimer);
  $("full").textContent = t;
  messageTimer = setTimeout(() => ($("full").textContent = ""), 5000);
};
const toggleArea = id => {
  if (state.areas.includes(id)) {
    state.areas = state.areas.filter(x => x !== id);
    showMessage("");
  } else if (state.areas.length === 3) showMessage("세 곳까지 비교할 수 있습니다. 하나를 빼고 다시 고르세요.");
  else {
    state.slot[id] = [1, 2, 3].find(n => !state.areas.some(x => state.slot[x] === n));
    state.areas.push(id);
    showMessage("");
  }
  draw();
};
document.addEventListener("keydown", e => {
  const t = e.target.closest?.(".tag");
  if (t && (e.key === "Enter" || e.key === " ")) {
    e.preventDefault();
    t.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  }
});
$("dongs").innerHTML = DONG.map(d => `<option value="${findGu(d.gu).name} ${d.name}">`).join("");
$("find").addEventListener("input", e => {
  const q = e.target.value.trim(),
    d = DONG.find(d => `${findGu(d.gu).name} ${d.name}` === q);
  if (d) {
    e.target.value = "";
    state.gu = d.gu;
    if (!state.areas.includes(d.id)) toggleArea(d.id);
    draw(true);
  }
});
$("find").addEventListener("keydown", e => {
  if (e.key !== "Enter") return;
  const q = e.target.value.trim(),
    xs = q ? DONG.filter(d => d.name.includes(q)) : [];
  if (!xs.length) return showMessage("그런 이름의 동을 찾지 못했습니다.");
  state.gu = xs[0].gu;
  e.target.value = "";
  if (xs.length === 1 && !state.areas.includes(xs[0].id)) toggleArea(xs[0].id);
  draw(true);
});
$("go").addEventListener("click", () => goTo("compare"));
$("clear").addEventListener("click", () => {
  Object.assign(state, { areas: [], slot: {}, pick: null });
  draw();
  showMessage("고른 동네를 모두 뺐습니다. 조건은 그대로 있습니다.");
});
const showMap = () => document.querySelector(".mapbox").scrollIntoView();
$("toMap").addEventListener("click", showMap);
$("zoomout").addEventListener("click", () => {
  showMessage("");
  state.gu = null;
  draw(true);
});
Object.assign(ACTIONS, {
  gu: id => {
    showMessage("");
    state.gu = id;
    draw(true);
    focusOn(".tag[data-area]");
  },
  area: (id, _, el) => {
    toggleArea(id);
    if (el.matches(".tag")) focusOn(`.tag[data-area="${id}"]`);
  },
});
