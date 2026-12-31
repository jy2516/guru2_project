const MIN_DEALS = 10;

const ITEMS = {
  rent: {
    name: "월세",
    label: "월세 중간값",
    unit: "만 원",
    better: "low",
    source: "서울시 부동산 전월세가 정보",
    date: "계약일 기준, 기간은 칸마다 표시",
    chip: "낮은 월세",
    words: /월세|방세/,
  },
  deposit: {
    name: "보증금",
    label: "보증금 중간값",
    unit: "만 원",
    better: "low",
    source: "서울시 부동산 전월세가 정보",
    date: "계약일 기준, 기간은 칸마다 표시",
    chip: "낮은 보증금",
    words: /보증금/,
  },
  cvs: {
    name: "편의점",
    label: "편의점 수",
    unit: "곳",
    better: "high",
    source: "서울시 상권분석서비스",
    date: "2026년 2분기",
    chip: "편의점",
    words: /편의점/,
  },
  food: {
    name: "음식점·카페",
    label: "음식점·카페 수",
    unit: "곳",
    better: "high",
    source: "서울시 상권분석서비스",
    date: "2026년 2분기",
    chip: "음식점·카페",
    words: /음식점|식당|카페|맛집|밥집/,
  },
  crowd: {
    name: "지하철 혼잡도",
    label: "출근 시간 지하철 혼잡도",
    note: "평일 8:00~8:30, 정원 대비",
    unit: "%",
    better: "low",
    source: "서울교통공사 지하철 혼잡도",
    date: "2026년 9월 30일 자료",
    chip: "덜 붐비는 지하철",
    words: /혼잡|붐비|만원 ?전철/,
  },
  nightlife: {
    name: "유흥업소",
    label: "유흥·단란주점 수",
    note: "영업 중인 곳. 노래방과 일반 술집은 빼고, 적을수록 조건에 맞는 것으로 봅니다",
    unit: "곳",
    better: "low",
    source: "서울시 유흥·단란주점 인허가 정보",
    date: "2026년 12월 29일 내려받음",
    chip: "적은 유흥업소",
    words: /유흥/,
  },
  park: {
    name: "공원",
    label: "공원 면적 비율",
    note: "동 면적 중 도시계획 공원. 아직 만들지 않은 공원과 산이 들어갈 수 있고, 산책로 거리는 아닙니다",
    unit: "%",
    better: "high",
    source: "서울시 도시계획시설(공간시설)",
    date: "2026년 9월 자료",
    chip: "넓은 공원",
    words: /공원|산책|녹지/,
  },
  dayNight: {
    name: "낮 인구",
    label: "낮 인구 ÷ 밤 인구",
    note: "평일 기준. 1배보다 크면 낮에 사람이 모이는 동네입니다",
    unit: "배",
    source: "생활인구 추정치(서울시·KT), 내국인",
    date: "2026년 11월 자료",
  },
  commute: {
    name: "학교·직장과의 거리",
    label: "학교·직장 근처 역까지 거리",
    note: "동 중심에서 잰 직선거리이고 이동 시간이 아닙니다. 갈아타는 횟수에 따라 더 먼 동네가 빨리 갈 수도 있습니다",
    unit: "km",
    better: "low",
    source: "서울시 역사마스터 정보",
    date: "2026년 12월 29일에 받은 자료",
    chip: "학교·직장과 가까운 곳",
  },
  station: {
    name: "역까지 거리",
    label: "가장 가까운 역까지 거리",
    note: "동 중심에서 잰 직선거리입니다. 걷는 거리는 더 길고, 집 위치에 따라 달라집니다",
    unit: "m",
    better: "low",
    source: "서울시 역사마스터 정보",
    date: "2026년 12월 29일에 받은 자료",
    chip: "가까운 역",
    words: /역세권|역(이|과|에서)? ?(가까|가깝)|지하철/,
  },
  safeRoute: {
    name: "안심귀갓길",
    label: "안심귀갓길 시설",
    note: "안심귀갓길 위의 시설만 셌습니다. 동 전체의 시설 수가 아니고, 안전한 정도를 뜻하지 않습니다",
    unit: "곳",
    source: "서울시 안심귀갓길, 경찰청 지구대·파출소 현황",
    date: "시설 2022년 7~12월, 지구대·파출소 2025년 12월 31일",
  },
};

