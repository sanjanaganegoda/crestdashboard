// DashboardNew.js
import React, { useEffect, useMemo, useState } from "react";
import "./DashboardNew.scss";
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

/**
 * ✅ Google Sheets -> CSV
 */
const GOOGLE_SHEETS = [
  {
    name: "SHIPSY/CBL",
    url: "https://docs.google.com/spreadsheets/d/e/2PACX-1vQihq0wknLsFAAlmAhDxUWELCJlLQo9UQoPDcGkrvt4-7qRczvjwWQmfIQjOuvuMC80qDk65YZYMCPb/pub?gid=2073453980&single=true&output=csv",
  },
  {
    name: "SCLOE",
    url: "https://docs.google.com/spreadsheets/d/e/2PACX-1vQihq0wknLsFAAlmAhDxUWELCJlLQo9UQoPDcGkrvt4-7qRczvjwWQmfIQjOuvuMC80qDk65YZYMCPb/pub?gid=2068443268&single=true&output=csv",
  },
];

const COLORS = {
  primary: "#2563eb",
  secondary: "#7c3aed",
  accent: "#06b6d4",
  warning: "#f59e0b",
  success: "#16a34a",
  danger: "#ef4444",
  gray: "#94a3b8",
};

const legendFormatter = (value) => <span className="dashnew-legend-item">{value}</span>;

// ---------------- helpers ----------------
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
  if (s.includes("ROAD")) return "ROAD";
  if (s.includes("LAND")) return "LAND";
  return s;
}
function normalizeShipmentType(v) {
  const s = normalizeText(v).toUpperCase();
  if (!s) return "";
  if (s.includes("IMPORT")) return "IMPORT";
  if (s.includes("EXPORT")) return "EXPORT";
  return s;
}

/**
 * Default (non-SCLOE) status normalization
 */
function normalizeStatus(v) {
  const s = normalizeText(v).toLowerCase();
  if (!s) return "LOSS";
  if (s.includes("pending") || s.includes("wait") || s.includes("in progress")) return "PENDING";
  if (s.includes("loss") || s.includes("lost") || s.includes("fail") || s.includes("rejected") || s.includes("cancel"))
    return "LOSS";
  if (s.includes("success") || s.includes("won") || s.includes("win") || s.includes("gained") || s.includes("confirmed"))
    return "SUCCESS";
  if (s === "p") return "PENDING";
  if (s === "s") return "SUCCESS";
  if (s === "l") return "LOSS";
  return "LOSS";
}

/**
 * ✅ SCLOE wants:
 * Pending
 * Not approved
 * Approved (means SUCCESS)
 *
 * We store:
 * PENDING
 * NOT_APPROVED
 * SUCCESS
 */
function normalizeScloeStatus(v) {
  const s = normalizeText(v).toLowerCase();
  if (!s) return "NOT_APPROVED";

  // "not approved" MUST be checked before "approved"
  if (s.includes("not") && s.includes("approved")) return "NOT_APPROVED";

  if (s.includes("pending") || s.includes("wait") || s.includes("in progress")) return "PENDING";
  if (s.includes("approved") || s.includes("success") || s.includes("won") || s.includes("confirmed")) return "SUCCESS";

  // common negatives
  if (s.includes("reject") || s.includes("loss") || s.includes("cancel") || s.includes("failed")) return "NOT_APPROVED";

  return "NOT_APPROVED";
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
 * ✅ Sheet date is MM/DD/YYYY (NO timezone shifting)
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

      // default MM/DD, but still handle dd/mm if clearly swapped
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

    return "";
  }

  // Excel serial number
  if (typeof d === "number") {
    const parsed = XLSX.SSF.parse_date_code(d);
    if (parsed && parsed.y && parsed.m && parsed.d) return ymd(parsed.y, parsed.m, parsed.d);
    return "";
  }

  // JS Date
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
    if (r.status === "LOSS" || r.status === "NOT_APPROVED") obj.loss += 1;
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
    if (!map.has(wk)) map.set(wk, { weekKey: wk, week: wk, inquiries: 0, success: 0, loss: 0, pending: 0 });
    const obj = map.get(wk);
    obj.inquiries += 1;
    if (r.status === "SUCCESS") obj.success += 1;
    if (r.status === "LOSS" || r.status === "NOT_APPROVED") obj.loss += 1;
    if (r.status === "PENDING") obj.pending += 1;
  });

  return Array.from(map.values())
    .sort((a, b) => (a.weekKey < b.weekKey ? -1 : 1))
    .map((x) => ({
      ...x,
      successRate: x.inquiries ? Number(((x.success / x.inquiries) * 100).toFixed(1)) : 0,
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
    if (r.status === "LOSS" || r.status === "NOT_APPROVED") obj.loss += 1;
    if (r.status === "PENDING") obj.pending += 1;
  });

  return Array.from(map.values())
    .sort((a, b) => (a.monthKey < b.monthKey ? -1 : 1))
    .map((x) => ({
      ...x,
      successRate: x.inquiries ? Number(((x.success / x.inquiries) * 100).toFixed(1)) : 0,
    }));
}

