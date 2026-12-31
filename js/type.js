const ALL_AXES = [...TYPE_AXES, ...EXTRA_AXES];
const DONG_TYPES = (() => {
  const all = DONG.map(d => getArea(d.id))
    .filter(a => a.food != null)
    .map(a => {
      const n = a.stores[lastIndex(a.stores)];
      return {
        a,
        density: n / a.km2,
        park: a.park,
        dayNight: a.dayNight,
        station: a.station,
        food: (a.food / n) * 100,
        turnover: ((a.opened + a.closed) / n) * 100,
        rank: {},
      };
    });
  for (const { key } of ALL_AXES)
    [...all].sort((p, q) => p[key] - q[key]).forEach((p, i, xs) => (p.rank[key] = i / (xs.length - 1)));
  for (const p of all) p.code = TYPE_AXES.map(x => ((x.middle ? p[x.key] >= x.middle : p.rank[x.key] >= 0.5) ? 1 : 0)).join("");
  return new Map(all.map(p => [p.a.id, p]));
})();
const countAnswers = () =>
  ALL_AXES.map(x => {
    const answers = state.answers.filter((_, i) => QUIZ[i].axis === x.key);
    return { hi: answers.filter(Boolean).length, n: answers.length };
  });
const recommend = (code, counts) => {
  const want = counts.map(({ hi, n }) => 0.15 + (0.7 * hi) / n);
  const distance = p => Math.hypot(...ALL_AXES.map((x, i) => p.rank[x.key] - want[i]));
  return [...DONG_TYPES.values()]
    .filter(p => p.code === code)
    .sort((p, q) => distance(p) - distance(q))
    .slice(0, 3);
};
const axisText = (p, x) => `${format(x.unit === "배" ? p[x.key] : Math.round(p[x.key]))}${x.unit}`;
const codeName = c => TYPE_AXES.map((x, i) => (c[i] === "1" ? x.hi : x.lo)).join("·");
let picks = [];
const drawType = () => {
  const counts = countAnswers(),
    done = state.answers.length >= QUIZ.length,
    lead = counts.slice(0, TYPE_AXES.length).map(x => (x.hi * 2 === x.n ? "" : x.hi * 2 > x.n ? "1" : "0"));
  const hit = [...DONG_TYPES.values()].filter(p => lead.every((c, i) => !c || p.code[i] === c)),
    ids = new Set(hit.map(p => p.a.id));
  if (!$("typeMap").childElementCount) {
    $("typeMap").setAttribute("viewBox", `-20 -20 ${MAP_SIZE[0] + 40} ${MAP_SIZE[1] + 40}`);
    $("typeMap").innerHTML =
      DONG.map(d => `<path d="${d.d}" data-look="${d.id}"><title>${findGu(d.gu).name} ${d.name}</title></path>`).join("") +
      GU.map(g => `<path class="line" d="${g.d}"/>`).join("");
  }
  const code = lead.join("");
  picks = done ? recommend(code, counts) : [];
  const top = new Set(picks.map(p => p.a.id));
  for (const el of $("typeMap").querySelectorAll("[data-look]"))
    el.setAttribute("class", top.has(el.dataset.look) ? "top" : state.answers.length && ids.has(el.dataset.look) ? "hit" : "");
  $("typeCount").textContent = state.answers.length
    ? `${done ? "내 타입과 같은" : "지금까지 고른 답에 맞는"} 동 ${ids.size}곳`
    : `서울 행정동 ${DONG_TYPES.size}곳을 8가지 타입으로 나눴습니다`;
  $("quiz").hidden = done;
  $("result").hidden = !done;
  if (!done) {
    const q = QUIZ[state.answers.length];
    $("step").textContent = `${state.answers.length + 1} / ${QUIZ.length}`;
    $("progress").max = QUIZ.length;
    $("progress").value = state.answers.length;
    $("question").textContent = q.q;
    $("forks").innerHTML =
      `<button class="bare" data-answer="1" aria-label="${q.hi}">${sign(q.hi, "", 68, "left")}</button><button class="bare" data-answer="0" aria-label="${q.lo}">${sign(q.lo, "", 68, "right")}</button>`;
    $("undo").hidden = !state.answers.length;
    return;
  }
  $("typePlate").innerHTML = house("내 동네 타입", codeName(code), 120);
  $("typeName").textContent = TYPES[code].name;
  $("typeText").textContent = TYPES[code].text;
  $("typePicks").innerHTML =
    `<thead><tr><th scope="col">내 답</th>${picks.map(p => `<th scope="col"><span class="vh">${escapeHtml(p.a.name)}</span>${dongSign(p.a, 48, isPhone() ? (innerWidth - 40) * 0.22 - 4 : 130)}</th>`).join("")}</tr></thead><tbody>` +
    ALL_AXES.map((x, i) => {
      const hi = counts[i].hi * 2 > counts[i].n;
      return `<tr><th scope="row">${hi ? x.hi : x.lo}<small>${x.name}</small></th>${picks.map(p => `<td><b class="num">${axisText(p, x)}</b></td>`).join("")}</tr>`;
    }).join("") +
    "</tbody>";
};
const showDongType = id => {
  const p = DONG_TYPES.get(id),
    a = getArea(id);
  $("lookup").innerHTML = p
    ? `<b>${escapeHtml(a.gu)} ${escapeHtml(josa(a.name, "은/는"))} ‘${TYPES[p.code].name}’ 타입</b><br>${codeName(p.code)}. ${ALL_AXES.map(x => `${x.name} ${axisText(p, x)}`).join(", ")}`
    : `${escapeHtml(a.gu)} ${escapeHtml(josa(a.name, "은/는"))} 점포 자료가 없어 타입을 정하지 못했습니다.`;
};

$("undo").addEventListener("click", () => {
  state.answers.pop();
  draw();
  $("question").focus();
});
$("again").addEventListener("click", () => {
  state.answers = [];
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
    state.answers.push(Number(v));
    draw();
    $(state.answers.length < QUIZ.length ? "question" : "typeName").focus();
  },
});
