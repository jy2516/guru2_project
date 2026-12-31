const currentView = () => {
  const v = location.hash.slice(1);
  return v === "type" || (["compare", "change"].includes(v) && state.areas.length > 1) || v === "check" ? v : "start";
};
const draw = move => {
  const v = currentView();
  state.areas = state.areas.filter(id => getArea(id) && state.slot[id]);
  if (!state.areas.includes(state.pick)) state.pick = null;
  for (const n of ["start", "compare", "change", "type", "check"]) {
    $("v-" + n).hidden = n !== v;
    const l = document.querySelector(`nav a[href="#${n}"]`);
    v === n ? l.setAttribute("aria-current", "page") : l.removeAttribute("aria-current");
    ["compare", "change"].includes(n) && state.areas.length < 2
      ? l.setAttribute("aria-disabled", "true")
      : l.removeAttribute("aria-disabled");
  }
  ({ start: () => drawStart(move), compare: drawCompare, change: drawChange, type: drawType, check: drawCheck })[v]();
  drawWhy(v);
  save();
};
const goTo = v => {
  if (currentView() === v) draw();
  else location.hash = v;
};
addEventListener("hashchange", () => {
  draw();
  scrollTo(0, 0);
});

document.querySelector("nav").addEventListener("click", e => {
  if (!e.target.closest("[aria-disabled]")) return;
  e.preventDefault();
  history.replaceState(null, "", "#start");
  draw();
  showMap();
  showMessage("동네를 2곳 이상 고르면 볼 수 있습니다.");
});

ACTIONS.go = goTo;
document.addEventListener("click", e => {
  const el = e.target.closest("button,[data-area],[data-gu],[data-look]");
  const name = el && Object.keys(el.dataset).find(k => ACTIONS[k]);
  if (name) ACTIONS[name](el.dataset[name], el.dataset, el);
});

$("reset").addEventListener("click", () => {
  state = emptyState();
  $("parsed").textContent = $("full").textContent = $("find").value = $("lookup").textContent = $("shared").textContent = "";
  goTo("start");
  scrollTo(0, 0);
});

let wide = innerWidth;
addEventListener("resize", () => {
  if (innerWidth !== wide) {
    wide = innerWidth;
    draw();
  }
});
const sizeWatcher = new ResizeObserver(() => {
  currentView() === "change" && drawChart();
  currentView() === "start" && drawMap();
});
sizeWatcher.observe(chart);
sizeWatcher.observe(map);
document.fonts?.load("700 16px Pretendard", "가").then(() => draw());
draw();
