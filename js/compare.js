const compareCell = (a, k, mine) => {
  if (k === "safeRoute") {
    const [n, bell, cctv, lamp, sign] = a.safeRoute || [];
    const police = a.policeGu == null ? "" : `<p>${escapeHtml(a.gu)} 전체의 지구대·파출소 ${format(a.policeGu)}곳</p>`;
    return n
      ? `<td><p class="val">${format(n)}<small> 개 노선</small></p><p>비상벨 ${format(bell)}, CCTV ${format(cctv)}, 보안등 ${format(lamp)}, 112 신고 안내판 ${format(sign)}</p>${police}</td>`
      : `<td><p class="none">자료에 노선 없음</p><p>시설이 없다는 뜻은 아닙니다.</p>${police}</td>`;
  }
  const x = getValue(a, k);
  if (x.v == null) return `<td><p class="none">${x.why}</p><p>${x.note}</p></td>`;
  const lim = isRent(k) ? limit(k) : 0;
  const max = Math.max(lim, ...chosen().map(b => getValue(b, k).v || 0)) * 1.05 || 1;
  const gap = lim - x.v;
  const notes = [];
  if (mine && bestAreas(k).includes(a)) notes.push(`<p class="fit">조건에 더 맞음</p>`);
  if (lim)
    notes.push(`<p>${gap === 0 ? "상한과 같음" : `상한보다 ${formatMoney(Math.abs(gap))} 원 ${gap > 0 ? "낮음" : "높음"}`}</p>`);
  if (x.unit) notes.push(`<p>${escapeHtml(x.unit)} 기준${x.deals ? `, ${x.period} 거래 ${format(x.deals)}건` : ""}</p>`);
  return `<td><p class="val">${isRent(k) && x.v >= 10000 ? `${formatMoney(x.v).slice(0, -1)}<small>${x.v % 10000 ? "만 " : "억 "}원</small>` : `${format(x.v)}<small> ${getItem(k).unit}</small>`}</p>
    <div class="bar"><i class="${mine && bestAreas(k).includes(a) ? "win" : ""}" style="width:${(x.v / max) * 100}%"></i>${lim ? `<u style="left:${(lim / max) * 100}%"></u>` : ""}</div>${notes.join("")}</td>`;
};
const explain = () => {
  const out = [];
  for (const k of state.order) {
    const w = bestAreas(k),
      c = getItem(k),
      xs = chosen().filter(a => getValue(a, k).v != null),
      num = v => amount(k, v);
    if (w.length)
      out.push(
        `${c.name} 조건에는 <b>${escapeHtml(josa(joinNames(w), "이/가"))}</b> 더 맞습니다. ${josa(c.label, "은/는")} ${num(getValue(w[0], k).v)}입니다.`,
      );
    else if (xs.length < 2) out.push(`${josa(c.name, "은/는")} 자료가 부족해 비교할 수 없습니다.`);
    else if (!isRent(k) || new Set(xs.map(a => a.rentUnit)).size > 1)
      out.push(`${josa(c.label, "은/는")} ${num(getValue(xs[0], k).v)}${c.unit === "%" ? "로" : "으로"} 같습니다.`);
  }
  if (state.order.some(isRent))
    for (const g of sharedRentGroups())
      out.push(
        `${escapeHtml(josa(joinNames(g), "은/는"))} 같은 ${escapeHtml(unitName(g[0]))} 자료를 써서 ${isJeonse() ? "전세금으로는" : "월세와 보증금으로는"} 비교할 수 없습니다.`,
      );
  const main = isJeonse() ? "deposit" : "rent",
    lim = limit(main);
  if (lim)
    for (const a of chosen()) {
      const v = getValue(a, main).v;
      if (v > lim)
        out.push(
          `${escapeHtml(josa(a.name, "은/는"))} ${getItem(main).label}이 상한보다 ${formatMoney(v - lim)} 원 높습니다. 상한 안의 방도 있을 수 있습니다.`,
        );
    }
  if (state.size === "전체" && state.order.some(isRent))
    out.push("방 크기를 고르지 않아 작은 방과 큰 방의 거래가 섞여 있습니다.");
  if (state.unknown.length)
    out.push(
      `${state.unknown.map(escapeHtml).join(", ")}에 대한 자료는 없습니다. 직접 가서 확인하세요.${state.unknown.includes("안전") ? " 안심귀갓길 시설 수만으로는 밤길이 안전한지 알 수 없습니다." : ""}`,
    );
  if (!state.order.length) out.push("중요한 항목을 고르면 조건에 맞춰 설명합니다.");
  return out;
};
const drawCompare = () => {
  const as = chosen(),
    wins = state.order.map(k => [k, joinNames(bestAreas(k))]).filter(x => x[1]);
  const lead = wins[0],
    other = lead && wins.find(x => x[1] !== lead[1]);
  $("cmpTitle").textContent = !lead
    ? `${as.map(a => a.name).join(", ")} 비교`
    : other
      ? `${josa(getItem(lead[0]).name, "은/는")} ${lead[1]}, ${josa(getItem(other[0]).name, "은/는")} ${josa(other[1], "이/가")} 조건에 더 맞습니다`
      : `${josa(getItem(lead[0]).name, "은/는")} ${josa(lead[1], "이/가")} 조건에 더 맞습니다`;
  const c = [
    state.deal,
    state.size !== "전체" && SIZES[state.size],
    findStation(state.place) && `${stationName(findStation(state.place))} 근처로 통학·출근`,
    limit("deposit") && `${getItem("deposit").name} ${formatMoney(limit("deposit"))} 원 이하`,
    !isJeonse() && limit("rent") && `월세 ${format(limit("rent"))}만 원 이하`,
  ].filter(Boolean);
  $("cond").innerHTML = c.map(x => `<span>${x}</span>`).join("") + `<button class="link" data-go="start">조건 고치기</button>`;
  const about = k => {
    const { label, note, source, date } = getItem(k);
    const notes = [note, `${source}, ${date}`, isRent(k) && limit(k) && "세로선은 내 상한"]
      .filter(Boolean)
      .map(t => `<small>${t}</small>`)
      .join("");
    return isPhone() ? `<details><summary>${label}<span>설명</span></summary>${notes}</details>` : label + notes;
  };
  const row = (k, mine) => `<tr><th scope="row">${about(k)}</th>${as.map(a => compareCell(a, k, mine)).join("")}</tr>`;
  const rest = itemKeys().filter(k => !state.order.includes(k));
  const shown = !isPhone() || state.showAll ? rest : state.order.length ? [] : rest.slice(0, 3);
  const group = t => `<tr class="group"><th colspan="${as.length + 1}">${t}</th></tr>`;
  $("cmp").style.setProperty("--n", as.length);
  const W = $("cmp").clientWidth,
    room = innerWidth <= 900 ? (W - 12 * (as.length - 1)) / as.length : (W - 210) / as.length - 16;
  $("cmp").innerHTML =
    `<thead><tr><td></td>${as.map(a => `<th scope="col"><span class="vh">${escapeHtml(a.name)}</span>${dongSign(a, 48, room)}</th>`).join("")}</tr></thead>
    <tbody><tr class="pickline"><th scope="row">1순위 정하기</th>${as.map(a => `<td><button class="bare" data-pick="${a.id}" aria-pressed="${state.pick === a.id}" aria-label="${escapeHtml(a.name)} 1순위로 정하기">${state.pick === a.id ? house("내가 고른", "1순위", 72) : house("이 동네를", "1순위로", 72, "#fff", NAVY)}</button></td>`).join("")}</tr>${state.order.length ? group("내가 고른 순서") + state.order.map(k => row(k, true)).join("") : ""}${shown.length ? group(state.order.length ? "그 밖의 항목" : "모든 항목") + shown.map(k => row(k, false)).join("") : ""}</tbody>`;
  $("showAll").hidden = !isPhone() || !rest.length;
  $("showAll").textContent = state.showAll ? "항목 줄이기" : `다른 항목 ${rest.length - shown.length}개 더 보기`;
  $("showAll").setAttribute("aria-expanded", state.showAll);
  $("explain").innerHTML =
    explain()
      .map(t => `<p>${t}</p>`)
      .join("") + `<p class="sub">1순위는 직접 정하세요. 이 설명은 표에 있는 수치만 씁니다.</p>`;
};

$("showAll").addEventListener("click", () => {
  state.showAll = !state.showAll;
  draw();
  if (!state.showAll) $("showAll").scrollIntoView({ block: "center" });
});
