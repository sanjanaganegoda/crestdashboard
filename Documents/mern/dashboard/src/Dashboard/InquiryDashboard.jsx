// InquiryDashboard.jsx
import React, { useEffect, useMemo, useState } from "react";
import "./Dashboard.scss";
import * as XLSX from "xlsx";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend,
  BarChart,
  Bar,
  ComposedChart,
} from "recharts";

const EXCEL_PUBLIC_PATH = "/Inquiry Report (1).xlsx";

/**
 * ✅ Tabs:
 * - IMPORT INQUIRIES
 * - EXPORT INQUIRIES
 * - IMPORT INQUIRY ARCHIVE
 */
const GOOGLE_SHEETS = [
  {
    name: "IMPORT INQUIRIES",
    url: "https://docs.google.com/spreadsheets/d/e/2PACX-1vQihq0wknLsFAAlmAhDxUWELCJlLQo9UQoPDcGkrvt4-7qRczvjwWQmfIQjOuvuMC80qDk65YZYMCPb/pub?gid=273204815&single=true&output=csv",
  },
  {
    name: "EXPORT INQUIRIES",
    url: "https://docs.google.com/spreadsheets/d/e/2PACX-1vQihq0wknLsFAAlmAhDxUWELCJlLQo9UQoPDcGkrvt4-7qRczvjwWQmfIQjOuvuMC80qDk65YZYMCPb/pub?gid=1799412616&single=true&output=csv",
  },
  {
    name: "IMPORT INQUIRY ARCHIVE",
    url: "https://docs.google.com/spreadsheets/d/e/2PACX-1vQihq0wknLsFAAlmAhDxUWELCJlLQo9UQoPDcGkrvt4-7qRczvjwWQmfIQjOuvuMC80qDk65YZYMCPb/pub?gid=375030104&single=true&output=csv",
  },
  {
    name: "FLO",
    url: "https://docs.google.com/spreadsheets/d/e/2PACX-1vR5wq9CF1fxIhNabk3wVz5agCymOA_MtSC24EIHhOlYIEaEeq13GUF8UcFgsduXuMS7ZUFfxIL6GxiR/pub?gid=1680228722&single=true&output=csv",
  },
];

// ===== Theme colors =====
const COLORS = {
  primary: "#2563eb",
  secondary: "#7c3aed",
  accent: "#06b6d4",
  warning: "#f59e0b", // orange
  success: "#16a34a", // green
  danger: "#ef4444", // red
  gray: "#94a3b8",
};

// Legend text should not be bold
const legendFormatter = (value) => <span className="legend-item">{value}</span>;

// -------- helpers --------
const normKey = (k) =>
  String(k || "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/\n/g, " ")
    .trim();

function normalizeText(v) {
  if (v === null || v === undefined) return "";
  const s = String(v).trim();
  return s === "nan" || s === "NaN" ? "" : s;
}

function normalizePlace(v) {
  return normalizeText(v).replace(/\s+/g, " ").trim();
}

function normalizeCustomer(v) {
  return normalizePlace(v);
}

function normalizeMode(v) {
  const s = normalizeText(v).toUpperCase();
  if (!s) return "";
  if (s.includes("AIR")) return "AIR";
  if (s.includes("SEA")) return "SEA";
  return s;
}

function normalizeStatus(v) {
  const s = normalizeText(v).toLowerCase();

  if (!s) return "LOSS";

  if (s.includes("pending") || s.includes("wait") || s.includes("in progress")) return "PENDING";
  if (s.includes("loss") || s.includes("lost") || s.includes("fail")) return "LOSS";
  if (s.includes("success") || s.includes("won") || s.includes("win") || s.includes("gained")) return "SUCCESS";

  if (s === "p") return "PENDING";
  if (s === "s") return "SUCCESS";
  if (s === "l") return "LOSS";

  return "LOSS";
}

function normalizeCrestWise(v) {
  const s = normalizeText(v).toUpperCase();
  if (!s) return "";
  if (s.includes("CREST")) return "CREST";
  if (s.includes("WISE")) return "WISE";
  return s;
}

function pad2(n) {
  const x = Number(n);
  if (Number.isNaN(x)) return "";
  return String(x).padStart(2, "0");
}

function ymd(yyyy, mm, dd) {
  const Y = String(yyyy);
  const M = pad2(mm);
  const D = pad2(dd);
  if (!Y || !M || !D) return "";
  return `${Y}-${M}-${D}`;
}

/**
 * ✅ IMPORTANT: Your sheet date is MM/DD/YYYY
 * ✅ FIX: NO toISOString() (prevents timezone shifting)
 */
function toISODate(d) {
  if (!d) return "";

  if (typeof d === "string") {
    const raw = d.trim();
    if (!raw) return "";

    if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;

    const s = raw.replace(/[.\-]/g, "/");

    const m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/);
    if (m) {
      const a = Number(m[1]);
      const b = Number(m[2]);
      let yyyy = m[3];
      if (yyyy.length === 2) yyyy = `20${yyyy}`;

      let mm, dd;
      if (a > 12) {
        dd = a;
        mm = b;
      } else if (b > 12) {
        mm = a;
        dd = b;
      } else {
        mm = a;
        dd = b;
      }

      return ymd(Number(yyyy), mm, dd);
    }

    const m2 = s.match(/^(\d{1,2})\/(\d{1,2})$/);
    if (m2) {
      const a = Number(m2[1]);
      const b = Number(m2[2]);
      let mm, dd;

      if (a > 12) {
        dd = a;
        mm = b;
      } else if (b > 12) {
        mm = a;
        dd = b;
      } else {
        mm = a;
        dd = b;
      }

      return ymd(new Date().getFullYear(), mm, dd);
    }

    return "";
  }

  if (typeof d === "number") {
    const parsed = XLSX.SSF.parse_date_code(d);
    if (parsed && parsed.y && parsed.m && parsed.d) {
      return ymd(parsed.y, parsed.m, parsed.d);
    }
    return "";
  }

  if (d instanceof Date && !Number.isNaN(d.valueOf())) {
    return ymd(d.getFullYear(), d.getMonth() + 1, d.getDate());
  }

  return "";
}

function monthNameToNumber(s) {
  const m = String(s || "").trim().toLowerCase();
  const map = {
    jan: 1,
    january: 1,
    feb: 2,
    february: 2,
    mar: 3,
    march: 3,
    apr: 4,
    april: 4,
    may: 5,
    jun: 6,
    june: 6,
    jul: 7,
    july: 7,
    aug: 8,
    august: 8,
    sep: 9,
    sept: 9,
    september: 9,
    oct: 10,
    october: 10,
    nov: 11,
    november: 11,
    dec: 12,
    december: 12,
  };
  return map[m] || 0;
}

function toMonthKey(monthVal, fallbackISODate = "") {
  if (fallbackISODate) return fallbackISODate.slice(0, 7);

  const raw = normalizeText(monthVal);
  if (!raw) return "";

  const s = raw.replace(/\s+/g, " ").trim();

  const ym = s.match(/^(\d{4})[-/.](\d{1,2})$/);
  if (ym) return `${ym[1]}-${pad2(ym[2])}`;

  const my = s.match(/^(\d{1,2})[-/](\d{2,4})$/);
  if (my) {
    const mm = pad2(my[1]);
    let yy = my[2];
    if (yy.length === 2) yy = `20${yy}`;
    return `${yy}-${mm}`;
  }

  const nameYear = s.match(/^([a-zA-Z]+)[\s-/.](\d{2,4})$/);
  if (nameYear) {
    const mmNum = monthNameToNumber(nameYear[1]);
    if (!mmNum) return "";
    let yy = nameYear[2];
    if (yy.length === 2) yy = `20${yy}`;
    return `${yy}-${pad2(mmNum)}`;
  }

  const onlyName = monthNameToNumber(s);
  if (onlyName) return `${new Date().getFullYear()}-${pad2(onlyName)}`;

  const asNum = Number(s);
  if (!Number.isNaN(asNum) && asNum >= 1 && asNum <= 12) {
    return `${new Date().getFullYear()}-${pad2(asNum)}`;
  }

  return "";
}

