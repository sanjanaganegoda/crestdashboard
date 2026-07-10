// SearchComponent.jsx
import React, { useMemo, useState } from "react";
import "./SearchComponent.scss";
import { collection, getDocs, query, where } from "firebase/firestore";
import { db } from "../firebase/firebase";

const SPECIAL_TABLE_ID = "SPECIAL";
const HEAD_SPECIAL_TABLE_ID = "HEAD_SPECIAL";
const MR_WISE_LABEL = "Mr Wise";

const HEAD_LEFT_LABEL = "HTR";
const HEAD_RIGHT_LABEL = "HTL";

const digitsOnly = (v) => (v || "").replace(/[^\d]/g, "").trim();

const getSeatDisplayLabel = (guest) => {
  if (!guest) return "";
  if (guest.tableId === SPECIAL_TABLE_ID) return MR_WISE_LABEL;
  if (guest.tableId === HEAD_SPECIAL_TABLE_ID) return guest.seatLabel || "";
  if (guest.tableId === "HEAD") return `${guest.seatIndex}`;
  return `${guest.tableId}${guest.seatIndex}`;
};

const getTableDisplayName = (guest) => {
  if (!guest) return "";
  if (guest.tableId === "HEAD") return "Head Table";
  if (guest.tableId === SPECIAL_TABLE_ID) return "Special";
  if (guest.tableId === HEAD_SPECIAL_TABLE_ID) return "Head Side Seats";
  return `Table ${guest.tableId}`;
};

const getSpecialSeatHint = (guest) => {
  if (!guest) return "";
  if (guest.tableId === HEAD_SPECIAL_TABLE_ID) {
    if (guest.seatLabel === HEAD_LEFT_LABEL) return "Head side seat (HTR)";
    if (guest.seatLabel === HEAD_RIGHT_LABEL) return "Head side seat (HTL)";
    return "Head side seat";
  }
  if (guest.tableId === SPECIAL_TABLE_ID) return "Mr.Wise";
  return "";
};

const SALUTATION_CLASS = (s) => {
  const v = (s || "").trim();
  if (v === "Col of the Regt") return "rank-colrej";
  if (v === "Maj Gen") return "rank-majgen";
  if (v === "Brig") return "rank-brig";
  if (v === "Col") return "rank-col";
  if (v === "Lt Col") return "rank-ltcol";
  if (v === "Maj") return "rank-maj";
  if (v === "Capt") return "rank-capt";
  if (v === "Lt" || v === "2LT") return "rank-lt";
  if (v === "Spouse") return "rank-spouse";
  if (v === "Kids") return "rank-kids";
  return "rank-default";
};

// ✅ sort priority: Military first, then Spouse, then Kids
const categoryPriority = (salutation) => {
  const v = (salutation || "").trim();
  if (v === "Spouse") return 1;
  if (v === "Kids") return 2;
  return 0; // everyone else (military ranks)
};

