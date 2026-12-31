const EXAMPLE =
  "강남역까지 출근해요. 보증금 1000에 월세 50까지 되고, 늦게 끝나서 근처에 편의점이 많으면 좋겠어요. 조용한 동네면 더 좋고요.";

const VISIT_WORDS = {
  조용함: /조용|소음|시끄/,
  안전: /안전|치안|밤길/,
  햇빛: /햇빛|채광|햇볕/,
  주차: /주차/,
  벌레: /벌레/,
  풀옵션: /옵션/,
  반려동물: /반려|강아지|고양이/,
};
const VISIT_TIPS = {
  조용함: "낮과 밤에 각각 가서 들어 봅니다.",
  안전: "해가 진 뒤 집까지 걸어 봅니다.",
  햇빛: "낮에 불을 끄고 봅니다.",
  주차: "주차할 수 있는지와 비용을 물어봅니다.",
  벌레: "싱크대 아래와 가구 뒤를 봅니다.",
  풀옵션: "어떤 가전이 있고 잘 되는지 봅니다. 매물마다 다릅니다.",
  반려동물: "키워도 되는지 집주인에게 묻고 계약서에 적습니다.",
};
const toNumber = t => Number((t || "0").replace(/,/g, ""));
const parseMoney = text => {
  if (!text) return "";
  const [, hundredMillions, rest, thousands] = text.match(/^(?:([\d.,]+)\s*억)?\s*([\d.,]+)?\s*(천)?/);
  return String(Math.round(toNumber(hundredMillions) * 10000 + toNumber(rest) * (thousands ? 1000 : 1)));
};
const readConditions = t => {
  const pair = t.match(/(\d[\d,]*)\s*\/\s*(\d+)/);
  const place = t.match(/([가-힣A-Za-z]{2,}(?:대학교|대|역|회사))(?=에|로|까지|을|를|\s|,|\.|$)/);
  const deal = /반전세|준전세/.test(t)
    ? "반전세"
    : /전세/.test(t.replace(/전세 ?(사기|피해)/g, "")) && !/월세|방세/.test(t)
      ? "전세"
      : /월세|방세/.test(t)
        ? "월세"
        : "";
  const py = (t.match(/(\d+(?:\.\d+)?)\s*평/) || [])[1] * 1,
    m2 = (t.match(/(\d+(?:\.\d+)?)\s*(?:㎡|제곱미터)/) || [])[1] * 1 || py * 3.3058;
  return {
    deal,
    size: !m2 ? "" : m2 <= 20 ? "20이하" : m2 <= 40 ? "20~40" : m2 <= 60 ? "40~60" : "60초과",
    place: place && !/^(지하철|전철|가까운|근처)역$/.test(place[1]) ? place[1] : "",
    deposit: parseMoney(t.match(/(?:보증금|전세금?)[^\d.]{0,6}(\d[\d,.]*(?:\s*억(?:\s*\d[\d,]*)?)?\s*천?)/)?.[1] || pair?.[1]),
    rent: parseMoney(t.match(/월세[^\d.]{0,6}(\d[\d,]*)/)?.[1] || t.match(/월\s*(\d+)\s*만/)?.[1] || pair?.[2]),
    order: Object.entries(ITEMS)
      .filter(([, c]) => c.words)
      .map(([k, c]) => [k, t.search(c.words)])
      .filter(x => x[1] >= 0)
      .sort((a, b) => a[1] - b[1])
      .map(x => x[0])
      .filter(k => k !== "rent" || deal !== "전세"),
    unknown: Object.entries(VISIT_WORDS)
      .filter(([, r]) => r.test(t))
      .map(x => x[0]),
  };
};

const icon = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const PRICES = {
  월세: { deposit: [500, 1000, 3000, 5000], rent: [40, 50, 60, 80] },
  반전세: { deposit: [5000, 10000, 15000, 20000], rent: [10, 20, 30, 40] },
  전세: { deposit: [10000, 15000, 20000, 30000], rent: [] },
};
const chip = (attr, text, on, mark = "") =>
  `<button class="chip" ${attr} aria-pressed="${on}">${mark ? `<b class="num">${mark}</b> ` : ""}${text}</button>`;