function getYearFromMonthKey(mk) {
  if (!mk || typeof mk !== "string") return "";
  const m = mk.match(/^(\d{4})-\d{2}$/);
  return m ? m[1] : "";
}

function getShortMonthFromMonthKey(mk) {
  if (!mk || !mk.includes("-")) return "";
  const [y, m] = mk.split("-");
  const dt = new Date(Number(y), Number(m) - 1, 1);
  if (Number.isNaN(dt.valueOf())) return "";
  return dt.toLocaleString(undefined, { month: "short" });
}

function getMonthNumFromRow(r) {
  if (r?.monthKey && typeof r.monthKey === "string" && r.monthKey.includes("-")) {
    const parts = r.monthKey.split("-");
    if (parts.length === 2) return parts[1];
  }
  if (r?.date && typeof r.date === "string" && r.date.includes("-")) {
    const parts = r.date.split("-");
    if (parts.length >= 2) return parts[1];
  }
  return "";
}

/**
 * ✅ ISO week helpers (for weekly charts ONLY)
 * weekKey format: "YYYY-Www"
 */
function getISOWeekKeyFromISODate(iso) {
  if (!iso) return "";
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.valueOf())) return "";

  const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + (4 - day));

  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((date - yearStart) / 86400000) + 1) / 7);

  const yyyy = date.getUTCFullYear();
  const ww = String(weekNo).padStart(2, "0");
  return `${yyyy}-W${ww}`;
}

function mostCommonYear(rows) {
  const map = new Map();
  rows.forEach((r) => {
    const y = getYearFromMonthKey(r.monthKey);
    if (!y) return;
    map.set(y, (map.get(y) || 0) + 1);
  });
  let best = "";
  let bestN = -1;
  for (const [y, n] of map.entries()) {
    if (n > bestN) {
      bestN = n;
      best = y;
    }
  }
  return best;
}

function groupCount(rows, keyFn) {
  const map = new Map();
  rows.forEach((r) => {
    const k = keyFn(r);
    if (!k) return;
    map.set(k, (map.get(k) || 0) + 1);
  });
  return Array.from(map.entries())
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);
}

function buildDailyTrend(rows) {
  const map = new Map();
  rows.forEach((r) => {
    if (!r.date) return;
    if (!map.has(r.date)) map.set(r.date, { date: r.date, inquiries: 0, success: 0, loss: 0, pending: 0 });
    const obj = map.get(r.date);
    obj.inquiries += 1;
    if (r.status === "SUCCESS") obj.success += 1;
    if (r.status === "LOSS") obj.loss += 1;
    if (r.status === "PENDING") obj.pending += 1;
  });

  return Array.from(map.values())
    .sort((a, b) => (a.date < b.date ? -1 : 1))
    .map((x) => ({
      ...x,
      successRate: x.inquiries ? Number(((x.success / x.inquiries) * 100).toFixed(1)) : 0,
    }));
}

function buildWeeklyTrend(rows) {
  const map = new Map();

  rows.forEach((r) => {
    const wk = getISOWeekKeyFromISODate(r.date);
    if (!wk) return;

    if (!map.has(wk)) {
      map.set(wk, { weekKey: wk, week: wk, inquiries: 0, success: 0, loss: 0, pending: 0 });
    }
    const obj = map.get(wk);
    obj.inquiries += 1;
    if (r.status === "SUCCESS") obj.success += 1;
    if (r.status === "LOSS") obj.loss += 1;
    if (r.status === "PENDING") obj.pending += 1;
  });

  return Array.from(map.values())
    .sort((a, b) => (a.weekKey < b.weekKey ? -1 : 1))
    .map((x) => ({
      ...x,
      successRate: x.inquiries ? Number(((x.success / x.inquiries) * 100).toFixed(1)) : 0,
      ratioLabel: x.inquiries ? `${x.success}/${x.inquiries}` : "0/0",
    }));
}

function buildMonthlyTrendForYear(rows, yearStr) {
  const map = new Map();

  rows.forEach((r) => {
    if (!r.monthKey) return;
    if (yearStr && !r.monthKey.startsWith(`${yearStr}-`)) return;

    const mk = r.monthKey;
    if (!map.has(mk)) {
      map.set(mk, {
        monthKey: mk,
        month: getShortMonthFromMonthKey(mk),
        inquiries: 0,
        success: 0,
        loss: 0,
        pending: 0,
      });
    }
    const obj = map.get(mk);
    obj.inquiries += 1;
    if (r.status === "SUCCESS") obj.success += 1;
    if (r.status === "LOSS") obj.loss += 1;
    if (r.status === "PENDING") obj.pending += 1;
  });

  return Array.from(map.values())
    .sort((a, b) => (a.monthKey < b.monthKey ? -1 : 1))
    .map((x) => ({
      ...x,
      successRate: x.inquiries ? Number(((x.success / x.inquiries) * 100).toFixed(1)) : 0,
      ratioLabel: x.inquiries ? `${x.success}/${x.inquiries}` : "0/0",
    }));
}

function buildYearlyTrend(rows) {
  const map = new Map();

  rows.forEach((r) => {
    const y = getYearFromMonthKey(r.monthKey);
    if (!y) return;

    if (!map.has(y)) {
      map.set(y, { year: y, inquiries: 0, success: 0, loss: 0, pending: 0 });
    }
    const obj = map.get(y);
    obj.inquiries += 1;
    if (r.status === "SUCCESS") obj.success += 1;
    if (r.status === "LOSS") obj.loss += 1;
    if (r.status === "PENDING") obj.pending += 1;
  });

  return Array.from(map.values())
    .sort((a, b) => (a.year < b.year ? -1 : 1))
    .map((x) => ({
      ...x,
      successRate: x.inquiries ? Number(((x.success / x.inquiries) * 100).toFixed(1)) : 0,
      ratioLabel: x.inquiries ? `${x.success}/${x.inquiries}` : "0/0",
    }));
}

function uniqueSorted(arr) {
  return Array.from(new Set(arr.filter(Boolean))).sort((a, b) => (a < b ? -1 : 1));
}

function buildCustomerStats(rows) {
  const map = new Map();

  rows.forEach((r) => {
    const name = (r.customer || "").trim();
    if (!name) return;

    if (!map.has(name)) {
      map.set(name, { name, inquiries: 0, success: 0, pending: 0, loss: 0 });
    }

    const obj = map.get(name);
    obj.inquiries += 1;

    if (r.status === "SUCCESS") obj.success += 1;
    else if (r.status === "PENDING") obj.pending += 1;
    else obj.loss += 1;
  });

  const arr = Array.from(map.values()).map((x) => ({
    ...x,
    successRate: x.inquiries ? Number(((x.success / x.inquiries) * 100).toFixed(1)) : 0,
  }));

  arr.sort((a, b) => b.inquiries - a.inquiries);
  return arr;
}

function topByCount(arr) {
  if (!Array.isArray(arr) || arr.length === 0) return null;
  return arr[0];
}
function topNLabel(countArr, n = 3) {
  if (!Array.isArray(countArr) || countArr.length === 0) return "-";
  return countArr
    .slice(0, n)
    .map((x) => `${x.name} (${x.value})`)
    .join(" • ");
}
function pctChange(prev, curr) {
  const p = Number(prev || 0);
  const c = Number(curr || 0);
  if (!p && !c) return 0;
  if (!p) return 100;
  return Number((((c - p) / p) * 100).toFixed(1));
}
function signFmt(n) {
  const x = Number(n || 0);
  if (Number.isNaN(x)) return "0";
  return x > 0 ? `+${x}` : `${x}`;
}
function signPct(n) {
  const x = Number(n || 0);
  if (Number.isNaN(x)) return "0%";
  return x > 0 ? `+${x}%` : `${x}%`;
}
function getLastNDaysRange(n) {
  const end = new Date();
  const start = new Date();
  start.setDate(end.getDate() - (n - 1));
  const toISO = (d) => ymd(d.getFullYear(), d.getMonth() + 1, d.getDate());
  return { from: toISO(start), to: toISO(end) };
}

