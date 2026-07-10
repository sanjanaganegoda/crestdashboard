// src/Inquiries/ExportAllInquiries.js
import React, { useEffect, useMemo, useState } from "react";
import "./AllInquiries.scss";
import { collection, getDocs, orderBy, query } from "firebase/firestore";
import { db } from "../firebase/firebase";
import { useNavigate, Link } from "react-router-dom";
import { FiArrowLeft } from "react-icons/fi";

const PAGE_SIZE = 15;
const FETCH_LIMIT_HINT = 2000;

function safe(v) {
  return String(v ?? "").trim();
}
function norm(v) {
  return safe(v).replace(/\s+/g, " ");
}
function uniqSorted(arr) {
  return Array.from(new Set(arr.filter(Boolean))).sort((a, b) => (a < b ? -1 : 1));
}
function getWeekKeyFromISO(iso) {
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
function monthNumFromISO(iso) {
  if (!iso || !iso.includes("-")) return "";
  return iso.split("-")[1] || "";
}
function upper(v) {
  return safe(v).toUpperCase();
}

// ✅ NEW: parse YYYY-MM-DD to time (midnight)
function isoToTime(iso) {
  const s = safe(iso);
  if (!s) return null;
  const d = new Date(`${s}T00:00:00`);
  if (Number.isNaN(d.valueOf())) return null;
  return d.getTime();
}

export default function ExportAllInquiries() {
  const navigate = useNavigate();

  const [allRows, setAllRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState("");

  // filters
  const [fMode, setFMode] = useState("ALL");
  const [fAssignedTo, setFAssignedTo] = useState("ALL");
  const [fSalesOwner, setFSalesOwner] = useState("ALL");
  const [fCountry, setFCountry] = useState("ALL");
  const [fDestination, setFDestination] = useState("ALL");
  const [fCustomer, setFCustomer] = useState("ALL");
  const [fStatus, setFStatus] = useState("ALL");
  const [fWeek, setFWeek] = useState("ALL");
  const [fMonth, setFMonth] = useState("ALL");
  const [fCrestWise, setFCrestWise] = useState("ALL");

  // ✅ NEW: date range (for r.dateReceived)
  const [fDateFrom, setFDateFrom] = useState("");
  const [fDateTo, setFDateTo] = useState("");

  // search
  const [qId, setQId] = useState("");

  // pagination
  const [page, setPage] = useState(1);

  const load = async () => {
    setLoading(true);
    setNotice("");
    try {
      const ref = collection(db, "exportInquiries");
      const qy = query(ref, orderBy("createdAt", "desc"));
      const snap = await getDocs(qy);

      const docs = snap.docs.slice(0, FETCH_LIMIT_HINT).map((d) => ({
        docId: d.id,
        ...d.data(),
      }));

      setAllRows(docs);
    } catch (e) {
      console.error(e);
      setNotice(e?.message ? `❌ ${e.message}` : "❌ Failed to load export inquiries.");
      setAllRows([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const activeRows = allRows;

  const allModes = useMemo(() => uniqSorted(activeRows.map((r) => r.mode)), [activeRows]);
  const allAssignedTo = useMemo(() => uniqSorted(activeRows.map((r) => r.assignedTo)), [activeRows]);
  const allSalesOwners = useMemo(() => uniqSorted(activeRows.map((r) => r.salesOwner)), [activeRows]);
  const allCountries = useMemo(() => uniqSorted(activeRows.map((r) => r.country)), [activeRows]);
  const allDestinations = useMemo(() => uniqSorted(activeRows.map((r) => r.destination)), [activeRows]);
  const allCustomers = useMemo(() => uniqSorted(activeRows.map((r) => r.customer)), [activeRows]);
  const allCrestWise = useMemo(() => uniqSorted(activeRows.map((r) => r.crestWise)), [activeRows]);
  const allWeeks = useMemo(() => uniqSorted(activeRows.map((r) => getWeekKeyFromISO(r.dateReceived))), [activeRows]);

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

  const resetFilters = () => {
    setFMode("ALL");
    setFAssignedTo("ALL");
    setFSalesOwner("ALL");
    setFCountry("ALL");
    setFDestination("ALL");
    setFCustomer("ALL");
    setFStatus("ALL");
    setFWeek("ALL");
    setFMonth("ALL");
    setFCrestWise("ALL");
    setFDateFrom(""); // ✅ NEW
    setFDateTo(""); // ✅ NEW
    setQId("");
    setPage(1);
  };

  const filtered = useMemo(() => {
    const q = qId.trim().toLowerCase();

    // ✅ NEW: date range bounds
    const fromT = isoToTime(fDateFrom);
    const toT = isoToTime(fDateTo);

    return activeRows.filter((r) => {
      if (q && !safe(r.inquiryId).toLowerCase().includes(q)) return false;

      if (fMode !== "ALL" && r.mode !== fMode) return false;
      if (fAssignedTo !== "ALL" && norm(r.assignedTo) !== norm(fAssignedTo)) return false;
      if (fSalesOwner !== "ALL" && norm(r.salesOwner) !== norm(fSalesOwner)) return false;

      if (fCountry !== "ALL" && norm(r.country) !== norm(fCountry)) return false;
      if (fDestination !== "ALL" && norm(r.destination) !== norm(fDestination)) return false;

      if (fCustomer !== "ALL" && norm(r.customer) !== norm(fCustomer)) return false;

      if (fStatus !== "ALL" && upper(r.currentStatus) !== fStatus) return false;

      if (fCrestWise !== "ALL" && (r.crestWise || "") !== fCrestWise) return false;

      if (fMonth !== "ALL") {
        const mm = monthNumFromISO(r.dateReceived);
        if (!mm || mm !== fMonth) return false;
      }

      if (fWeek !== "ALL") {
        const wk = getWeekKeyFromISO(r.dateReceived);
        if (!wk || wk !== fWeek) return false;
      }

      // ✅ NEW: date range filter on r.dateReceived (YYYY-MM-DD)
      if (fromT != null || toT != null) {
        const rowT = isoToTime(r.dateReceived);
        if (rowT == null) return false;
        if (fromT != null && rowT < fromT) return false;
        if (toT != null && rowT > toT) return false;
      }

      return true;
    });
  }, [
    activeRows,
    qId,
    fMode,
    fAssignedTo,
    fSalesOwner,
    fCountry,
    fDestination,
    fCustomer,
    fStatus,
    fWeek,
    fMonth,
    fCrestWise,
    fDateFrom,
    fDateTo,
  ]);

  useEffect(() => {
    setPage(1);
  }, [qId, fMode, fAssignedTo, fSalesOwner, fCountry, fDestination, fCustomer, fStatus, fWeek, fMonth, fCrestWise, fDateFrom, fDateTo]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageSafe = Math.min(Math.max(1, page), totalPages);

  const pageRows = useMemo(() => {
    const start = (pageSafe - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, pageSafe]);

  return (
    <div className="home-shell allInqShell">
      <div className="allInq__topbar">
        <button type="button" className="allInq__backBtn" onClick={() => navigate(-1)}>
          <FiArrowLeft />
          <span>Back</span>
        </button>

        <div>
          <h2 className="allInq__title">Export Inquiries</h2>
        </div>

        <button className="allInq__backBtn" type="button" onClick={resetFilters}>
          Reset Filters
        </button>
      </div>

      {notice ? <div className="allInq__notice bad">{notice}</div> : null}

      <div className="allInq__searchRow">
        <input
          className="allInq__searchInput"
          value={qId}
          onChange={(e) => setQId(e.target.value)}
          placeholder="Search by Inquiry ID (contains) e.g. EX2026"
          disabled={loading}
        />
      </div>

      <div className="allInq__filters">
        <div className="allInq__filter">
          <label>Mode</label>
          <select className="allInq__control" value={fMode} onChange={(e) => setFMode(e.target.value)} disabled={loading}>
            <option value="ALL">All</option>
            {allModes.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>

        <div className="allInq__filter">
          <label>Assigned To</label>
          <select className="allInq__control" value={fAssignedTo} onChange={(e) => setFAssignedTo(e.target.value)} disabled={loading}>
            <option value="ALL">All</option>
            {allAssignedTo.map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>
        </div>

        <div className="allInq__filter">
          <label>Sales Owner</label>
          <select className="allInq__control" value={fSalesOwner} onChange={(e) => setFSalesOwner(e.target.value)} disabled={loading}>
            <option value="ALL">All</option>
            {allSalesOwners.map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>
        </div>

        <div className="allInq__filter">
          <label>Country</label>
          <select className="allInq__control" value={fCountry} onChange={(e) => setFCountry(e.target.value)} disabled={loading}>
            <option value="ALL">All</option>
            {allCountries.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div className="allInq__filter">
          <label>Destination</label>
          <select className="allInq__control" value={fDestination} onChange={(e) => setFDestination(e.target.value)} disabled={loading}>
            <option value="ALL">All</option>
            {allDestinations.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>

        <div className="allInq__filter">
          <label>Customer</label>
          <select className="allInq__control" value={fCustomer} onChange={(e) => setFCustomer(e.target.value)} disabled={loading}>
            <option value="ALL">All</option>
            {allCustomers.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div className="allInq__filter">
          <label>Status</label>
          <select className="allInq__control" value={fStatus} onChange={(e) => setFStatus(e.target.value)} disabled={loading}>
            <option value="ALL">All</option>
            <option value="NEW">NEW</option>
            <option value="QUOTED">QUOTED</option>
            <option value="SUCCESS">SUCCESS</option>
            <option value="LOSS">LOSS</option>
          </select>
        </div>

        <div className="allInq__filter">
          <label>Week</label>
          <select className="allInq__control" value={fWeek} onChange={(e) => setFWeek(e.target.value)} disabled={loading}>
            <option value="ALL">All</option>
            {allWeeks.map((wk) => (
              <option key={wk} value={wk}>
                {wk}
              </option>
            ))}
          </select>
        </div>

        <div className="allInq__filter">
          <label>Month</label>
          <select className="allInq__control" value={fMonth} onChange={(e) => setFMonth(e.target.value)} disabled={loading}>
            {MONTH_OPTIONS.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
        </div>

        <div className="allInq__filter">
          <label>Crest / Wise</label>
          <select className="allInq__control" value={fCrestWise} onChange={(e) => setFCrestWise(e.target.value)} disabled={loading}>
            <option value="ALL">All</option>
            {allCrestWise.map((cw) => (
              <option key={cw} value={cw}>
                {cw}
              </option>
            ))}
          </select>
        </div>

        {/* ✅ NEW: Date Range */}
        <div className="allInq__filter allInq__filter--date">
          <label>Date Range</label>
          <div className="allInq__dateRow">
            <input
              className="allInq__control allInq__dateInput"
              type="date"
              value={fDateFrom}
              onChange={(e) => setFDateFrom(e.target.value)}
              disabled={loading}
              max={fDateTo || undefined}
            />
            <span className="allInq__dateSep">to</span>
            <input
              className="allInq__control allInq__dateInput"
              type="date"
              value={fDateTo}
              onChange={(e) => setFDateTo(e.target.value)}
              disabled={loading}
              min={fDateFrom || undefined}
            />
          </div>
        </div>
      </div>

      <div className="allInq__tableWrap">
        <table className="allInq__table">
          <thead>
            <tr>
              <th>Inquiry ID</th>
              <th>Created By</th>
              <th>CREST/WISE</th>
              <th>Assigned To</th>
              <th>Sales Owner</th>
              <th>Date</th>
              <th>Country</th>
              <th>Destination</th>
              <th>Status</th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan={9}>Loading...</td>
              </tr>
            ) : pageRows.length === 0 ? (
              <tr>
                <td colSpan={9}>No records found.</td>
              </tr>
            ) : (
              pageRows.map((r) => (
                <tr key={r.docId}>
                  <td>
                    <Link className="allInq__link" to={`/inquiry/export/${r.docId}`}>
                      {r.inquiryId || "—"}
                    </Link>
                  </td>
                  <td>{r.createdBy || "—"}</td>
                  <td>{r.crestWise || "—"}</td>
                  <td>{r.assignedTo || "—"}</td>
                  <td>{r.salesOwner || "—"}</td>
                  <td>{r.dateReceived || "—"}</td>
                  <td>{r.country || "—"}</td>
                  <td>{r.destination || "—"}</td>
                  <td>{upper(r.currentStatus) || "—"}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="allInq__pagination">
        <button
          type="button"
          className="allInq__backBtn"
          onClick={() => setPage((p) => Math.max(1, p - 1))}
          disabled={loading || pageSafe === 1}
        >
          Previous
        </button>

        <div style={{ fontWeight: 900, color: "rgba(0,0,0,.6)" }}>
          Page {pageSafe} / {totalPages} • {filtered.length} results
        </div>

        <button
          type="button"
          className="allInq__backBtn"
          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          disabled={loading || pageSafe === totalPages}
        >
          Next
        </button>
      </div>
    </div>
  );
}