const drawStart = move => {
  $("text").placeholder = `예) ${EXAMPLE}`;
  for (const k of ["deposit", "rent"])
    $(k + "Chips").innerHTML = PRICES[state.deal][k]
      .map(v => chip(`data-price="${k}" data-v="${v}"`, formatMoney(v), state[k] === String(v)))
      .join("");
  $("deal").innerHTML =
    `<div class="pickrow"><h2 id="dealName">지불 방식</h2><div class="chips" role="group" aria-labelledby="dealName">${Object.keys(
      DEALS,
    )
      .map(t => chip(`data-deal="${t}"`, t, state.deal === t))
      .join(
        "",
      )}</div>${state.deal === "반전세" ? `<p class="sub">보증금이 월세의 240배를 넘는 월세 계약을 반전세로 봤습니다. 공식 구분은 아닙니다.</p>` : ""}</div>
    <div class="pickrow"><h2 id="sizeName">방 크기</h2><p class="sub">자료에 적힌 임대면적 기준이고, 1평은 약 3.3㎡입니다.</p><div class="chips" role="group" aria-labelledby="sizeName">${Object.keys(
      SIZES,
    )
      .map(t => chip(`data-size="${t}"`, SIZES[t], state.size === t))
      .join("")}</div></div>`;
  $("rentRow").hidden = isJeonse();
  $("depositName").textContent = isJeonse() ? "전세금 상한" : "보증금 상한";
  $("visit").innerHTML = Object.keys(VISIT_WORDS)
    .map(k => chip(`data-visit="${k}"`, k, state.unknown.includes(k)))
    .join("");
  for (const k of ["text", "place", "deposit", "rent"]) if ($(k).value !== state[k]) $(k).value = state[k];
  $("placeNote").textContent = !state.place.trim()
    ? "학교나 직장에서 가까운 역을 고르면 동네별 직선거리를 비교합니다."
    : findStation(state.place)
      ? `${stationName(findStation(state.place))}까지의 직선거리를 비교에 넣었습니다.`
      : similarStations(state.place).length
        ? `이름이 같은 역이 있습니다. ${similarStations(state.place).map(stationName).join(", ")} 중에서 골라 주세요.`
        : "목록에 있는 역 이름을 골라 주세요. 학교나 회사 이름으로는 찾지 못합니다.";
  $("order").innerHTML = state.order
    .map(
      (k, i) => `<li><b class="num">${i + 1}</b><span>${getItem(k).name}</span>
    <button class="icon" data-up="${i}" aria-label="${getItem(k).name} 위로" ${i ? "" : "disabled"}>${icon("M12 19V5m-6 6 6-6 6 6")}</button>
    <button class="icon" data-del="${i}" aria-label="${getItem(k).name} 빼기">${icon("M6 6l12 12M18 6 6 18")}</button></li>`,
    )
    .join("");
  $("add").innerHTML = itemKeys()
    .filter(k => getItem(k).better)
    .map(k =>
      chip(
        `data-add="${k}"`,
        getItem(k).chip,
        state.order.includes(k),
        state.order.includes(k) ? state.order.indexOf(k) + 1 : "",
      ),
    )
    .join("");
  drawTray();
  drawMap(move);
};

const drawTray = () => {
  const n = state.areas.length;
  $("tray").innerHTML =
    chosen()
      .map(
        a =>
          `<li><button class="bare picked" data-area="${a.id}" aria-label="${escapeHtml(a.name)} 빼기">${dongSign(a, isPhone() ? 30 : 48, isPhone() ? (innerWidth - 32) / 3 - 24 : 170)}${icon("M6 6l12 12M18 6 6 18")}</button></li>`,
      )
      .join("") +
    (n < 3
      ? `<li class="empty">${n ? (n === 1 ? "한 곳 더 고르세요" : "한 곳 더 고를 수 있습니다") : "지도에서 동네를 2~3곳 고르세요"}</li>`
      : "");
  $("clear").hidden = !n;
  $("toMap").hidden = n > 1;
  $("go").disabled = n < 2;
  $("go").innerHTML = sign("비교하기", "", 52, "right", n < 2 ? "#c3c7cd" : NAVY);
};

