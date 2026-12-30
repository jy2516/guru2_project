const drawCheck = () => {
  const ids = CHECKS.flatMap(g => g.items.map(x => x[0])),
    box = (id, name, note, link) =>
      `<li><label><input type="checkbox" data-check="${id}"${state.checks.includes(id) ? " checked" : ""}><span><b>${name}</b>${note}</span></label>${link ? `<a href="${link[1]}" target="_blank" rel="noopener">${link[0]}</a>` : ""}</li>`;
  const mine = state.unknown.map(k => [`my-${k}`, escapeHtml(k), VISIT_TIPS[k]]);
  const all = [...ids, ...mine.map(x => x[0])];
  $("checkCount").textContent = `${all.length}개 중 ${all.filter(id => state.checks.includes(id)).length}개 확인함`;
  $("checkVisit").innerHTML = mine.length
    ? `<h2>내가 고른 것</h2><ul class="checks">${mine.map(x => box(...x)).join("")}</ul>`
    : "";
  $("checks").innerHTML = CHECKS.map(
    g => `<h2>${g.title}</h2><ul class="checks">${g.items.map(x => box(...x)).join("")}</ul>`,
  ).join("");
};

$("v-check").addEventListener("change", e => {
  const id = e.target.dataset.check;
  if (!id) return;
  e.target.checked ? state.checks.push(id) : (state.checks = state.checks.filter(x => x !== id));
  drawCheck();
  save();
  document.querySelector(`[data-check="${id}"]`).focus();
});
$("uncheck").addEventListener("click", () => {
  state.checks = [];
  draw();
});
