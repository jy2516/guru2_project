const pickReason = a => {
  const out = [`1순위는 ${a.name}입니다.`];
  const main = isJeonse() ? "deposit" : "rent",
    r = getValue(a, main).v,
    lim = limit(main),
    what = `${state.size === "전체" ? "" : `${SIZES[state.size]} `}${state.deal}${isJeonse() ? "금" : ""}`;
  if (r != null)
    out.push(
      `${unitName(a)}의 ${what} 중간값은 ${formatMoney(r)} 원${!lim ? "입니다." : r === lim ? "으로 상한과 같습니다." : `으로 상한 ${formatMoney(lim)} 원보다 ${formatMoney(Math.abs(lim - r))} 원 ${r < lim ? "낮습니다" : "높습니다"}.`}`,
    );
  else
    out.push(
      getValue(a, main).why === "자료 없음"
        ? `${what} 자료는 없습니다.`
        : `${josa(what, "은/는")} 거래가 적어 판단하기 어렵습니다.`,
    );
  const k = state.order.find(k => !isRent(k) && getValue(a, k).v != null);
  if (k) {
    const o = chosen()
      .filter(b => b !== a && getValue(b, k).v != null)
      .map(b => `${b.name} ${format(getValue(b, k).v)}${getItem(k).unit}`)
      .join(", ");
    out.push(`${josa(getItem(k).label, "은/는")} ${format(getValue(a, k).v)}${getItem(k).unit}입니다${o ? `(${o})` : ""}.`);
  }
  const s = a.stores.filter(v => v != null).slice(-8),
    p = s.length > 1 ? ((s.at(-1) - s[0]) / s[0]) * 100 : null;
  if (p != null) out.push(`점포 수는 최근 ${s.length}개 분기 동안 ${changeText({ pct: p }, TRENDS.stores)}.`);
  if (state.unknown.length) out.push(`${state.unknown.join(", ")}에 대한 자료는 없어 직접 가서 확인하려고 합니다.`);
  return out.join(" ");
};
const drawWhy = view => {
  const a = chosen().find(a => a.id === state.pick);
  $("why").hidden = $("next").hidden = !a || !["compare", "change"].includes(view);
  if (!a) return;
  $("whyPlate").innerHTML = house(a.gu, a.name, 148, "#fff", NAVY, "#fff");
  $("whyTitle").textContent = `${josa(a.name, "을/를")} 고른 이유`;
  $("nextTitle").textContent = `${a.name}에서 방 찾기`;
  $("outs").innerHTML = LINKS.map(
    g =>
      `<div><h3>${g.title}</h3><ul>${g.items.map(o => `<li><a href="${escapeHtml(o.url(a))}" target="_blank" rel="noopener">${o.name}</a><span>${escapeHtml(o.note(a))}</span></li>`).join("")}</ul></div>`,
  ).join("");
  $("whyText").textContent = pickReason(a);
};

$("copy").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText($("whyText").textContent);
    $("copied").textContent = "복사했습니다.";
  } catch {
    getSelection().selectAllChildren($("whyText"));
    $("copied").textContent = "글을 선택해 두었습니다. Ctrl+C로 복사하세요.";
  }
});
Object.assign(ACTIONS, {
  pick: id => {
    state.pick = state.pick === id ? null : id;
    $("copied").textContent = "";
    draw();
    focusOn(`[data-pick="${id}"]`);
    if (state.pick)
      $("why").scrollIntoView({
        block: "nearest",
        behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth",
      });
  },
});
