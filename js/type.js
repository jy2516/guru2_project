const DONG_TYPES = (() => {
  const all = DONG.map(d => getArea(d.id))
    .filter(a => lastIndex(a.stores) >= 0 && a.opened != null && a.food != null)
    .map(a => {
      const n = a.stores[lastIndex(a.stores)];
      return { a, dens: n / a.km2, food: (a.food / n) * 100, turn: ((a.opened + a.closed) / n) * 100 };
    });
  for (const { key } of AXES)
    [...all].sort((p, q) => p[key] - q[key]).forEach((p, i, xs) => ((p.rank ||= {})[key] = i / (xs.length - 1)));
  for (const p of all) p.code = AXES.map(x => (p.rank[x.key] >= 0.5 ? 1 : 0)).join("");
  return new Map(all.map(p => [p.a.id, p]));
})();
const countAnswers = () =>
  AXES.map((_, i) => {
    const xs = state.quiz.filter((_, j) => QUIZ[j].axis === i);
    return { hi: xs.filter(Boolean).length, n: xs.length };
  });
const recommend = (code, t) => {
  const want = t.map((x, i) => {
    const same = code[i] === "1" ? x.hi : x.n - x.hi,
      far = same === x.n ? 0.85 : 0.65;
    return code[i] === "1" ? far : 1 - far;
  });
  const away = p => Math.hypot(...AXES.map((x, i) => p.rank[x.key] - want[i]));
  return [...DONG_TYPES.values()]
    .filter(p => p.code === code)
    .sort((p, q) => away(p) - away(q))
    .slice(0, 3);
};
const axisText = (p, x) => `${format(Math.round(p[x.key]))}${x.unit}`;
const codeName = c => AXES.map((x, i) => (c[i] === "1" ? x.hi : x.lo)).join("·");
let picks = [];
const drawType = () => {
  const t = countAnswers(),
    done = state.quiz.length >= QUIZ.length,
    lead = t.map(x => (x.hi * 2 === x.n ? "" : x.hi * 2 > x.n ? "1" : "0"));
  const hit = [...DONG_TYPES.values()].filter(p => lead.every((c, i) => !c || p.code[i] === c)),
    ids = new Set(hit.map(p => p.a.id));
  if (!$("typeMap").childElementCount) {
    $("typeMap").setAttribute("viewBox", `-20 -20 ${MAP_SIZE[0] + 40} ${MAP_SIZE[1] + 40}`);
    $("typeMap").innerHTML =
      DONG.map(d => `<path d="${d.d}" data-look="${d.id}"><title>${findGu(d.gu).name} ${d.name}</title></path>`).join("") +
      GU.map(g => `<path class="line" d="${g.d}"/>`).join("");
  }
  const code = lead.join("");
  picks = done ? recommend(code, t) : [];
  const top = new Set(picks.map(p => p.a.id));
  for (const el of $("typeMap").querySelectorAll("[data-look]"))
    el.setAttribute("class", top.has(el.dataset.look) ? "top" : state.quiz.length && ids.has(el.dataset.look) ? "hit" : "");
  $("typeCount").textContent = state.quiz.length
    ? `${done ? "내 타입과 같은" : "지금까지 고른 답에 맞는"} 동 ${ids.size}곳`
    : `서울 행정동 ${DONG_TYPES.size}곳을 8가지 타입으로 나눴습니다`;
  $("quiz").hidden = done;
  $("result").hidden = !done;
  if (!done) {
    const q = QUIZ[state.quiz.length];
    $("step").textContent = `${state.quiz.length + 1} / ${QUIZ.length}`;
    $("question").textContent = q.q;
    $("forks").innerHTML =
      `<button class="bare" data-answer="1" aria-label="${q.hi}">${sign(q.hi, "", 68, "left")}</button><button class="bare" data-answer="0" aria-label="${q.lo}">${sign(q.lo, "", 68, "right")}</button>`;
    $("undo").hidden = !state.quiz.length;
    return;
  }
  $("typePlate").innerHTML = house("내 동네 타입", codeName(code), 120);
  $("typeName").textContent = TYPES[code].name;
  $("typeText").textContent = TYPES[code].text;
  $("typeAxes").innerHTML = AXES.map((x, i) => {
    const on = code[i] === "1",
      n = on ? t[i].hi : t[i].n - t[i].hi;
    return `<li><b>${on ? x.hi : x.lo}</b><span>${on ? x.hiText : x.loText}</span><span class="sub">질문 ${t[i].n}개 중 ${n}개</span></li>`;
  }).join("");
  $("typePicks").innerHTML =
    `<thead><tr><th>추천 동네</th>${AXES.map(x => `<th>${x.name}</th>`).join("")}</tr></thead><tbody>${picks.map(p => `<tr><th scope="row"><span class="vh">${escapeHtml(p.a.name)}</span>${dongSign(p.a, 48, isPhone() ? 100 : 170)}</th>${AXES.map(x => `<td class="num">${axisText(p, x)}</td>`).join("")}</tr>`).join("")}</tbody>`;
};
const showDongType = id => {
  const p = DONG_TYPES.get(id),
    a = getArea(id);
  $("lookup").innerHTML = p
    ? `<b>${escapeHtml(a.gu)} ${escapeHtml(josa(a.name, "은/는"))} ‘${TYPES[p.code].name}’ 타입</b><br>${codeName(p.code)}. ${AXES.map(x => `${x.name} ${axisText(p, x)}`).join(", ")}`
    : `${escapeHtml(a.gu)} ${escapeHtml(josa(a.name, "은/는"))} 점포 자료가 없어 타입을 정하지 못했습니다.`;
};

$("undo").addEventListener("click", () => {
  state.quiz.pop();
  draw();
  $("question").focus();
});
$("again").addEventListener("click", () => {
  state.quiz = [];
  $("shared").textContent = "";
  draw();
  $("question").focus();
});
$("takeAll").addEventListener("click", () => {
  state.areas = picks.map(p => p.a.id);
  state.slot = Object.fromEntries(state.areas.map((id, i) => [id, i + 1]));
  state.pick = null;
  state.gu = DONG.find(d => d.id === state.areas[0]).gu;
  goTo("compare");
});
$("share").addEventListener("click", async () => {
  const text = `내 동네 타입은 ‘${$("typeName").textContent}’. 추천 동네: ${picks.map(p => `${p.a.gu} ${p.a.name}`).join(", ")}`;
  try {
    await navigator.clipboard.writeText(text);
    $("shared").textContent = "복사했습니다.";
  } catch {
    $("shared").textContent = text;
  }
});
const findType = e => {
  const q = $("typeFind").value.trim(),
    xs = q ? DONG.filter(d => `${findGu(d.gu).name} ${d.name}` === q || (e.key === "Enter" && d.name.includes(q))) : [];
  if (xs.length) {
    showDongType(xs[0].id);
    $("typeFind").value = "";
  } else if (e.key === "Enter") $("lookup").textContent = "그런 이름의 동을 찾지 못했습니다.";
};
$("typeFind").addEventListener("input", findType);
$("typeFind").addEventListener("keydown", e => e.key === "Enter" && findType(e));
Object.assign(ACTIONS, {
  look: showDongType,
  answer: v => {
    state.quiz.push(Number(v));
    draw();
    $(state.quiz.length < QUIZ.length ? "question" : "typeName").focus();
  },
});