const MONTH_OPTIONS = [
  { value: "ALL", label: "All" },
  { value: "01", label: "January" },
  { value: "02", label: "February" },
  { value: "03", label: "March" },
  { value: "04", label: "April" },
  { value: "05", label: "May" },
  { value: "06", label: "June" },
  { value: "07", label: "July" },
  { value: "08", label: "August" },
  { value: "09", label: "September" },
  { value: "10", label: "October" },
  { value: "11", label: "November" },
  { value: "12", label: "December" },
];

/**
 * Per-sheet schema:
 */
const FIELD_CANDIDATES = {
  mode: ["mode", "mode air / sea", "mode \nair / sea", "air/sea", "transport mode"],

  // ✅ Expanded date candidates so EXPORT sheets are more likely to map correctly
  date: [
    "date",
    "dd/mm",
    "dd/mm/yyyy",
    "date (dd/mm)",
    "date \n (dd/mm)",
    "inquiry date",
    "inquiry dt",
    "created date",
    "date created",
    "received date",
    "date received",
    "enquiry date",
    "quotation date",
    "request date",
    "booking date",
  ],

  month: ["month", "month ", "month name", "month (text)", "month (dd/mm)", "mnth"],

  sales: ["sales", "sales person", "sales owner", "assigned to", "person responsible", "handled by", "executive"],

  customer: ["customer", "shipper", "consignee", "client"],

  destination: ["destination", "final destination", "pod", "port of discharge", "city"],

  pol: ["pol", "port of loading", "origin port", "loading port"],
  pod: ["pod", "port of discharge", "destination port", "discharge port"],
  containerType: ["container type", "container", "container type/lcl", "type", "equipment type"],
  movementType: ["movement type", "movement", "shipment type", "move type"],

  country: [
    "country",
    "country name",
    "country of origin",
    "origin country",
    "origin",
    "from country",
    "pol country",
    "pod country",
    "destination country",
  ],

  shippingTerm: ["shipping term", "incoterm", "terms"],

  status: [
    "success/loss/pending",
    "success / loss / pending",
    "success/loss",
    "success / loss",
    "success loss",
    "success-loss",
    "gained / lost",
    "gained/lost",
    "result",
    "outcome",
    "status",
    "current status",
  ],

  volume: ["volume", "weight", "weight/volume", "container", "container type/lcl", "cbm", "kgs"],
  reference: ["reference", "references", "booking", "booking no", "ref no", "reference/booking number"],
  remarks: ["remarks / updates", "remarks", "updates", "notes", "comment"],
  crestWise: ["crest/wise", "crest / wise", "crest wise", "crest & wise", "crest  / wise", "crest  wise"],
};

function pickByCandidates(raw, candidates) {
  const keys = Object.keys(raw || {});
  const normMap = new Map(keys.map((k) => [normKey(k), k]));

  for (const c of candidates) {
    const hit = normMap.get(normKey(c));
    if (hit !== undefined) return raw[hit];
  }

  for (const c of candidates) {
    const target = normKey(c);
    for (const k of keys) {
      if (normKey(k).includes(target)) return raw[k];
    }
  }
  return "";
}

function normalizeRow(raw) {
  const mode = pickByCandidates(raw, FIELD_CANDIDATES.mode);
  const date = pickByCandidates(raw, FIELD_CANDIDATES.date);
  const month = pickByCandidates(raw, FIELD_CANDIDATES.month);
  const status = pickByCandidates(raw, FIELD_CANDIDATES.status);
  const crestWise = pickByCandidates(raw, FIELD_CANDIDATES.crestWise);

  const isoDate = toISODate(date);
  const monthKey = toMonthKey(month, isoDate);

  const country = normalizePlace(pickByCandidates(raw, FIELD_CANDIDATES.country));
  const pol = normalizePlace(pickByCandidates(raw, FIELD_CANDIDATES.pol));
  const pod = normalizePlace(pickByCandidates(raw, FIELD_CANDIDATES.pod));
  const destination = normalizePlace(pickByCandidates(raw, FIELD_CANDIDATES.destination)) || pod;
  const containerType = normalizePlace(pickByCandidates(raw, FIELD_CANDIDATES.containerType)).toUpperCase();
  const movementType = normalizePlace(pickByCandidates(raw, FIELD_CANDIDATES.movementType)).toUpperCase();

  return {
    mode: normalizeMode(mode),
    date: isoDate,
    monthKey,
    crestWise: normalizeCrestWise(crestWise),

    sales: normalizePlace(pickByCandidates(raw, FIELD_CANDIDATES.sales)),
    customer: normalizeCustomer(pickByCandidates(raw, FIELD_CANDIDATES.customer)),

    country,
    destination,
    pol,
    pod,
    containerType,
    movementType,

    shippingTerm: normalizePlace(pickByCandidates(raw, FIELD_CANDIDATES.shippingTerm)).toUpperCase(),
    status: normalizeStatus(status),
    volumeRaw: normalizePlace(pickByCandidates(raw, FIELD_CANDIDATES.volume)),
    reference: normalizePlace(pickByCandidates(raw, FIELD_CANDIDATES.reference)),
    remarks: normalizePlace(pickByCandidates(raw, FIELD_CANDIDATES.remarks)),
    __rawKeys: Object.keys(raw || {}),
  };
}

const gradId = (prefix, idx) => `${prefix}-grad-${idx}`;

const modeGradientStops = [
  [COLORS.primary, COLORS.accent],
  [COLORS.secondary, COLORS.primary],
  [COLORS.accent, COLORS.primary],
  [COLORS.warning, COLORS.accent],
  [COLORS.success, COLORS.accent],
  [COLORS.danger, COLORS.warning],
];