const findStation = t => {
  const name = t.trim();
  return [name, name.replace(/역$/, ""), name.replace("역(", "(")].find(n => Object.hasOwn(STATIONS, n));
};
const similarStations = t => {
  const name = t.trim().replace(/역$/, "");
  return name ? Object.keys(STATIONS).filter(n => n.startsWith(`${name}(`)) : [];
};
const stationName = n => (n.endsWith("역") ? n : n.includes("(") ? n.replace("(", "역(") : `${n}역`);
const distance = ([lat, lng], [lat2, lng2]) =>
  Math.round(Math.hypot((lat2 - lat) * 111, (lng2 - lng) * 111.3 * Math.cos((37.55 * Math.PI) / 180)) * 10) / 10;

const limit = k => Number(state[k]) || 0;
const isRent = k => k === "rent" || k === "deposit";

const isJeonse = () => state.deal === "전세";
const SIZES = { 전체: "상관없음", "20이하": "6평 이하", "20~40": "6~12평", "40~60": "12~18평", "60초과": "18평 초과" };
const SIZE_RANGES = {
  전체: "모든 면적",
  "20이하": "20㎡ 이하",
  "20~40": "20㎡ 초과 40㎡ 이하",
  "40~60": "40㎡ 초과 60㎡ 이하",
  "60초과": "60㎡ 초과",
};
const DEALS = { 월세: "반전세를 뺀 월세 계약", 반전세: "월세 계약 중 보증금이 월세의 240배를 넘는 것", 전세: "전세 계약" };
const getItem = k => {
  const c = ITEMS[k];
  if (k === "commute") return { ...c, label: `${stationName(findStation(state.place))}까지 거리` };
  if (!isRent(k)) return c;
  const jeonse = isJeonse() ? { name: "전세금", label: "전세금 중간값", chip: "낮은 전세금" } : {};
  return { ...c, ...jeonse, note: `${DEALS[state.deal]}, ${SIZE_RANGES[state.size]}, 아파트 제외` };
};
const amount = (k, v) => (isRent(k) ? `${formatMoney(v)} 원` : `${format(v)}${ITEMS[k].unit}`);
const itemKeys = () =>
  Object.keys(ITEMS).filter(k => (k !== "rent" || !isJeonse()) && (k !== "commute" || findStation(state.place)));
const formatMoney = v =>
  v >= 10000 ? `${format(Math.floor(v / 10000))}억${v % 10000 ? ` ${format(v % 10000)}만` : ""}` : `${format(v)}만`;

const getValue = (a, k) => {
  if (isRent(k)) {
    const [deals, deposit, rent, recent] = a.lease[state.deal][Object.keys(SIZES).indexOf(state.size)];
    const period = recent ? "2026년 3분기" : "최근 4개 분기";
    if (deals < MIN_DEALS)
      return { why: "판단 어려움", note: deals ? `${period} 거래가 ${deals}건뿐입니다.` : `${period} 거래가 없습니다.` };
    return { v: k === "rent" ? rent : deposit, deals, unit: `${unitName(a)} 전체`, period };
  }
  if (k === "commute") return { v: distance(a.at, STATIONS[findStation(state.place)]) };
  const v = a[k];
  if (v == null) return { why: "자료 없음", note: k === "crowd" ? "1km 안에 자료가 있는 1~8호선 역이 없습니다." : "" };
  return { v, unit: k === "crowd" ? a.crowdStation : k === "station" ? a.stationName : "" };
};
const budgetFit = a => {
  const limits = ["deposit", "rent"].filter(k => limit(k) && !(k === "rent" && isJeonse()));
  if (!limits.length) return "";
  const values = limits.map(k => getValue(a, k).v);
  return values.includes(undefined) ? "unsure" : values.every((v, i) => v <= limit(limits[i])) ? "fit" : "over";
};
const bestAreas = k => {
  const xs = chosen()
    .map(a => ({ a, v: getValue(a, k).v }))
    .filter(x => x.v != null);
  if (!xs.length || !getItem(k).better) return [];
  const top = Math[getItem(k).better === "low" ? "min" : "max"](...xs.map(x => x.v));
  const w = xs.filter(x => x.v === top);
  return xs.length < 2 || w.length === xs.length ? [] : w.map(x => x.a);
};
const sharedRentGroups = () => {
  const groups = {};
  for (const a of chosen()) if (getValue(a, "deposit").v != null) (groups[a.rentUnit] ||= []).push(a);
  return Object.values(groups).filter(g => g.length > 1);
};
