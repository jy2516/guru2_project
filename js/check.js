const drawCheck = () => {
  const mine = state.unknown.map(k => [`my-${k}`, escapeHtml(k), VISIT_TIPS[k]]);
  const groups = [...(mine.length ? [{ title: "내가 고른 것", items: mine }] : []), ...CHECKS];
  const done = items => items.filter(([id]) => state.checks.includes(id)).length;
  const all = groups.flatMap(g => g.items);
  const at = Math.max(
    0,
    groups.findIndex(g => g.title === state.checkTab),
  );
  const { title, items } = groups[at];
  const move = (i, text, style) =>
    groups[i] ? `<button class="${style}" data-step="${groups[i].title}">${text}: ${groups[i].title}</button>` : "";
  $("checkCount").textContent = `전체 ${all.length}개 중 ${done(all)}개 확인함`;
  $("checkTabs").innerHTML = groups
    .map(g =>
      chip(`data-tab="${g.title}"`, `${g.title} <span class="num">${done(g.items)}/${g.items.length}</span>`, g.title === title),
    )
    .join("");
  $("checkTitle").textContent = title;
  $("checks").innerHTML = items
    .map(
      ([id, name, note, link]) =>
        `<li><label><input type="checkbox" data-check="${id}"${state.checks.includes(id) ? " checked" : ""}><span><b>${name}</b>${note}</span></label>${link ? `<a href="${link[1]}" target="_blank" rel="noopener">${link[0]}</a>` : ""}</li>`,
    )
    .join("");
  $("checkMove").innerHTML = move(at - 1, "이전", "") + move(at + 1, "다음", "main");
};

$("checks").addEventListener("change", e => {
  const id = e.target.dataset.check;
  state.checks = e.target.checked ? [...state.checks, id] : state.checks.filter(x => x !== id);
  draw();
  focusOn(`[data-check="${id}"]`);
});
$("uncheck").addEventListener("click", () => {
  state.checks = [];
  draw();
});
Object.assign(ACTIONS, {
  tab: title => {
    state.checkTab = title;
    draw();
    focusOn(`[data-tab="${title}"]`);
  },
  step: title => {
    state.checkTab = title;
    draw();
    $("checkTitle").focus({ preventScroll: true });
    $("v-check").scrollIntoView();
  },
});