$("text").addEventListener("input", e => {
  state.text = e.target.value;
  save();
});
$("place").addEventListener("input", e => {
  setPlace(e.target.value);
  draw();
});
for (const k of ["deposit", "rent"])
  $(k).addEventListener("input", e => {
    state[k] = e.target.value = e.target.value.replace(/\D/g, "").slice(0, 6);
    draw();
  });
const setPlace = t => {
  const had = findStation(state.place),
    has = findStation(t);
  state.place = t;
  if (!has) state.order = state.order.filter(k => k !== "commute");
  else if (!had) state.order = [...state.order, "commute"];
};
const setDeal = (t, keep = {}) => {
  state.deal = t;
  for (const k of ["deposit", "rent"]) state[k] = keep[k] || "";
  if (isJeonse()) {
    state.rent = "";
    state.order = state.order.filter(k => k !== "rent");
  }
};
$("ask").addEventListener("submit", e => {
  e.preventDefault();
  const p = readConditions(state.text),
    n = [p.place, p.deposit, p.rent, p.deal, p.size].filter(Boolean).length + p.order.length + p.unknown.length;
  if (!n) {
    $("parsed").textContent = "조건을 찾지 못했습니다. 위 버튼에서 직접 골라 주세요.";
    return;
  }
  if (findStation(p.place)) setPlace(p.place);
  for (const k of ["deposit", "rent"]) if (p[k]) state[k] = p[k];
  for (const k of ["order", "unknown"]) state[k] = [...new Set([...state[k], ...p[k]])];
  if (p.deal && p.deal !== state.deal) setDeal(p.deal, p);
  if (p.size) state.size = p.size;
  draw();
  $("parsed").textContent =
    `찾은 조건을 위 버튼에 표시했습니다: ${[p.deal, p.size && SIZES[p.size], findStation(p.place) && stationName(findStation(p.place)), p.deposit && `${getItem("deposit").name} ${formatMoney(+p.deposit)} 원`, !isJeonse() && p.rent && `월세 ${format(+p.rent)}만 원`, ...p.order.map(k => getItem(k).chip), ...p.unknown].filter(Boolean).join(", ")}. 맞는지 확인해 주세요.${p.place && !findStation(p.place) ? ` ${josa(p.place, "은/는")} 거리를 계산할 수 없습니다. 가까운 역을 직접 골라 주세요.` : ""}`;
});

$("stations").innerHTML = Object.keys(STATIONS)
  .map(n => `<option value="${stationName(n)}">`)
  .join("");
$("more").open = !!state.text;
$("sample").addEventListener("click", () => {
  state.text = EXAMPLE;
  draw();
  $("text").focus();
});

Object.assign(ACTIONS, {
  deal: v => {
    if (state.deal !== v) setDeal(v);
    draw();
    focusOn(`[data-deal="${v}"]`);
  },
  size: v => {
    state.size = v;
    draw();
    focusOn(`[data-size="${v}"]`);
  },
  price: (k, { v }) => {
    state[k] = state[k] === v ? "" : v;
    draw();
    focusOn(`[data-price="${k}"][data-v="${v}"]`);
  },
  add: k => {
    state.order = state.order.includes(k) ? state.order.filter(x => x !== k) : [...state.order, k];
    draw();
    focusOn(`[data-add="${k}"]`);
  },
  up: v => {
    const i = Number(v);
    [state.order[i - 1], state.order[i]] = [state.order[i], state.order[i - 1]];
    draw();
    focusOn(`[data-up="${i - 1}"]`);
  },
  del: i => {
    state.order.splice(i, 1);
    draw();
    focusOn("#add button");
  },
  visit: k => {
    state.unknown = state.unknown.includes(k) ? state.unknown.filter(x => x !== k) : [...state.unknown, k];
    draw();
    focusOn(`[data-visit="${k}"]`);
  },
});