const InquiryDashboard = ({ selectedSheetName = "IMPORT INQUIRIES", title = "Inquiry Dashboard", setCount }) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [sheetsData, setSheetsData] = useState({});
  const [activeSheet, setActiveSheet] = useState("");

  const [fMode, setFMode] = useState("ALL");
  const [fSales, setFSales] = useState("ALL");
  const [fCountry, setFCountry] = useState("ALL");
  const [fDestination, setFDestination] = useState("ALL");
  const [fPol, setFPol] = useState("ALL");
  const [fPod, setFPod] = useState("ALL");
  const [fContainerType, setFContainerType] = useState("ALL");
  const [fMovementType, setFMovementType] = useState("ALL");

  const [fTerm, setFTerm] = useState("ALL");
  const [fStatus, setFStatus] = useState("ALL");
  const [fCrestWise, setFCrestWise] = useState("ALL");
  const [fMonth, setFMonth] = useState("ALL");

  const [fFromDate, setFFromDate] = useState("");
  const [fToDate, setFToDate] = useState("");

  const [fYear, setFYear] = useState("ALL");

  const [customerSearch, setCustomerSearch] = useState("");

  const activeRows = useMemo(() => sheetsData[activeSheet] || [], [sheetsData, activeSheet]);

  useEffect(() => {
    if (typeof setCount === "function") {
      setCount(activeRows.length);
    }
  }, [activeRows, setCount]);

  const isArchiveSheet = useMemo(() => activeSheet.toUpperCase().includes("ARCHIVE"), [activeSheet]);
  const isExportSheet = useMemo(() => activeSheet.toUpperCase().includes("EXPORT"), [activeSheet]);
  const isFloSheet = useMemo(() => activeSheet.toUpperCase() === "FLO", [activeSheet]);
  const showExportLikeCharts = isExportSheet || isFloSheet;

  const hasMode = useMemo(() => activeRows.some((r) => r.mode), [activeRows]);
  const hasDate = useMemo(() => activeRows.some((r) => r.date), [activeRows]);
  const hasMonthKey = useMemo(() => activeRows.some((r) => r.monthKey), [activeRows]);
  const hasSales = useMemo(() => activeRows.some((r) => r.sales), [activeRows]);
  const hasCountry = useMemo(() => activeRows.some((r) => r.country), [activeRows]);
  const hasDestination = useMemo(() => activeRows.some((r) => r.destination), [activeRows]);
  const hasPol = useMemo(() => activeRows.some((r) => r.pol), [activeRows]);
  const hasPod = useMemo(() => activeRows.some((r) => r.pod), [activeRows]);
  const hasContainerType = useMemo(() => activeRows.some((r) => r.containerType), [activeRows]);
  const hasMovementType = useMemo(() => activeRows.some((r) => r.movementType), [activeRows]);
  const hasTerm = useMemo(() => activeRows.some((r) => r.shippingTerm), [activeRows]);
  const hasStatus = useMemo(() => activeRows.some((r) => r.status), [activeRows]);
  const hasCrestWise = useMemo(() => activeRows.some((r) => r.crestWise), [activeRows]);
  const hasCustomer = useMemo(() => activeRows.some((r) => r.customer), [activeRows]);

  const showTermFilter = !isArchiveSheet && !isFloSheet && hasTerm;
  const showYearFilter = isArchiveSheet && hasMonthKey;

  const resetFilters = () => {
    setFMode("ALL");
    setFSales("ALL");
    setFCountry("ALL");
    setFDestination("ALL");
    setFPol("ALL");
    setFPod("ALL");
    setFContainerType("ALL");
    setFMovementType("ALL");
    setFTerm("ALL");
    setFStatus("ALL");
    setFCrestWise("ALL");
    setFMonth("ALL");
    setFFromDate("");
    setFToDate("");
    setFYear("ALL");
    setCustomerSearch("");
  };

  useEffect(() => {
    setCustomerSearch("");
  }, [
    fMode,
    fSales,
    fCountry,
    fDestination,
    fPol,
    fPod,
    fContainerType,
    fMovementType,
    fTerm,
    fStatus,
    fCrestWise,
    fMonth,
    fFromDate,
    fToDate,
    fYear,
    activeSheet,
  ]);

  const loadExcelAllSheets = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(EXCEL_PUBLIC_PATH);
      if (!res.ok) throw new Error(`Could not load ${EXCEL_PUBLIC_PATH}. Put it in /public.`);

      const buf = await res.arrayBuffer();
      const wb = XLSX.read(buf, { type: "array" });

      const ALLOWED_EXCEL_SHEETS = new Set(["IMPORT INQUIRIES", "EXPORT INQUIRIES", "IMPORT INQUIRY ARCHIVE", "FLO"]);

      const data = {};
      wb.SheetNames.forEach((name) => {
        if (!ALLOWED_EXCEL_SHEETS.has(name)) return;
        const ws = wb.Sheets[name];
        const json = XLSX.utils.sheet_to_json(ws, { defval: "" });
        data[name] = json.map(normalizeRow);
      });

      setSheetsData(data);
      setActiveSheet(selectedSheetName || Object.keys(data)[0] || "");
    } catch (e) {
      console.error(e);
      setError(e.message || "Failed to load Excel workbook.");
      setSheetsData({});
      setActiveSheet("");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!GOOGLE_SHEETS?.length) return;

    const loadGoogleSheetsOnce = async () => {
      setLoading(true);
      try {
        const out = {};

        for (const tab of GOOGLE_SHEETS) {
          if (!tab.url || tab.url.includes("PASTE_EXPORT_INQUIRIES_CSV_URL_HERE")) {
            out[tab.name] = [];
            continue;
          }

          const res = await fetch(tab.url, { cache: "no-store" });
          if (!res.ok) throw new Error(`Failed to load: ${tab.name}`);
          const csvText = await res.text();

          const wb = XLSX.read(csvText, { type: "string" });
          const ws = wb.Sheets[wb.SheetNames[0]];
          const json = XLSX.utils.sheet_to_json(ws, { defval: "" });

          out[tab.name] = json.map(normalizeRow);
        }

        setSheetsData(out);
        setActiveSheet(selectedSheetName || GOOGLE_SHEETS[0].name);
        setError("");
      } catch (e) {
        console.error(e);
        setError(e.message || "Google Sheet load failed.");
      } finally {
        setLoading(false);
      }
    };

    loadGoogleSheetsOnce();
  }, []);

  useEffect(() => {
    if (selectedSheetName) {
      setActiveSheet(selectedSheetName);
    }
  }, [selectedSheetName]);

  useEffect(() => {
    resetFilters();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSheet]);

  const allYears = useMemo(() => {
    const ys = activeRows.map((r) => getYearFromMonthKey(r.monthKey)).filter(Boolean);
    return uniqueSorted(ys);
  }, [activeRows]);

  const clampToDateRange = (iso, fromISO, toISO) => {
    if (!iso) return false;
    if (fromISO && iso < fromISO) return false;
    if (toISO && iso > toISO) return false;
    return true;
  };

  const filtered = useMemo(() => {
    return activeRows.filter((r) => {
      if (fMode !== "ALL" && r.mode !== fMode) return false;
      if (fSales !== "ALL" && r.sales !== fSales) return false;

      if (fCountry !== "ALL" && r.country !== fCountry) return false;

      if (fDestination !== "ALL" && r.destination !== fDestination) return false;

      if (isFloSheet && fPol !== "ALL" && r.pol !== fPol) return false;
      if (isFloSheet && fPod !== "ALL" && r.pod !== fPod) return false;
      if (isFloSheet && fContainerType !== "ALL" && r.containerType !== fContainerType) return false;
      if (isFloSheet && fMovementType !== "ALL" && r.movementType !== fMovementType) return false;

      if (!isArchiveSheet && !isFloSheet && fTerm !== "ALL" && r.shippingTerm !== fTerm) return false;

      if (fStatus !== "ALL" && r.status !== fStatus) return false;

      if (!isArchiveSheet && hasCrestWise && fCrestWise !== "ALL" && r.crestWise !== fCrestWise) return false;

      if (isArchiveSheet && fYear !== "ALL") {
        const y = getYearFromMonthKey(r.monthKey);
        if (!y || y !== fYear) return false;
      }

      if (fMonth !== "ALL") {
        const m = getMonthNumFromRow(r);
        if (!m || m !== fMonth) return false;
      }

      if (fFromDate || fToDate) {
        if (!clampToDateRange(r.date, fFromDate, fToDate)) return false;
      }

      return true;
    });
  }, [
    activeRows,
    fMode,
    fSales,
    fCountry,
    fDestination,
    fPol,
    fPod,
    fContainerType,
    fMovementType,
    fTerm,
    fStatus,
    fCrestWise,
    fMonth,
    fFromDate,
    fToDate,
    fYear,
    isArchiveSheet,
    isFloSheet,
    hasCrestWise,
  ]);

  const monthYearForCurrentSheet = useMemo(() => {
    const byData = mostCommonYear(filtered);
    return byData || String(new Date().getFullYear());
  }, [filtered]);

  const metrics = useMemo(() => {
    const total = filtered.length;
    const success = filtered.filter((r) => r.status === "SUCCESS").length;
    const pending = filtered.filter((r) => r.status === "PENDING").length;
    const loss = filtered.filter((r) => r.status === "LOSS").length;
    const successRate = total ? Number(((success / total) * 100).toFixed(1)) : 0;

    const modeCounts = groupCount(filtered, (r) => r.mode);
    const salesCounts = groupCount(filtered, (r) => r.sales);
    const countryCounts = groupCount(filtered, (r) => r.country);
    const destinationCounts = groupCount(filtered, (r) => r.destination);
    const polCounts = groupCount(filtered, (r) => r.pol);
    const podCounts = groupCount(filtered, (r) => r.pod);
    const containerTypeCounts = groupCount(filtered, (r) => r.containerType);
    const movementTypeCounts = groupCount(filtered, (r) => r.movementType);
    const termCounts = groupCount(filtered, (r) => r.shippingTerm);
    const statusCounts = groupCount(filtered, (r) => r.status);

    const daily = buildDailyTrend(filtered);
    const weeklyAll = buildWeeklyTrend(filtered);

    const monthlyForYear = buildMonthlyTrendForYear(filtered, monthYearForCurrentSheet);
    const yearlyAll = buildYearlyTrend(filtered);

    let bestMonth = null;
    if (monthlyForYear.length > 0) {
      bestMonth = [...monthlyForYear].sort((a, b) => b.inquiries - a.inquiries)[0];
    }

    let mom = { delta: 0, pct: 0, from: "", to: "" };
    if (monthlyForYear.length >= 2) {
      const sorted = [...monthlyForYear].sort((a, b) => (a.monthKey < b.monthKey ? -1 : 1));
      const prev = sorted[sorted.length - 2];
      const curr = sorted[sorted.length - 1];
      const delta = (curr?.inquiries || 0) - (prev?.inquiries || 0);
      const pct = pctChange(prev?.inquiries || 0, curr?.inquiries || 0);
      mom = {
        delta,
        pct,
        from: prev?.month || "",
        to: curr?.month || "",
      };
    }

    let winLossTrend = { delta: 0, pct: 0, last: 0, prev: 0 };
    if (daily.length > 0) {
      const r1 = getLastNDaysRange(30);
      const r2To = r1.from;
      const r2End = new Date(`${r2To}T00:00:00`);
      r2End.setDate(r2End.getDate() - 1);
      const r2Start = new Date(r2End);
      r2Start.setDate(r2End.getDate() - 29);
      const r2 = {
        from: ymd(r2Start.getFullYear(), r2Start.getMonth() + 1, r2Start.getDate()),
        to: ymd(r2End.getFullYear(), r2End.getMonth() + 1, r2End.getDate()),
      };

      const inRange = (iso, fromISO, toISO) => iso && (!fromISO || iso >= fromISO) && (!toISO || iso <= toISO);

      const lastScore = filtered.reduce((acc, r) => {
        if (!inRange(r.date, r1.from, r1.to)) return acc;
        if (r.status === "SUCCESS") return acc + 1;
        if (r.status === "LOSS") return acc - 1;
        return acc;
      }, 0);

      const prevScore = filtered.reduce((acc, r) => {
        if (!inRange(r.date, r2.from, r2.to)) return acc;
        if (r.status === "SUCCESS") return acc + 1;
        if (r.status === "LOSS") return acc - 1;
        return acc;
      }, 0);

      winLossTrend = {
        last: lastScore,
        prev: prevScore,
        delta: lastScore - prevScore,
        pct: pctChange(Math.abs(prevScore), Math.abs(lastScore)),
      };
    }

    const topCountry = topByCount(countryCounts);
    const topCountriesLabel = topNLabel(countryCounts, 3);

    const topDestination = topByCount(destinationCounts);

    return {
      total,
      success,
      pending,
      loss,
      successRate,

      modeCounts,
      salesCounts,
      countryCounts,
      destinationCounts,
      polCounts,
      podCounts,
      containerTypeCounts,
      movementTypeCounts,
      termCounts,
      statusCounts,

      daily,
      weeklyAll,
      monthlyForYear,
      yearlyAll,

      bestMonth,
      mom,
      winLossTrend,

      topCountry,
      topCountriesLabel,
      topDestination,
    };
  }, [filtered, monthYearForCurrentSheet]);

  const allModes = useMemo(() => uniqueSorted(activeRows.map((r) => r.mode)), [activeRows]);
  const allSales = useMemo(() => uniqueSorted(activeRows.map((r) => r.sales)), [activeRows]);
  const allCountries = useMemo(() => uniqueSorted(activeRows.map((r) => r.country)), [activeRows]);
  const allDestinations = useMemo(() => uniqueSorted(activeRows.map((r) => r.destination)), [activeRows]);
  const allPols = useMemo(() => uniqueSorted(activeRows.map((r) => r.pol)), [activeRows]);
  const allPods = useMemo(() => uniqueSorted(activeRows.map((r) => r.pod)), [activeRows]);
  const allContainerTypes = useMemo(() => uniqueSorted(activeRows.map((r) => r.containerType)), [activeRows]);
  const allMovementTypes = useMemo(() => uniqueSorted(activeRows.map((r) => r.movementType)), [activeRows]);
  const allTerms = useMemo(() => uniqueSorted(activeRows.map((r) => r.shippingTerm)), [activeRows]);

  const showWeeklyPanel = hasDate && metrics.weeklyAll.length > 0;
  const showMonthlyPanel = hasMonthKey && !isArchiveSheet && metrics.monthlyForYear.length > 0;
  const showYearlyPanel = hasMonthKey && isArchiveSheet && metrics.yearlyAll.length > 0;
  const showEmpty = !loading && filtered.length === 0;

  const customerStatsAll = useMemo(() => buildCustomerStats(filtered), [filtered]);

  const customerChartData = useMemo(() => {
    const topN = 15;
    const top = customerStatsAll.slice(0, topN);

    const rest = customerStatsAll.slice(topN);
    const othersCount = rest.reduce((sum, x) => sum + x.inquiries, 0);

    const out = top.map((x) => ({ name: x.name, value: x.inquiries }));
    if (othersCount > 0) out.push({ name: "Others", value: othersCount });

    return out;
  }, [customerStatsAll]);

  const customerTableData = useMemo(() => {
    const q = customerSearch.trim().toLowerCase();
    if (!q) return customerStatsAll;
    return customerStatsAll.filter((x) => x.name.toLowerCase().includes(q));
  }, [customerStatsAll, customerSearch]);

  return (
    <div className="home-shell">
      <div className="dash-header">
        <div>
          <h2>{title}</h2>
          <p>
            Source: <b>{GOOGLE_SHEETS?.length ? "Updating Real Time from the Google Sheet" : EXCEL_PUBLIC_PATH}</b>
          </p>
        </div>
        <div className="dash-actions">
          {!GOOGLE_SHEETS?.length && (
            <button className="btn btn-ghost" onClick={loadExcelAllSheets} disabled={loading}>
              Refresh Excel
            </button>
          )}
        </div>
      </div>

      {error && <div className="error-banner">{error}</div>}

      <div className="filters">
        {!isFloSheet && <div className="filter">
          <label>Mode</label>
          <select value={fMode} onChange={(e) => setFMode(e.target.value)} disabled={!hasMode}>
            <option value="ALL">All</option>
            {allModes.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>}

        {!isFloSheet && <div className="filter">
          <label>Sales</label>
          <select value={fSales} onChange={(e) => setFSales(e.target.value)} disabled={!hasSales}>
            <option value="ALL">All</option>
            {allSales.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>}

        {!isFloSheet && <div className="filter">
          <label>Country</label>
          <select value={fCountry} onChange={(e) => setFCountry(e.target.value)} disabled={!hasCountry}>
            <option value="ALL">All</option>
            {allCountries.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>}

        {showExportLikeCharts && hasDestination && (
          <div className="filter">
            <label>Destination</label>
            <select value={fDestination} onChange={(e) => setFDestination(e.target.value)}>
              <option value="ALL">All</option>
              {allDestinations.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
        )}

        {showTermFilter && (
          <div className="filter">
            <label>Shipping Term</label>
            <select value={fTerm} onChange={(e) => setFTerm(e.target.value)} disabled={!hasTerm}>
              <option value="ALL">All</option>
              {allTerms.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        )}

        {!isFloSheet && <div className="filter">
          <label>Status</label>
          <select value={fStatus} onChange={(e) => setFStatus(e.target.value)} disabled={!hasStatus}>
            <option value="ALL">All</option>
            <option value="SUCCESS">SUCCESS</option>
            <option value="PENDING">PENDING</option>
            <option value="LOSS">LOSS</option>
          </select>
        </div>}

        {!isArchiveSheet && !isFloSheet && hasCrestWise && (
          <div className="filter">
            <label>Crest / Wise</label>
            <select value={fCrestWise} onChange={(e) => setFCrestWise(e.target.value)}>
              <option value="ALL">All</option>
              <option value="CREST">CREST</option>
              <option value="WISE">WISE</option>
            </select>
          </div>
        )}

        {showYearFilter && (
          <div className="filter">
            <label>Year</label>
            <select value={fYear} onChange={(e) => setFYear(e.target.value)}>
              <option value="ALL">All</option>
              {allYears.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
        )}


        {isFloSheet && (
          <>
            <div className="filter">
              <label>POL</label>
              <select value={fPol} onChange={(e) => setFPol(e.target.value)} disabled={!hasPol}>
                <option value="ALL">All</option>
                {allPols.map((x) => (
                  <option key={x} value={x}>{x}</option>
                ))}
              </select>
            </div>

            <div className="filter">
              <label>POD</label>
              <select value={fPod} onChange={(e) => setFPod(e.target.value)} disabled={!hasPod}>
                <option value="ALL">All</option>
                {allPods.map((x) => (
                  <option key={x} value={x}>{x}</option>
                ))}
              </select>
            </div>

            <div className="filter">
              <label>Container Type</label>
              <select value={fContainerType} onChange={(e) => setFContainerType(e.target.value)} disabled={!hasContainerType}>
                <option value="ALL">All</option>
                {allContainerTypes.map((x) => (
                  <option key={x} value={x}>{x}</option>
                ))}
              </select>
            </div>

            <div className="filter">
              <label>Movement Type</label>
              <select value={fMovementType} onChange={(e) => setFMovementType(e.target.value)} disabled={!hasMovementType}>
                <option value="ALL">All</option>
                {allMovementTypes.map((x) => (
                  <option key={x} value={x}>{x}</option>
                ))}
              </select>
            </div>
          </>
        )}
        {/* ✅ Date Range
            Enabled for EXPORT too.
            Removed disabled={!hasDate} so the controls are always usable.
        */}
        {!isFloSheet && <div className="filter date-range">
          <label>Date Range</label>

          <div className="date-row">
            <div className="date-field">
              <span className="date-caption">From</span>
              <input
                type="date"
                value={fFromDate}
                onChange={(e) => {
                  const v = e.target.value || "";
                  setFFromDate(v);
                  if (fToDate && v && fToDate < v) setFToDate("");
                }}
              />
            </div>

            <div className="date-field">
              <span className="date-caption">To</span>
              <input
                type="date"
                value={fToDate}
                onChange={(e) => setFToDate(e.target.value || "")}
                min={fFromDate || undefined}
              />
            </div>

            <button className="btn btn-reset" onClick={resetFilters} type="button">
              Reset Filters
            </button>
          </div>

          <div className="date-hint">
            Select the <b>same date</b> in From &amp; To to get only that day.
          </div>
        </div>}

        <div className="filter">
          <label>Month</label>
          <select value={fMonth} onChange={(e) => setFMonth(e.target.value)}>
            {MONTH_OPTIONS.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {showEmpty && <div className="empty-state">No inquiries</div>}

      {!showEmpty && (
        <>
          <div className="kpis">
            <div className="kpi">
              <div className="kpi-label">Total Inquires</div>
              <div className="kpi-value">{loading ? "…" : metrics.total}</div>
              <div className="kpi-hint">Filtered rows</div>
            </div>

            {hasStatus && (
              <>
                <div className="kpi">
                  <div className="kpi-label">Success</div>
                  <div className="kpi-value">{loading ? "…" : metrics.success}</div>
                  <div className="kpi-hint">Detected from status</div>
                </div>

                <div className="kpi">
                  <div className="kpi-label">Pending</div>
                  <div className="kpi-value">{loading ? "…" : metrics.pending}</div>
                  <div className="kpi-hint">Detected from status</div>
                </div>

                <div className="kpi">
                  <div className="kpi-label">Loss</div>
                  <div className="kpi-value">{loading ? "…" : metrics.loss}</div>
                  <div className="kpi-hint">Detected from status</div>
                </div>

                <div className="kpi">
                  <div className="kpi-label">Success Rate</div>
                  <div className="kpi-value">{loading ? "…" : `${metrics.successRate}%`}</div>
                  <div className="kpi-hint">Success ÷ total</div>
                </div>
              </>
            )}

            {!isArchiveSheet && metrics.bestMonth && (
              <div className="kpi">
                <div className="kpi-label">Best Month</div>
                <div className="kpi-value">{loading ? "…" : `${metrics.bestMonth.month}`}</div>
                <div className="kpi-hint">
                  {loading ? "…" : `${metrics.bestMonth.inquiries} inquiries • ${metrics.bestMonth.successRate}% win`}
                </div>
              </div>
            )}

            {hasDestination && (
              <div className="kpi">
                <div className="kpi-label">Top Destination</div>
                <div className="kpi-value">{loading ? "…" : metrics.topDestination?.name || "-"}</div>
                <div className="kpi-hint">{loading ? "…" : `Count: ${metrics.topDestination?.value ?? 0}`}</div>
              </div>
            )}

            {!showExportLikeCharts && hasCountry && (
              <div className="kpi">
                <div className="kpi-label">Top Countries</div>
                <div className="kpi-value">{loading ? "…" : metrics.topCountry?.name || "-"}</div>
                <div className="kpi-hint">{loading ? "…" : metrics.topCountriesLabel}</div>
              </div>
            )}

            {!isArchiveSheet && metrics.monthlyForYear.length >= 2 && (
              <div className="kpi">
                <div className="kpi-label">MoM Change</div>
                <div className="kpi-value">{loading ? "…" : signPct(metrics.mom.pct)}</div>
                <div className="kpi-hint">
                  {loading ? "…" : `${metrics.mom.from} → ${metrics.mom.to} (${signFmt(metrics.mom.delta)} inquiries)`}
                </div>
              </div>
            )}

            {hasDate && (
              <div className="kpi">
                <div className="kpi-label">Win/Loss Trend</div>
                <div className="kpi-value">{loading ? "…" : signFmt(metrics.winLossTrend.delta)}</div>
                <div className="kpi-hint">
                  {loading ? "…" : `Score: ${metrics.winLossTrend.last} vs ${metrics.winLossTrend.prev} (30d vs prev 30d)`}
                </div>
              </div>
            )}
          </div>

          <div className="grid">
            {showWeeklyPanel && (
              <div className="panel wide">
                <div className="panel-title">Weekly Stats — Total vs Success + Rate</div>
                <div className="panel-body">
                  <ResponsiveContainer width="100%" height={340}>
                    <ComposedChart data={metrics.weeklyAll}>
                      <defs>
                        <linearGradient id="barGradWeekTotal" x1="0" y1="0" x2="1" y2="1">
                          <stop offset="0%" stopColor={COLORS.secondary} />
                          <stop offset="100%" stopColor={COLORS.accent} />
                        </linearGradient>
                        <linearGradient id="barGradWeekSuccess" x1="0" y1="0" x2="1" y2="1">
                          <stop offset="0%" stopColor={COLORS.success} />
                          <stop offset="100%" stopColor={COLORS.accent} />
                        </linearGradient>
                        <linearGradient id="lineGradWeekRate" x1="0" y1="0" x2="1" y2="0">
                          <stop offset="0%" stopColor={COLORS.primary} />
                          <stop offset="100%" stopColor={COLORS.accent} />
                        </linearGradient>
                      </defs>

                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="week" tick={{ fontSize: 12 }} interval={0} angle={-10} textAnchor="end" height={60} />
                      <YAxis yAxisId="left" tick={{ fontSize: 12 }} />
                      <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 12 }} domain={[0, 100]} tickFormatter={(v) => `${v}%`} />
                      <Tooltip
                        formatter={(value, name) => (name === "Success Rate (%)" ? [`${value}%`, name] : [value, name])}
                        labelFormatter={(label) => `Week: ${label}`}
                      />
                      <Legend formatter={legendFormatter} />

                      <Bar yAxisId="left" dataKey="inquiries" name="Total Inquiries" fill="url(#barGradWeekTotal)" radius={[10, 10, 8, 8]} />
                      <Bar yAxisId="left" dataKey="success" name="Success Inquiries" fill="url(#barGradWeekSuccess)" radius={[10, 10, 8, 8]} />
                      <Line yAxisId="right" type="monotone" dataKey="successRate" name="Success Rate (%)" dot={false} stroke="url(#lineGradWeekRate)" strokeWidth={3} />
                    </ComposedChart>
                  </ResponsiveContainer>

                  <div className="month-hint">
                    Weekly ratio is <b>Success ÷ Total</b> (and % line). Filters apply.
                  </div>
                </div>
              </div>
            )}

            {hasStatus && (
              <div className="panel">
                <div className="panel-title">Status Split</div>
                <div className="panel-body">
                  <ResponsiveContainer width="100%" height={320}>
                    <PieChart>
                      <Pie data={metrics.statusCounts} dataKey="value" nameKey="name" outerRadius={110} label>
                        {metrics.statusCounts.map((entry, idx) => {
                          let fill = COLORS.gray;
                          if (entry.name === "SUCCESS") fill = COLORS.success;
                          if (entry.name === "PENDING") fill = COLORS.warning;
                          if (entry.name === "LOSS") fill = COLORS.danger;
                          return <Cell key={idx} fill={fill} />;
                        })}
                      </Pie>
                      <Tooltip />
                      <Legend formatter={legendFormatter} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {showMonthlyPanel && (
              <div className="panel wide">
                <div className="panel-title">Monthly Stats ({monthYearForCurrentSheet}) — Total vs Success + Ratio</div>
                <div className="panel-body">
                  <ResponsiveContainer width="100%" height={340}>
                    <ComposedChart data={metrics.monthlyForYear}>
                      <defs>
                        <linearGradient id="barGradMonthTotal" x1="0" y1="0" x2="1" y2="1">
                          <stop offset="0%" stopColor={COLORS.secondary} />
                          <stop offset="100%" stopColor={COLORS.accent} />
                        </linearGradient>
                        <linearGradient id="barGradMonthSuccess" x1="0" y1="0" x2="1" y2="1">
                          <stop offset="0%" stopColor={COLORS.success} />
                          <stop offset="100%" stopColor={COLORS.accent} />
                        </linearGradient>
                        <linearGradient id="lineGradMonthRatio" x1="0" y1="0" x2="1" y2="0">
                          <stop offset="0%" stopColor={COLORS.primary} />
                          <stop offset="100%" stopColor={COLORS.accent} />
                        </linearGradient>
                      </defs>

                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                      <YAxis yAxisId="left" tick={{ fontSize: 12 }} />
                      <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 12 }} domain={[0, 100]} tickFormatter={(v) => `${v}%`} />
                      <Tooltip
                        formatter={(value, name) => (name === "Success Rate (%)" ? [`${value}%`, name] : [value, name])}
                        labelFormatter={(label) => `Month: ${label}`}
                      />
                      <Legend formatter={legendFormatter} />

                      <Bar yAxisId="left" dataKey="inquiries" name="Total Inquiries" fill="url(#barGradMonthTotal)" radius={[10, 10, 8, 8]} />
                      <Bar yAxisId="left" dataKey="success" name="Success Inquiries" fill="url(#barGradMonthSuccess)" radius={[10, 10, 8, 8]} />
                      <Line yAxisId="right" type="monotone" dataKey="successRate" name="Success Rate (%)" dot={false} stroke="url(#lineGradMonthRatio)" strokeWidth={3} />
                    </ComposedChart>
                  </ResponsiveContainer>

                  <div className="month-hint">
                    Ratio is <b>Success ÷ Total</b> (and % line). Filters apply.
                  </div>
                </div>
              </div>
            )}

            {showYearlyPanel && (
              <div className="panel wide">
                <div className="panel-title">Yearly Stats — Total vs Success + Ratio</div>
                <div className="panel-body">
                  <ResponsiveContainer width="100%" height={340}>
                    <ComposedChart data={metrics.yearlyAll}>
                      <defs>
                        <linearGradient id="barGradYearTotal" x1="0" y1="0" x2="1" y2="1">
                          <stop offset="0%" stopColor={COLORS.secondary} />
                          <stop offset="100%" stopColor={COLORS.accent} />
                        </linearGradient>
                        <linearGradient id="barGradYearSuccess" x1="0" y1="0" x2="1" y2="1">
                          <stop offset="0%" stopColor={COLORS.success} />
                          <stop offset="100%" stopColor={COLORS.accent} />
                        </linearGradient>
                        <linearGradient id="lineGradYearRate" x1="0" y1="0" x2="1" y2="0">
                          <stop offset="0%" stopColor={COLORS.primary} />
                          <stop offset="100%" stopColor={COLORS.accent} />
                        </linearGradient>
                      </defs>

                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="year" tick={{ fontSize: 12 }} />
                      <YAxis yAxisId="left" tick={{ fontSize: 12 }} />
                      <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 12 }} domain={[0, 100]} tickFormatter={(v) => `${v}%`} />
                      <Tooltip
                        formatter={(value, name) => (name === "Success Rate (%)" ? [`${value}%`, name] : [value, name])}
                        labelFormatter={(label) => `Year: ${label}`}
                      />
                      <Legend formatter={legendFormatter} />

                      <Bar yAxisId="left" dataKey="inquiries" name="Total Inquiries" fill="url(#barGradYearTotal)" radius={[10, 10, 8, 8]} />
                      <Bar yAxisId="left" dataKey="success" name="Success Inquiries" fill="url(#barGradYearSuccess)" radius={[10, 10, 8, 8]} />
                      <Line yAxisId="right" type="monotone" dataKey="successRate" name="Success Rate (%)" dot={false} stroke="url(#lineGradYearRate)" strokeWidth={3} />
                    </ComposedChart>
                  </ResponsiveContainer>

                  <div className="month-hint">
                    Ratio is <b>Success ÷ Total</b> (and % line). Filters apply.
                  </div>
                </div>
              </div>
            )}

            {!showExportLikeCharts && hasMode && (
              <div className="panel">
                <div className="panel-title">Mode Split</div>
                <div className="panel-body">
                  <ResponsiveContainer width="100%" height={320}>
                    <PieChart>
                      <defs>
                        {metrics.modeCounts.map((_, idx) => {
                          const [a, b] = modeGradientStops[idx % modeGradientStops.length];
                          return (
                            <linearGradient key={idx} id={gradId("mode", idx)} x1="0" y1="0" x2="1" y2="1">
                              <stop offset="0%" stopColor={a} />
                              <stop offset="100%" stopColor={b} />
                            </linearGradient>
                          );
                        })}
                      </defs>

                      <Pie data={metrics.modeCounts} dataKey="value" nameKey="name" outerRadius={110} label>
                        {metrics.modeCounts.map((_, idx) => (
                          <Cell key={idx} fill={`url(#${gradId("mode", idx)})`} />
                        ))}
                      </Pie>

                      <Tooltip />
                      <Legend formatter={legendFormatter} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {hasDate && (
              <div className="panel wide">
                <div className="panel-title">Daily Trend</div>
                <div className="panel-body">
                  <ResponsiveContainer width="100%" height={320}>
                    <LineChart data={metrics.daily}>
                      <defs>
                        <linearGradient id="lineGradInquiries" x1="0" y1="0" x2="1" y2="0">
                          <stop offset="0%" stopColor={COLORS.primary} />
                          <stop offset="100%" stopColor={COLORS.accent} />
                        </linearGradient>
                        <linearGradient id="lineGradSuccessRate" x1="0" y1="0" x2="1" y2="0">
                          <stop offset="0%" stopColor={COLORS.success} />
                          <stop offset="100%" stopColor={COLORS.accent} />
                        </linearGradient>
                      </defs>

                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                      <YAxis tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Legend formatter={legendFormatter} />

                      <Line type="monotone" dataKey="inquiries" name="Inquiries" dot={false} stroke="url(#lineGradInquiries)" strokeWidth={3} />

                      {hasStatus && (
                        <Line
                          type="monotone"
                          dataKey="successRate"
                          name="Success Rate (%)"
                          dot={false}
                          stroke="url(#lineGradSuccessRate)"
                          strokeWidth={3}
                        />
                      )}
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {!showExportLikeCharts && !isArchiveSheet && hasTerm && (
              <div className="panel">
                <div className="panel-title">Shipping Terms</div>
                <div className="panel-body">
                  <ResponsiveContainer width="100%" height={320}>
                    <BarChart data={metrics.termCounts.slice(0, 10)}>
                      <defs>
                        <linearGradient id="barGradTerm" x1="0" y1="0" x2="1" y2="1">
                          <stop offset="0%" stopColor={COLORS.accent} />
                          <stop offset="100%" stopColor={COLORS.primary} />
                        </linearGradient>
                      </defs>

                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                      <YAxis tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Legend formatter={legendFormatter} />
                      <Bar dataKey="value" name="Count" fill="url(#barGradTerm)" radius={[10, 10, 8, 8]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {hasSales && (
              <div className="panel wide">
                <div className="panel-title">Inquiry Count</div>
                <div className="panel-body">
                  <ResponsiveContainer width="100%" height={320}>
                    <BarChart data={metrics.salesCounts.slice(0, 12)}>
                      <defs>
                        <linearGradient id="barGradSales" x1="0" y1="0" x2="1" y2="1">
                          <stop offset="0%" stopColor={COLORS.primary} />
                          <stop offset="100%" stopColor={COLORS.secondary} />
                        </linearGradient>
                      </defs>

                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" tick={{ fontSize: 12 }} interval={0} angle={-10} textAnchor="end" height={60} />
                      <YAxis tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Legend formatter={legendFormatter} />
                      <Bar dataKey="value" name="Count" fill="url(#barGradSales)" radius={[10, 10, 8, 8]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {hasCountry && (
              <div className="panel wide">
                <div className="panel-title">Top Countries</div>
                <div className="panel-body">
                  <ResponsiveContainer width="100%" height={320}>
                    <BarChart data={metrics.countryCounts.slice(0, 12)}>
                      <defs>
                        <linearGradient id="barGradCountry" x1="0" y1="0" x2="1" y2="1">
                          <stop offset="0%" stopColor={COLORS.secondary} />
                          <stop offset="100%" stopColor={COLORS.accent} />
                        </linearGradient>
                      </defs>

                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" tick={{ fontSize: 12 }} interval={0} angle={-10} textAnchor="end" height={60} />
                      <YAxis tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Legend formatter={legendFormatter} />
                      <Bar dataKey="value" name="Count" fill="url(#barGradCountry)" radius={[10, 10, 8, 8]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {showExportLikeCharts && hasDestination && (
              <div className="panel wide">
                <div className="panel-title">Destinations (filtered by Country)</div>
                <div className="panel-body">
                  <ResponsiveContainer width="100%" height={320}>
                    <BarChart data={metrics.destinationCounts.slice(0, 12)}>
                      <defs>
                        <linearGradient id="barGradDestination" x1="0" y1="0" x2="1" y2="1">
                          <stop offset="0%" stopColor={COLORS.primary} />
                          <stop offset="100%" stopColor={COLORS.accent} />
                        </linearGradient>
                      </defs>

                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" tick={{ fontSize: 12 }} interval={0} angle={-10} textAnchor="end" height={60} />
                      <YAxis tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Legend formatter={legendFormatter} />
                      <Bar dataKey="value" name="Count" fill="url(#barGradDestination)" radius={[10, 10, 8, 8]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}



            {isFloSheet && hasPol && (
              <div className="panel wide">
                <div className="panel-title">Top POL</div>
                <div className="panel-body">
                  <ResponsiveContainer width="100%" height={320}>
                    <BarChart data={metrics.polCounts.slice(0, 12)}>
                      <defs>
                        <linearGradient id="barGradPol" x1="0" y1="0" x2="1" y2="1">
                          <stop offset="0%" stopColor={COLORS.primary} />
                          <stop offset="100%" stopColor={COLORS.accent} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" tick={{ fontSize: 12 }} interval={0} angle={-10} textAnchor="end" height={60} />
                      <YAxis tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Legend formatter={legendFormatter} />
                      <Bar dataKey="value" name="Count" fill="url(#barGradPol)" radius={[10, 10, 8, 8]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {isFloSheet && hasContainerType && (
              <div className="panel">
                <div className="panel-title">Container Type Split</div>
                <div className="panel-body">
                  <ResponsiveContainer width="100%" height={320}>
                    <BarChart data={metrics.containerTypeCounts.slice(0, 12)}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" tick={{ fontSize: 12 }} interval={0} angle={-10} textAnchor="end" height={60} />
                      <YAxis tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Legend formatter={legendFormatter} />
                      <Bar dataKey="value" name="Count" fill={COLORS.secondary} radius={[10, 10, 8, 8]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {isFloSheet && hasMovementType && (
              <div className="panel">
                <div className="panel-title">Movement Type Split</div>
                <div className="panel-body">
                  <ResponsiveContainer width="100%" height={320}>
                    <BarChart data={metrics.movementTypeCounts.slice(0, 12)}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" tick={{ fontSize: 12 }} interval={0} angle={-10} textAnchor="end" height={60} />
                      <YAxis tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Legend formatter={legendFormatter} />
                      <Bar dataKey="value" name="Count" fill={COLORS.accent} radius={[10, 10, 8, 8]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}
            {hasCustomer && (
              <div className="panel wide">
                <div className="panel-title">Top Customers (Top 15 + Others)</div>

                <div className="panel-body">
                  <div className="customer-top">
                    <div className="customer-chart">
                      <ResponsiveContainer width="100%" height={320}>
                        <BarChart data={customerChartData}>
                          <defs>
                            <linearGradient id="barGradCustomer" x1="0" y1="0" x2="1" y2="1">
                              <stop offset="0%" stopColor={COLORS.primary} />
                              <stop offset="100%" stopColor={COLORS.secondary} />
                            </linearGradient>
                          </defs>

                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="name" tick={{ fontSize: 12 }} interval={0} angle={-10} textAnchor="end" height={70} />
                          <YAxis tick={{ fontSize: 12 }} />
                          <Tooltip />
                          <Legend formatter={legendFormatter} />
                          <Bar dataKey="value" name="Inquiries" fill="url(#barGradCustomer)" radius={[10, 10, 8, 8]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>

                    <div className="customer-side">
                      <label className="customer-search-label">Search Customer</label>
                      <input
                        className="customer-search-input"
                        value={customerSearch}
                        onChange={(e) => setCustomerSearch(e.target.value)}
                        placeholder="Type a customer name..."
                      />
                      <div className="customer-search-hint">
                        Showing <b>{Math.min(customerTableData.length, 200)}</b> of <b>{customerTableData.length}</b>
                      </div>
                    </div>
                  </div>

                  <div className="customer-table-wrap">
                    <table className="customer-table">
                      <thead>
                        <tr>
                          <th>Customer</th>
                          <th>Inquiries</th>
                          <th>Success</th>
                          <th>Pending</th>
                          <th>Loss</th>
                          <th>Success Rate</th>
                        </tr>
                      </thead>

                      <tbody>
                        {customerTableData.slice(0, 200).map((row) => (
                          <tr key={row.name}>
                            <td className="customer-name">{row.name}</td>
                            <td>{row.inquiries}</td>
                            <td>{row.success}</td>
                            <td>{row.pending}</td>
                            <td>{row.loss}</td>
                            <td>{row.successRate}%</td>
                          </tr>
                        ))}

                        {customerTableData.length === 0 && (
                          <tr>
                            <td colSpan={6} className="customer-empty">
                              No customers match your search.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>

                    {customerTableData.length > 200 && (
                      <div className="customer-table-note">Showing first 200 rows. Refine search to narrow down.</div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default InquiryDashboard;