function uniqueSorted(arr) {
  return Array.from(new Set(arr.filter(Boolean))).sort((a, b) => (a < b ? -1 : 1));
}

function clampToDateRange(iso, fromISO, toISO) {
  if (!iso) return false;
  if (fromISO && iso < fromISO) return false;
  if (toISO && iso > toISO) return false;
  return true;
}

// Month dropdown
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
 * ✅ SCLOE filter fields you requested:
 * Mode
 * Customer
 * Shipment type - Import/ Export
 * POL
 * POD
 * Status (SCLOE: Pending / Not approved / Approved)
 * Shipment mode
 * Movement type
 * Date Range
 * Month
 */
const FIELD_CANDIDATES = {
  // "Mode" filter (AIR/SEA etc)
  mode: ["mode", "shipment mode", "mode air / sea", "mode \nair / sea", "air/sea", "transport mode"],

  // Extra fields
  shipmentType: ["shipment type", "shipment type - import/ export", "import/export", "import / export", "type"],
  shipmentMode: ["shipment mode", "shipment mode (air/sea)", "mode of shipment", "transport mode"],
  movementType: ["movement type", "movement", "movement type (fcl/lcl)", "fcl/lcl", "cargo type"],

  // Parties
  customer: ["customer", "client", "shipper", "consignee"],

  // Ports
  pol: ["pol", "p.o.l", "port of loading", "load port", "origin port"],
  pod: ["pod", "p.o.d", "port of discharge", "discharge port", "destination port", "final destination"],

  // Status
  status: ["status", "current status", "success/loss/pending", "success / loss / pending", "result", "outcome"],

  // Date / Month
  date: ["date", "inquiry date", "date (dd/mm)", "date \n (dd/mm)", "dd/mm", "dd/mm/yyyy", "mm/dd/yyyy"],
  month: ["month", "month name", "month (text)", "mnth", "month (dd/mm)"],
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

function normalizeRow(raw, sheetName = "") {
  const date = pickByCandidates(raw, FIELD_CANDIDATES.date);
  const month = pickByCandidates(raw, FIELD_CANDIDATES.month);

  const isoDate = toISODate(date);
  const monthKey = toMonthKey(month, isoDate);

  const modeRaw = pickByCandidates(raw, FIELD_CANDIDATES.mode);
  const shipmentModeRaw = pickByCandidates(raw, FIELD_CANDIDATES.shipmentMode);

  const statusRaw = pickByCandidates(raw, FIELD_CANDIDATES.status);

  return {
    mode: normalizeMode(modeRaw),
    customer: normalizeCustomer(pickByCandidates(raw, FIELD_CANDIDATES.customer)),
    shipmentType: normalizeShipmentType(pickByCandidates(raw, FIELD_CANDIDATES.shipmentType)),
    pol: normalizePlace(pickByCandidates(raw, FIELD_CANDIDATES.pol)),
    pod: normalizePlace(pickByCandidates(raw, FIELD_CANDIDATES.pod)),

    // ✅ SCLOE status mapping (Pending / Not approved / Approved)
    status: sheetName === "SCLOE" ? normalizeScloeStatus(statusRaw) : normalizeStatus(statusRaw),

    shipmentMode: normalizePlace(shipmentModeRaw),
    movementType: normalizePlace(pickByCandidates(raw, FIELD_CANDIDATES.movementType)),

    date: isoDate,
    monthKey,

    __rawKeys: Object.keys(raw || {}),
  };
}

const DashboardNew = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sheetsData, setSheetsData] = useState({});
  const [activeSheet, setActiveSheet] = useState("");

  // ✅ Filters (exact list requested)
  const [fMode, setFMode] = useState("ALL");
  const [fCustomer, setFCustomer] = useState("ALL");
  const [fShipmentType, setFShipmentType] = useState("ALL");
  const [fPOL, setFPOL] = useState("ALL");
  const [fPOD, setFPOD] = useState("ALL");
  const [fStatus, setFStatus] = useState("ALL");
  const [fShipmentMode, setFShipmentMode] = useState("ALL");
  const [fMovementType, setFMovementType] = useState("ALL");
  const [fFromDate, setFFromDate] = useState("");
  const [fToDate, setFToDate] = useState("");
  const [fMonth, setFMonth] = useState("ALL");

  const sheetNames = useMemo(() => Object.keys(sheetsData), [sheetsData]);
  const activeRows = useMemo(() => sheetsData[activeSheet] || [], [sheetsData, activeSheet]);

  // flags (don’t lock UI)
  const hasMode = useMemo(() => activeRows.some((r) => r.mode), [activeRows]);
  const hasCustomer = useMemo(() => activeRows.some((r) => r.customer), [activeRows]);
  const hasShipmentType = useMemo(() => activeRows.some((r) => r.shipmentType), [activeRows]);
  const hasPOL = useMemo(() => activeRows.some((r) => r.pol), [activeRows]);
  const hasPOD = useMemo(() => activeRows.some((r) => r.pod), [activeRows]);
  const hasStatus = useMemo(() => activeRows.some((r) => r.status), [activeRows]);
  const hasShipmentMode = useMemo(() => activeRows.some((r) => r.shipmentMode), [activeRows]);
  const hasMovementType = useMemo(() => activeRows.some((r) => r.movementType), [activeRows]);
  const hasDate = useMemo(() => activeRows.some((r) => r.date), [activeRows]);
  const hasMonthKey = useMemo(() => activeRows.some((r) => r.monthKey), [activeRows]);

  const resetFilters = () => {
    setFMode("ALL");
    setFCustomer("ALL");
    setFShipmentType("ALL");
    setFPOL("ALL");
    setFPOD("ALL");
    setFStatus("ALL");
    setFShipmentMode("ALL");
    setFMovementType("ALL");
    setFFromDate("");
    setFToDate("");
    setFMonth("ALL");
  };

  useEffect(() => {
    if (!GOOGLE_SHEETS?.length) return;

    const load = async () => {
      setLoading(true);
      try {
        const out = {};
        for (const tab of GOOGLE_SHEETS) {
          const res = await fetch(tab.url, { cache: "no-store" });
          if (!res.ok) throw new Error(`Failed to load: ${tab.name}`);
          const csvText = await res.text();

          const wb = XLSX.read(csvText, { type: "string" });
          const ws = wb.Sheets[wb.SheetNames[0]];
          const json = XLSX.utils.sheet_to_json(ws, { defval: "" });

          // ✅ pass sheet name for SCLOE status mapping
          out[tab.name] = json.map((raw) => normalizeRow(raw, tab.name));
        }

        setSheetsData(out);
        setActiveSheet(GOOGLE_SHEETS[0].name);
        setError("");
      } catch (e) {
        // eslint-disable-next-line no-console
        console.error(e);
        setError(e.message || "Google Sheet load failed.");
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  useEffect(() => {
    resetFilters();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSheet]);

  // options
  const allModes = useMemo(() => uniqueSorted(activeRows.map((r) => r.mode)), [activeRows]);
  const allCustomers = useMemo(() => uniqueSorted(activeRows.map((r) => r.customer)), [activeRows]);
  const allShipmentTypes = useMemo(() => uniqueSorted(activeRows.map((r) => r.shipmentType)), [activeRows]);
  const allPOL = useMemo(() => uniqueSorted(activeRows.map((r) => r.pol)), [activeRows]);
  const allPOD = useMemo(() => uniqueSorted(activeRows.map((r) => r.pod)), [activeRows]);
  const allShipmentModes = useMemo(() => uniqueSorted(activeRows.map((r) => r.shipmentMode)), [activeRows]);
  const allMovementTypes = useMemo(() => uniqueSorted(activeRows.map((r) => r.movementType)), [activeRows]);

  const filtered = useMemo(() => {
    return activeRows.filter((r) => {
      if (fMode !== "ALL" && r.mode !== fMode) return false;
      if (fCustomer !== "ALL" && r.customer !== fCustomer) return false;
      if (fShipmentType !== "ALL" && r.shipmentType !== fShipmentType) return false;
      if (fPOL !== "ALL" && r.pol !== fPOL) return false;
      if (fPOD !== "ALL" && r.pod !== fPOD) return false;
      if (fStatus !== "ALL" && r.status !== fStatus) return false;
      if (fShipmentMode !== "ALL" && r.shipmentMode !== fShipmentMode) return false;
      if (fMovementType !== "ALL" && r.movementType !== fMovementType) return false;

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
    fCustomer,
    fShipmentType,
    fPOL,
    fPOD,
    fStatus,
    fShipmentMode,
    fMovementType,
    fFromDate,
    fToDate,
    fMonth,
  ]);

  // charts data
  const monthYearForCurrentSheet = useMemo(() => mostCommonYear(filtered) || String(new Date().getFullYear()), [filtered]);

  const metrics = useMemo(() => {
    const total = filtered.length;
    const success = filtered.filter((r) => r.status === "SUCCESS").length;
    const pending = filtered.filter((r) => r.status === "PENDING").length;

    // ✅ treat NOT_APPROVED as loss
    const loss = filtered.filter((r) => r.status === "LOSS" || r.status === "NOT_APPROVED").length;

    const successRate = total ? Number(((success / total) * 100).toFixed(1)) : 0;

    return {
      total,
      success,
      pending,
      loss,
      successRate,
      statusCounts: groupCount(filtered, (r) => r.status),
      weeklyAll: buildWeeklyTrend(filtered),
      monthlyForYear: buildMonthlyTrendForYear(filtered, monthYearForCurrentSheet),
      daily: buildDailyTrend(filtered),
    };
  }, [filtered, monthYearForCurrentSheet]);

  const showWeeklyPanel = hasDate && metrics.weeklyAll.length > 0;
  const showMonthlyPanel = hasMonthKey && metrics.monthlyForYear.length > 0;
  const showEmpty = !loading && filtered.length === 0;

  return (
    <div className="dashnew-shell">
      <div className="dashnew-header">
        <div>
          <h2>Inquiry Dashboard</h2>
          <p>
            Source: <b>Updating Real Time from the Google Sheet</b>
          </p>
        </div>
      </div>

      {error && <div className="dashnew-error">{error}</div>}

      {/* Tabs */}
      <div className="dashnew-tabs">
        {sheetNames.map((name) => (
          <button
            key={name}
            className={`dashnew-tab ${name === activeSheet ? "active" : ""}`}
            onClick={() => setActiveSheet(name)}
            disabled={loading}
          >
            {name} <span className="dashnew-tab-count">({(sheetsData[name] || []).length})</span>
          </button>
        ))}
      </div>

      {/* ✅ Filters */}
      <div className="dashnew-filters">
        <div className="dashnew-filter">
          <label>Mode</label>
          <select value={fMode} onChange={(e) => setFMode(e.target.value)} disabled={!hasMode}>
            <option value="ALL">All</option>
            {allModes.map((x) => (
              <option key={x} value={x}>
                {x}
              </option>
            ))}
          </select>
        </div>

        <div className="dashnew-filter">
          <label>Customer</label>
          <select value={fCustomer} onChange={(e) => setFCustomer(e.target.value)} disabled={!hasCustomer}>
            <option value="ALL">All</option>
            {allCustomers.map((x) => (
              <option key={x} value={x}>
                {x}
              </option>
            ))}
          </select>
        </div>

        <div className="dashnew-filter">
          <label>Shipment Type (Import/Export)</label>
          <select value={fShipmentType} onChange={(e) => setFShipmentType(e.target.value)} disabled={!hasShipmentType}>
            <option value="ALL">All</option>
            {allShipmentTypes.map((x) => (
              <option key={x} value={x}>
                {x}
              </option>
            ))}
          </select>
        </div>

        <div className="dashnew-filter">
          <label>POL</label>
          <select value={fPOL} onChange={(e) => setFPOL(e.target.value)} disabled={!hasPOL}>
            <option value="ALL">All</option>
            {allPOL.map((x) => (
              <option key={x} value={x}>
                {x}
              </option>
            ))}
          </select>
        </div>

        <div className="dashnew-filter">
          <label>POD</label>
          <select value={fPOD} onChange={(e) => setFPOD(e.target.value)} disabled={!hasPOD}>
            <option value="ALL">All</option>
            {allPOD.map((x) => (
              <option key={x} value={x}>
                {x}
              </option>
            ))}
          </select>
        </div>

        <div className="dashnew-filter">
          <label>Status</label>
          <select value={fStatus} onChange={(e) => setFStatus(e.target.value)} disabled={!hasStatus}>
            <option value="ALL">All</option>

            {activeSheet === "SCLOE" ? (
              <>
                <option value="PENDING">Pending</option>
                <option value="NOT_APPROVED">Not approved</option>
                <option value="SUCCESS">Approved</option>
              </>
            ) : (
              <>
                <option value="SUCCESS">SUCCESS</option>
                <option value="PENDING">PENDING</option>
                <option value="LOSS">LOSS</option>
              </>
            )}
          </select>
        </div>

        <div className="dashnew-filter">
          <label>Shipment Mode</label>
          <select value={fShipmentMode} onChange={(e) => setFShipmentMode(e.target.value)} disabled={!hasShipmentMode}>
            <option value="ALL">All</option>
            {allShipmentModes.map((x) => (
              <option key={x} value={x}>
                {x}
              </option>
            ))}
          </select>
        </div>

        <div className="dashnew-filter">
          <label>Movement Type</label>
          <select value={fMovementType} onChange={(e) => setFMovementType(e.target.value)} disabled={!hasMovementType}>
            <option value="ALL">All</option>
            {allMovementTypes.map((x) => (
              <option key={x} value={x}>
                {x}
              </option>
            ))}
          </select>
        </div>

        {/* Date Range */}
        <div className="dashnew-filter dashnew-date-range">
          <label>Date Range</label>
          <div className="dashnew-date-row">
            <div className="dashnew-date-field">
              <span className="dashnew-date-caption">From</span>
              <input
                type="date"
                value={fFromDate}
                onChange={(e) => {
                  const v = e.target.value || "";
                  setFFromDate(v);
                  if (fToDate && v && fToDate < v) setFToDate("");
                }}
                disabled={!hasDate}
              />
            </div>

            <div className="dashnew-date-field">
              <span className="dashnew-date-caption">To</span>
              <input
                type="date"
                value={fToDate}
                onChange={(e) => setFToDate(e.target.value || "")}
                min={fFromDate || undefined}
                disabled={!hasDate}
              />
            </div>
          </div>

          <div className="dashnew-date-hint">
            Select the <b>same date</b> in From &amp; To to get only that day.
          </div>
        </div>

        {/* Month + Reset next to it */}
        <div className="dashnew-filter dashnew-month-with-reset">
          <label>Month</label>
          <div className="dashnew-month-row">
            <select value={fMonth} onChange={(e) => setFMonth(e.target.value)} disabled={!hasMonthKey && !hasDate}>
              {MONTH_OPTIONS.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>

            <button className="dashnew-btn dashnew-btn-reset" onClick={resetFilters} type="button">
              Reset Filters
            </button>
          </div>
        </div>
      </div>

      {showEmpty && <div className="dashnew-empty">No inquiries</div>}

      {!showEmpty && (
        <>
          {/* KPIs */}
          <div className="dashnew-kpis">
            <div className="dashnew-kpi">
              <div className="dashnew-kpi-label">Total Inquiries</div>
              <div className="dashnew-kpi-value">{loading ? "…" : metrics.total}</div>
            </div>

            <div className="dashnew-kpi">
              <div className="dashnew-kpi-label">Approved</div>
              <div className="dashnew-kpi-value">{loading ? "…" : metrics.success}</div>
            </div>

            <div className="dashnew-kpi">
              <div className="dashnew-kpi-label">Pending</div>
              <div className="dashnew-kpi-value">{loading ? "…" : metrics.pending}</div>
            </div>

            <div className="dashnew-kpi">
              <div className="dashnew-kpi-label">{activeSheet === "SCLOE" ? "Not approved" : "Loss"}</div>
              <div className="dashnew-kpi-value">{loading ? "…" : metrics.loss}</div>
            </div>

            <div className="dashnew-kpi">
              <div className="dashnew-kpi-label">Success Rate</div>
              <div className="dashnew-kpi-value">{loading ? "…" : `${metrics.successRate}%`}</div>
            </div>
          </div>

          {/* Charts */}
          <div className="dashnew-grid">
            {showWeeklyPanel && (
              <div className="dashnew-panel dashnew-wide">
                <div className="dashnew-panel-title">Weekly Stats — Total vs Approved + Rate</div>
                <div className="dashnew-panel-body">
                  <ResponsiveContainer width="100%" height={340}>
                    <ComposedChart data={metrics.weeklyAll}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="week" tick={{ fontSize: 12 }} interval={0} angle={-10} textAnchor="end" height={60} />
                      <YAxis yAxisId="left" tick={{ fontSize: 12 }} />
                      <YAxis
                        yAxisId="right"
                        orientation="right"
                        tick={{ fontSize: 12 }}
                        domain={[0, 100]}
                        tickFormatter={(v) => `${v}%`}
                      />
                      <Tooltip />
                      <Legend formatter={legendFormatter} />
                      <Bar yAxisId="left" dataKey="inquiries" name="Total Inquiries" fill={COLORS.secondary} radius={[10, 10, 8, 8]} />
                      <Bar yAxisId="left" dataKey="success" name="Approved" fill={COLORS.success} radius={[10, 10, 8, 8]} />
                      <Line yAxisId="right" type="monotone" dataKey="successRate" name="Success Rate (%)" dot={false} stroke={COLORS.primary} strokeWidth={3} />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            <div className="dashnew-panel">
              <div className="dashnew-panel-title">Status Split</div>
              <div className="dashnew-panel-body">
                <ResponsiveContainer width="100%" height={320}>
                  <PieChart>
                    <Pie data={metrics.statusCounts} dataKey="value" nameKey="name" outerRadius={110} label>
                      {metrics.statusCounts.map((entry, idx) => {
                        let fill = COLORS.gray;
                        if (entry.name === "SUCCESS") fill = COLORS.success;
                        if (entry.name === "PENDING") fill = COLORS.warning;
                        if (entry.name === "LOSS") fill = COLORS.danger;
                        if (entry.name === "NOT_APPROVED") fill = COLORS.danger;
                        return <Cell key={idx} fill={fill} />;
                      })}
                    </Pie>
                    <Tooltip />
                    <Legend
                      formatter={(value) => {
                        const label =
                          activeSheet === "SCLOE"
                            ? value === "SUCCESS"
                              ? "Approved"
                              : value === "NOT_APPROVED"
                              ? "Not approved"
                              : value === "PENDING"
                              ? "Pending"
                              : value
                            : value;

                        return <span className="dashnew-legend-item">{label}</span>;
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            {showMonthlyPanel && (
              <div className="dashnew-panel dashnew-wide">
                <div className="dashnew-panel-title">Monthly Stats ({monthYearForCurrentSheet}) — Total vs Approved + Rate</div>
                <div className="dashnew-panel-body">
                  <ResponsiveContainer width="100%" height={340}>
                    <ComposedChart data={metrics.monthlyForYear}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                      <YAxis yAxisId="left" tick={{ fontSize: 12 }} />
                      <YAxis
                        yAxisId="right"
                        orientation="right"
                        tick={{ fontSize: 12 }}
                        domain={[0, 100]}
                        tickFormatter={(v) => `${v}%`}
                      />
                      <Tooltip />
                      <Legend formatter={legendFormatter} />
                      <Bar yAxisId="left" dataKey="inquiries" name="Total Inquiries" fill={COLORS.secondary} radius={[10, 10, 8, 8]} />
                      <Bar yAxisId="left" dataKey="success" name="Approved" fill={COLORS.success} radius={[10, 10, 8, 8]} />
                      <Line yAxisId="right" type="monotone" dataKey="successRate" name="Success Rate (%)" dot={false} stroke={COLORS.primary} strokeWidth={3} />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {hasDate && (
              <div className="dashnew-panel dashnew-wide">
                <div className="dashnew-panel-title">Daily Trend</div>
                <div className="dashnew-panel-body">
                  <ResponsiveContainer width="100%" height={320}>
                    <LineChart data={metrics.daily}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                      <YAxis tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Legend formatter={legendFormatter} />
                      <Line type="monotone" dataKey="inquiries" name="Inquiries" dot={false} stroke={COLORS.primary} strokeWidth={3} />
                      <Line type="monotone" dataKey="successRate" name="Success Rate (%)" dot={false} stroke={COLORS.success} strokeWidth={3} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default DashboardNew;