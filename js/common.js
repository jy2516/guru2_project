const $ = id => document.getElementById(id);
const escapeHtml = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const format = n => n.toLocaleString("ko-KR");
const STORAGE_KEY = "area-compare";

const emptyState = () => ({
  text: "",
  place: "",
  deposit: "",
  rent: "",
  deal: "월세",
  size: "전체",
  order: [],
  unknown: [],
  gu: "11350",
  areas: [],
  slot: {},
  pick: null,
  metric: "stores",
  span: 8,
  helped: false,
  answers: [],
  checks: [],
  checkTab: "",
  showAll: false,
});

let state = emptyState();
try {
  state = { ...state, ...JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}") };
} catch {}
state.order = state.order.filter(k => ITEMS[k]?.better && (k !== "commute" || findStation(state.place)));
const save = () => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {}
};

const josa = (w, pair) => {
  const [a, b] = pair.split("/"),
    c = w.trim().slice(-1),
    n = c.charCodeAt(0);
  const has = n >= 0xac00 && n <= 0xd7a3 ? (n - 0xac00) % 28 > 0 : /[LMNRlmnr013678]/.test(c);
  return w + (has ? a : b);
};

const findGu = id => GU.find(g => g.id === id);
const AREAS = Object.fromEntries(DONG.map(d => [d.id, { id: d.id, ...DATA.dongs[d.id], gu: findGu(d.gu).name }]));
const getArea = id => AREAS[id];
const chosen = () => state.areas.map(getArea);
const LINE_STYLES = {
  1: { c: "#003764", w: 3, dash: "" },
  2: { c: "#6c737d", w: 2.5, dash: "7 5" },
  3: { c: "#8b929c", w: 2.5, dash: "" },
};
const lineStyle = a => LINE_STYLES[state.slot[a.id]];
const lineKey = a =>
  `<svg class="key" viewBox="0 0 28 8" aria-hidden="true"><path d="M1 4H27" stroke="${lineStyle(a).c}" stroke-width="${lineStyle(a).w}" stroke-dasharray="${lineStyle(a).dash}"/></svg>`;
const unitName = a => a.rentUnit.replace(/^(법정동|구) /, "");
const joinNames = as => as.map((a, i) => (i < as.length - 1 ? josa(a.name, "과/와") : a.name)).join(" ");
const lastIndex = xs => {
  for (let i = xs.length - 1; i >= 0; i--) if (xs[i] != null) return i;
  return -1;
};
const QUARTERS = DATA.quarters;

const isPhone = () => innerWidth <= 640;
const quarterName = q => q.replace(".", "년 ") + "분기";

const percent = p => `${Math.abs(p).toFixed(1)}%`;
const changeText = (l, M) => (percent(l.pct) === "0.0%" ? "거의 그대로입니다" : `${percent(l.pct)} ${l.pct > 0 ? M.up : M.down}`);

const ACTIONS = {};
const focusOn = selector => document.querySelector(selector)?.focus();