const SearchComponent = () => {
  const [officerIdInput, setOfficerIdInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  const [results, setResults] = useState([]);
  const [error, setError] = useState("");
  const [notFound, setNotFound] = useState(false);

  const cleaned = useMemo(() => digitsOnly(officerIdInput), [officerIdInput]);

  const runSearchAll = async (idDigits) => {
    const out = [];

    // 1) Preferred: numeric exact match
    const n = Number(idDigits);
    if (Number.isFinite(n)) {
      const q1 = query(collection(db, "guests"), where("officerIdNum", "==", n));
      const snap1 = await getDocs(q1);
      snap1.forEach((d) => out.push({ id: d.id, ...d.data() }));
    }

    // 2) Fallback: string exact match for older records
    const q2 = query(collection(db, "guests"), where("officerId", "==", idDigits));
    const snap2 = await getDocs(q2);

    const seen = new Set(out.map((x) => x.id));
    snap2.forEach((d) => {
      if (!seen.has(d.id)) out.push({ id: d.id, ...d.data() });
    });

    // table sort (same as before)
    const tableOrder = (t) => {
      if (t === "HEAD") return 0;
      if (t === HEAD_SPECIAL_TABLE_ID) return 1;
      if (t === "A") return 2;
      if (t === "B") return 3;
      if (t === "C") return 4;
      if (t === SPECIAL_TABLE_ID) return 5;
      return 99;
    };

    // ✅ NEW ORDER:
    // 1) Military (default) first
    // 2) Spouse
    // 3) Kids
    // Then: table -> seat -> name
    out.sort((a, b) => {
      const ca = categoryPriority(a.salutation);
      const cb = categoryPriority(b.salutation);
      if (ca !== cb) return ca - cb;

      const ta = tableOrder(a.tableId);
      const tb = tableOrder(b.tableId);
      if (ta !== tb) return ta - tb;

      const sa = Number(a.seatIndex ?? 0);
      const sb = Number(b.seatIndex ?? 0);
      if (sa !== sb) return sa - sb;

      return String(a.name || "").localeCompare(String(b.name || ""));
    });

    return out;
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setSearched(true);
    setError("");
    setNotFound(false);
    setResults([]);

    const q = digitsOnly(officerIdInput);
    if (!q) {
      setError("Please enter Officer ID.");
      return;
    }

    setLoading(true);
    try {
      const found = await runSearchAll(q);
      if (found.length > 0) setResults(found);
      else setNotFound(true);
    } catch (err) {
      console.error(err);
      setError(err?.message || "Search failed.");
    } finally {
      setLoading(false);
    }
  };

  const onClear = () => {
    setOfficerIdInput("");
    setSearched(false);
    setError("");
    setNotFound(false);
    setResults([]);
  };

  return (
    <div className="sc-page">
      <div className="sc-card">
        <div className="sc-header">
          <div className="sc-title">Search by Officer ID</div>
          {/* <div className="sc-sub">
            Exact match only • Showing all members with the same ID{" "}
            {cleaned ? <span>{cleaned}</span> : null}
          </div> */}
        </div>

        {error && <div className="sc-error">{error}</div>}

        <form className="sc-form" onSubmit={onSubmit}>
          <label className="sc-label">
            Officer ID
            <input
              className="sc-input"
              value={officerIdInput}
              onChange={(e) => setOfficerIdInput(e.target.value)}
              placeholder="Enter Officer ID"
              inputMode="numeric"
              pattern="\d*"
              autoCorrect="off"
              spellCheck={false}
              disabled={loading}
              required
            />
          </label>

          <div className="sc-actions">
            <button className="sc-btn" type="submit" disabled={loading}>
              {loading ? "Searching..." : "Search"}
            </button>

            <button
              className="sc-btn sc-btnSecondary"
              type="button"
              onClick={onClear}
              disabled={loading || (!officerIdInput && !searched)}
            >
              Clear
            </button>
          </div>
        </form>

        <div className="sc-results">
          {!searched ? (
            <div className="sc-hint">
              Type an Officer ID and tap <b>Search</b>.
            </div>
          ) : results.length > 0 ? (
            <>
              <div className="sc-resultsHeader">
                <div className="sc-resultsCount">
                  Found <b>{results.length}</b> result{results.length > 1 ? "s" : ""}.
                </div>
              </div>

              <div className="sc-resultsList">
                {results.map((r) => (
                  <div className="sc-resultCard" key={r.id}>
                    <div className="sc-resultTop">
                      <div className="sc-badgeRow">
                        {/* <span className={["sc-rankBadge", SALUTATION_CLASS(r.salutation)].join(" ")}>
                          {r.salutation}
                        </span> */}

                        <span className="sc-seatBadge">{getSeatDisplayLabel(r)}</span>
                      </div>

                      <div className="sc-name" title={r.name}>
                        {r.name}
                      </div>

                      <div className="sc-foot">
                        <span className="sc-footLabel">Officer ID</span>
                        <span className="sc-footValue">{cleaned}</span>
                      </div>

                      <div className="sc-metaRow">
                        <div className="sc-metaItem">
                          <span className="sc-metaLabel">Table</span>
                          <span className="sc-metaValue">{getTableDisplayName(r)}</span>
                        </div>

                        <div className="sc-metaItem">
                          <span className="sc-metaLabel">Seat Number</span>
                          <span className="sc-metaValue">{getSeatDisplayLabel(r)}</span>
                        </div>
                      </div>

                      {getSpecialSeatHint(r) ? <div className="sc-note">{getSpecialSeatHint(r)}</div> : null}
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : notFound ? (
            <div className="sc-notFound">
              No guest found for Officer ID <b>{cleaned}</b>.
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
};

export default SearchComponent;