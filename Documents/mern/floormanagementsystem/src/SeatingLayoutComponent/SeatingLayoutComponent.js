// SeatingLayoutComponent.jsx
import React, { useEffect, useMemo, useRef, useState } from "react";
import "./SeatingLayoutComponent.scss";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";

import {
  collection,
  addDoc,
  getDocs,
  query,
  where,
  doc,
  updateDoc,
  writeBatch,
  deleteDoc,
} from "firebase/firestore";

import { db } from "../firebase/firebase";

// -------------------- CONFIG --------------------

const TABLE_LIMITS = {
  A: 44,
  B: 44,
  C: 26,
  HEAD: Infinity,
};

const SALUTATION_OPTIONS = [
  "Col of the Regt",
  "Maj Gen",
  "Brig",
  "Col",
  "Lt Col",
  "Maj",
  "Capt",
  "Lt",
  "2LT",
  "Spouse",
  "Kids",
];

// ✅ Head seats should show 1,2,3... NOT HEAD1, HEAD2...
const seatLabelOf = (tableId, seatIndex) =>
  `${tableId === "HEAD" ? `${seatIndex}` : `${tableId}${seatIndex}`}`;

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

const isOfficerIdRequiredFor = (salutation) => {
  const v = (salutation || "").trim();
  // ✅ Spouse + Kids: no officer ID
  if (v === "Spouse" || v === "Kids") return false;
  return true;
};

const digitsOnly = (v) => (v || "").replace(/[^\d]/g, "");

// Special seat: Mr.Wise (not part of Table B seats)
const MR_WISE_LABEL = "Mr Wise";
const SPECIAL_TABLE_ID = "SPECIAL";

// Head-table side seats
const HEAD_LEFT_LABEL = "HTR";
const HEAD_RIGHT_LABEL = "HTL";
const HEAD_SPECIAL_TABLE_ID = "HEAD_SPECIAL";

// ✅ Desktop export width (forces laptop layout on mobile)
const PDF_DESKTOP_WIDTH_PX = 2000;

// ✅ Only these tables support insert/shift behaviors
const SHIFT_TABLES = new Set(["A", "B", "C"]);

// -------------------- ICONS --------------------

const IconTrash = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="currentColor"
      d="M9 3h6l1 2h5v2H3V5h5l1-2Zm1 6h2v10h-2V9Zm4 0h2v10h-2V9ZM6 9h2v10H6V9Zm2 13h8a2 2 0 0 0 2-2V9H6v11a2 2 0 0 0 2 2Z"
    />
  </svg>
);

const IconPlus = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
    <path fill="currentColor" d="M11 5h2v14h-2V5Zm-6 6h14v2H5v-2Z" />
  </svg>
);

const IconUndo = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="currentColor"
      d="M12 5a7 7 0 0 1 7 7h-2a5 5 0 0 0-5-5H8.8l1.6 1.6L9 10 5 6l4-4 1.4 1.4L8.8 5H12Zm-7 7h2a5 5 0 0 0 5 5h4.2l-1.6-1.6L15 14l4 4-4 4-1.4-1.4 1.6-1.6H12a7 7 0 0 1-7-7Z"
    />
  </svg>
);

// -------------------- MODAL --------------------

const Modal = ({ title, onClose, children }) => (
  <div className="slc-modalOverlay" onClick={onClose}>
    <div className="slc-modal" onClick={(e) => e.stopPropagation()}>
      <div className="slc-modalHeader">
        <div className="slc-modalTitle">{title}</div>

        <button className="slc-iconBtn" onClick={onClose} aria-label="Close">
          ✕
        </button>
      </div>

      <div className="slc-modalBody">{children}</div>
    </div>
  </div>
);

// -------------------- GUEST FORM --------------------

const GuestForm = ({
  initial,
  saving,
  error,
  onSubmit,
  onDelete,
  showDelete,

  // ✅ Make-room option (EDIT mode A/B/C)
  showMakeRoomOption,
  makeRoomEnabled,
  onMakeRoomChange,
}) => {
  const [salutation, setSalutation] = useState(initial?.salutation ?? "Maj Gen");
  const [name, setName] = useState(initial?.name ?? "");
  const [officerId, setOfficerId] = useState(initial?.officerId ?? "");
  const [mealPreference, setMealPreference] = useState(
    initial?.mealPreference ?? "NON_VEG"
  );

  useEffect(() => {
    setSalutation(initial?.salutation ?? "Maj Gen");
    setName(initial?.name ?? "");
    setOfficerId(initial?.officerId ?? "");
    setMealPreference(initial?.mealPreference ?? "NON_VEG");
  }, [initial]);

  const disabledFields = saving || makeRoomEnabled;
  const officerIdRequired = isOfficerIdRequiredFor(salutation);

  return (
    <form
      className="slc-form"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit({
          salutation,
          name,
          officerId,
          mealPreference,
          makeRoomEnabled,
        });
      }}
    >
      {error && <div className="slc-error">{error}</div>}

      <label className="slc-label">
        Salutation / Category
        <select
          className="slc-input"
          value={salutation}
          onChange={(e) => setSalutation(e.target.value)}
          disabled={disabledFields}
        >
          {SALUTATION_OPTIONS.map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      </label>

      <label className="slc-label">
        Name
        <input
          className="slc-input"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Guest name"
          disabled={disabledFields}
        />
      </label>

      {/* ✅ Officer ID: REQUIRED for ranks, OPTIONAL for Spouse/Kids */}
      <label className="slc-label">
        Officer ID{" "}
        {officerIdRequired ? "" : <span className="slc-optional">(optional)</span>}
        <input
          className="slc-input"
          value={officerId}
          onChange={(e) => {
            const raw = e.target.value;
            setOfficerId(officerIdRequired ? digitsOnly(raw) : raw.trimStart());
          }}
          placeholder={
            officerIdRequired ? "Officer ID (digits)" : "Not required for Spouse/Kids"
          }
          disabled={disabledFields}
          required={officerIdRequired}
          inputMode={officerIdRequired ? "numeric" : "text"}
          pattern={officerIdRequired ? "\\d*" : undefined}
        />
      </label>

      <label className="slc-label">
        Meal Preference
        <select
          className="slc-input"
          value={mealPreference}
          onChange={(e) => setMealPreference(e.target.value)}
          disabled={disabledFields}
        >
          <option value="VEG">Veg</option>
          <option value="NON_VEG">Non-Veg</option>
        </select>
      </label>

      {showMakeRoomOption && (
        <div className="slc-insertBox">
          <label className="slc-checkRow">
            <input
              type="checkbox"
              checked={makeRoomEnabled}
              onChange={(e) => onMakeRoomChange(e.target.checked)}
              disabled={saving}
            />
            Make this seat empty (push current down)
          </label>
          <div className="slc-mutedSmall">
            This will NOT create a new record. It only makes a gap so you can add
            the senior officer to this seat afterward. (Tables A/B/C only)
          </div>
        </div>
      )}

      <div className="slc-modalActions">
        {showDelete && (
          <button
            type="button"
            className="slc-btn slc-btnDanger slc-left"
            onClick={onDelete}
            disabled={saving}
            title="Delete"
          >
            <span className="slc-btnIcon">
              <IconTrash />
            </span>
            Delete
          </button>
        )}

        <button className="slc-btn" type="submit" disabled={saving}>
          {saving ? "Saving..." : makeRoomEnabled ? "Make Room" : "Save"}
        </button>
      </div>
    </form>
  );
};

// -------------------- MAIN COMPONENT --------------------

const SeatingLayoutComponent = () => {
  const [guests, setGuests] = useState([]);
  const [saving, setSaving] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [modalError, setModalError] = useState("");
  const [activeSeat, setActiveSeat] = useState(null);
  const [deleteMode, setDeleteMode] = useState("SHIFT");

  const [makeRoomHere, setMakeRoomHere] = useState(false);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [confirmUndoOpen, setConfirmUndoOpen] = useState(false);
  const [undoSnapshot, setUndoSnapshot] = useState(null);

  const pdfRef = useRef(null);

  const loadGuests = async () => {
    const snap = await getDocs(collection(db, "guests"));
    setGuests(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
  };

  useEffect(() => {
    loadGuests();
  }, []);

  const groupedGuests = useMemo(() => {
    const g = { A: [], B: [], C: [], HEAD: [], SPECIAL: [], HEAD_SPECIAL: [] };

    for (const x of guests) {
      if (g[x.tableId]) g[x.tableId].push(x);
    }

    Object.keys(g).forEach((k) =>
      g[k].sort((a, b) => Number(a.seatIndex || 0) - Number(b.seatIndex || 0))
    );

    return g;
  }, [guests]);

  const fetchGuestsOfTable = async (tableId) => {
    const qy = query(collection(db, "guests"), where("tableId", "==", tableId));
    const snap = await getDocs(qy);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  };

  const isShiftTable = (tableId) => SHIFT_TABLES.has(tableId);

  // ---------------- PDF (single page) ----------------

  const downloadPdfSinglePage = async () => {
    if (!pdfRef.current) return;

    setExportingPdf(true);
    await new Promise((r) => setTimeout(r, 200));

    try {
      const node = pdfRef.current;

      const clone = node.cloneNode(true);
      clone.setAttribute("data-pdf", "1");
      clone.classList.add("slc-exportDesktop");

      const host = document.createElement("div");
      host.className = "slc-exportHost";
      host.appendChild(clone);
      document.body.appendChild(host);

      await new Promise((r) => requestAnimationFrame(() => r()));

      const canvas = await html2canvas(clone, {
        scale: Math.max(2, window.devicePixelRatio || 2),
        useCORS: true,
        backgroundColor: "#ffffff",
        windowWidth: PDF_DESKTOP_WIDTH_PX,
        scrollX: 0,
        scrollY: 0,
      });

      document.body.removeChild(host);

      const imgData = canvas.toDataURL("image/png");

      const pdf = new jsPDF("l", "mm", "a4");
      pdf.setDisplayMode("fullpage");

      const pageW = pdf.internal.pageSize.getWidth();
      const pageH = pdf.internal.pageSize.getHeight();

      const imgAR = canvas.width / canvas.height;

      const TOP_MARGIN = 1;
      const BOTTOM_MARGIN = 1;
      const usableH = pageH - TOP_MARGIN - BOTTOM_MARGIN;

      let finalW = pageW;
      let finalH = pageW / imgAR;

      if (finalH > usableH) {
        const scale = usableH / finalH;
        finalH = usableH;
        finalW = finalW * scale;
      }

      const x = (pageW - finalW) / 2;
      const y = TOP_MARGIN + (usableH - finalH) / 2;

      pdf.addImage(imgData, "PNG", x, y, finalW, finalH, undefined, "FAST");
      pdf.save("seating-layout.pdf");
    } finally {
      setExportingPdf(false);
    }
  };

  // ---------------- Clear All / Undo (Firestore) ----------------

  const doClearAll = async () => {
    setSaving(true);
    setModalError("");

    try {
      const snapshot = guests.map(({ id, ...rest }) => ({ ...rest }));
      setUndoSnapshot(snapshot);

      const snap = await getDocs(collection(db, "guests"));
      const batch = writeBatch(db);

      snap.docs.forEach((d) => batch.delete(doc(db, "guests", d.id)));

      await batch.commit();
      await loadGuests();
      setConfirmClearOpen(false);
    } catch (e) {
      console.error(e);
      setModalError(e?.message || "Clear failed.");
    } finally {
      setSaving(false);
    }
  };

  const doUndo = async () => {
    if (!undoSnapshot || undoSnapshot.length === 0) return;

    setSaving(true);
    setModalError("");

    try {
      const snap = await getDocs(collection(db, "guests"));
      const batchDel = writeBatch(db);
      snap.docs.forEach((d) => batchDel.delete(doc(db, "guests", d.id)));
      await batchDel.commit();

      const batchAdd = writeBatch(db);
      undoSnapshot.forEach((g) => {
        const newRef = doc(collection(db, "guests"));
        batchAdd.set(newRef, { ...g, createdAt: g.createdAt ?? Date.now() });
      });
      await batchAdd.commit();

      await loadGuests();
      setUndoSnapshot(null);
      setConfirmUndoOpen(false);
    } catch (e) {
      console.error(e);
      setModalError(e?.message || "Undo failed.");
    } finally {
      setSaving(false);
    }
  };

  // ---------------- Modal helpers ----------------

  const openAddModal = (tableId, seatIndex, opts = {}) => {
    setModalError("");
    setMakeRoomHere(false);
    setActiveSeat({ mode: "ADD", tableId, seatIndex, guest: null, ...opts });
  };

  const openEditModal = (guest, opts = {}) => {
    setModalError("");
    setDeleteMode("SHIFT");
    setMakeRoomHere(false);
    setActiveSeat({
      mode: "EDIT",
      tableId: guest.tableId,
      seatIndex: guest.seatIndex,
      guest,
      ...opts,
    });
  };

  const closeModal = () => {
    if (saving) return;
    setActiveSeat(null);
    setModalError("");
    setMakeRoomHere(false);
  };

  // ---------------- A/B/C: MAKE ROOM (shift DOWN, NO ADD) ----------------

  const makeRoomAtSeatShiftDown = async ({ tableId, seatNum }) => {
    const limit = TABLE_LIMITS[tableId] ?? Infinity;
    const current = await fetchGuestsOfTable(tableId);

    // ✅ IMPORTANT: keep this check ONLY for "make room" action
    if (limit !== Infinity && current.length >= limit) {
      throw new Error(`Table ${tableId} is full.`);
    }
    if (limit !== Infinity && seatNum > limit) {
      throw new Error(`Seat number cannot exceed ${limit} for Table ${tableId}.`);
    }

    const toShift = current
      .filter((g) => Number(g.seatIndex) >= seatNum)
      .sort((a, b) => Number(b.seatIndex) - Number(a.seatIndex)); // DESC safe

    if (limit !== Infinity && toShift.length > 0) {
      const maxSeat = Math.max(...toShift.map((g) => Number(g.seatIndex)));
      if (maxSeat + 1 > limit) {
        throw new Error(`Not enough space to make room at seat ${seatNum}.`);
      }
    }

    const batch = writeBatch(db);

    for (const g of toShift) {
      const newSeat = Number(g.seatIndex) + 1;
      batch.update(doc(db, "guests", g.id), {
        seatIndex: newSeat,
        seatLabel: seatLabelOf(tableId, newSeat),
      });
    }

    await batch.commit();
  };

  // ---------------- Save (ADD/EDIT) ----------------

  const saveSeat = async ({
    salutation,
    name,
    officerId,
    mealPreference,
    makeRoomEnabled,
  }) => {
    if (!activeSeat) return;

    setSaving(true);
    setModalError("");

    try {
      const {
        mode,
        tableId,
        seatIndex,
        guest,
        isMrWise,
        isHeadLeft,
        isHeadRight,
      } = activeSeat;

      // ✅ Officer ID rules:
      // - Required for ranks (everyone except Spouse/Kids)
      // - Optional for Spouse/Kids
      const officerIdRequired = isOfficerIdRequiredFor(salutation);

      const rawOfficerId = (officerId || "").trim();
      const cleanOfficerId = officerIdRequired ? digitsOnly(rawOfficerId) : rawOfficerId;

      if (officerIdRequired && !cleanOfficerId) {
        return setModalError("Officer ID is required for this category.");
      }

      if (officerIdRequired && !/^\d+$/.test(cleanOfficerId)) {
        return setModalError("Officer ID must contain digits only.");
      }

      const officerIdNum = officerIdRequired ? Number(cleanOfficerId) : null;

      // Mr.Wise
      if (isMrWise) {
        const cleanName = (name || "").trim();
        if (!cleanName) return setModalError("Name is required.");

        const existing = groupedGuests.SPECIAL.find((x) => x.seatLabel === MR_WISE_LABEL);

        if (mode === "ADD") {
          if (existing) return setModalError("Mr Wise is already assigned.");

          await addDoc(collection(db, "guests"), {
            tableId: SPECIAL_TABLE_ID,
            seatIndex: 1,
            seatLabel: MR_WISE_LABEL,
            salutation,
            name: cleanName,
            officerId: cleanOfficerId || null,
            officerIdNum: officerIdNum,
            mealPreference,
            createdAt: Date.now(),
          });
        } else {
          await updateDoc(doc(db, "guests", guest.id), {
            salutation,
            name: cleanName,
            officerId: cleanOfficerId || null,
            officerIdNum: officerIdNum,
            mealPreference,
          });
        }

        await loadGuests();
        closeModal();
        return;
      }

      // Head side seats
      if (isHeadLeft || isHeadRight) {
        const cleanName = (name || "").trim();
        if (!cleanName) return setModalError("Name is required.");

        const label = isHeadLeft ? HEAD_LEFT_LABEL : HEAD_RIGHT_LABEL;

        const existing = groupedGuests.HEAD_SPECIAL.find((x) => x.seatLabel === label);

        if (mode === "ADD") {
          if (existing) return setModalError(`${label} is already assigned.`);

          await addDoc(collection(db, "guests"), {
            tableId: HEAD_SPECIAL_TABLE_ID,
            seatIndex: isHeadLeft ? 1 : 2,
            seatLabel: label,
            salutation,
            name: cleanName,
            officerId: cleanOfficerId || null,
            officerIdNum: officerIdNum,
            mealPreference,
            createdAt: Date.now(),
          });
        } else {
          await updateDoc(doc(db, "guests", guest.id), {
            salutation,
            name: cleanName,
            officerId: cleanOfficerId || null,
            officerIdNum: officerIdNum,
            mealPreference,
          });
        }

        await loadGuests();
        closeModal();
        return;
      }

      const seatNum = Number(seatIndex);
      if (!Number.isInteger(seatNum) || seatNum <= 0) {
        return setModalError("Seat number is invalid.");
      }

      // ✅ EDIT + Make Room (A/B/C only): shift down, DO NOT ADD, DO NOT REQUIRE NAME
      if (mode === "EDIT" && makeRoomEnabled && isShiftTable(tableId)) {
        await makeRoomAtSeatShiftDown({ tableId, seatNum: Number(guest.seatIndex) });
        await loadGuests();
        closeModal();
        return;
      }

      // From here, normal save requires name
      const cleanName = (name || "").trim();
      if (!cleanName) return setModalError("Name is required.");

      const payload = {
        salutation,
        name: cleanName,
        officerId: cleanOfficerId || null,
        officerIdNum: officerIdNum,
        mealPreference,
      };

      // ✅✅✅ ADD (FIXED) ✅✅✅
      // Do NOT use current.length >= limit (it breaks when there are gaps)
      if (mode === "ADD") {
        const limit = TABLE_LIMITS[tableId] ?? Infinity;
        const current = await fetchGuestsOfTable(tableId);

        // 1) seatNum must be within limit
        if (limit !== Infinity && seatNum > limit) {
          return setModalError(
            `Seat number cannot exceed ${limit} for Table ${tableId}.`
          );
        }

        // 2) seat must be empty (no duplicate seatIndex)
        const alreadyTaken = current.some((g) => Number(g.seatIndex) === seatNum);
        if (alreadyTaken) {
          return setModalError(`Seat ${seatLabelOf(tableId, seatNum)} is already occupied.`);
        }

        await addDoc(collection(db, "guests"), {
          tableId,
          seatIndex: seatNum,
          seatLabel: seatLabelOf(tableId, seatNum),
          ...payload,
          createdAt: Date.now(),
        });

        await loadGuests();
        closeModal();
        return;
      }

      // EDIT (normal edit)
      await updateDoc(doc(db, "guests", guest.id), payload);
      await loadGuests();
      closeModal();
    } catch (e) {
      console.error(e);
      setModalError(e?.message || "Save failed.");
    } finally {
      setSaving(false);
    }
  };

  // ---------------- Delete (SHIFT / KEEP) ----------------

  const deleteFromModal = async () => {
    if (!activeSeat?.guest) return;

    setSaving(true);
    setModalError("");

    try {
      const target = activeSeat.guest;

      // SPECIAL seats: just delete
      if (
        target.tableId === SPECIAL_TABLE_ID ||
        target.tableId === HEAD_SPECIAL_TABLE_ID
      ) {
        await deleteDoc(doc(db, "guests", target.id));
        await loadGuests();
        closeModal();
        return;
      }

      if (deleteMode === "KEEP") {
        await deleteDoc(doc(db, "guests", target.id));
        await loadGuests();
        closeModal();
        return;
      }

      // SHIFT UP (fill gap)
      const tableId = target.tableId;
      const deletedSeat = Number(target.seatIndex);

      const current = await fetchGuestsOfTable(tableId);

      const toShift = current
        .filter((g) => Number(g.seatIndex) > deletedSeat)
        .sort((a, b) => Number(a.seatIndex) - Number(b.seatIndex));

      const batch = writeBatch(db);

      batch.delete(doc(db, "guests", target.id));

      for (const g of toShift) {
        const newSeat = Number(g.seatIndex) - 1;
        batch.update(doc(db, "guests", g.id), {
          seatIndex: newSeat,
          seatLabel: seatLabelOf(tableId, newSeat),
        });
      }

      await batch.commit();
      await loadGuests();
      closeModal();
    } catch (e) {
      console.error(e);
      setModalError(e?.message || "Delete failed.");
    } finally {
      setSaving(false);
    }
  };

  // ---------------- Seat maps ----------------

  const makeSeatMap = (list) => {
    const map = new Map();
    list.forEach((g) => map.set(Number(g.seatIndex), g));
    return map;
  };

  const tableMaps = useMemo(
    () => ({
      A: makeSeatMap(groupedGuests.A),
      B: makeSeatMap(groupedGuests.B),
      C: makeSeatMap(groupedGuests.C),
      HEAD: makeSeatMap(groupedGuests.HEAD),
    }),
    [groupedGuests]
  );

  const wiseGuest =
    groupedGuests.SPECIAL.find((g) => g.seatLabel === MR_WISE_LABEL) || null;

  const headLeft =
    groupedGuests.HEAD_SPECIAL.find((g) => g.seatLabel === HEAD_LEFT_LABEL) || null;

  const headRight =
    groupedGuests.HEAD_SPECIAL.find((g) => g.seatLabel === HEAD_RIGHT_LABEL) || null;

  const headTopRow = groupedGuests.HEAD.slice().sort(
    (a, b) => Number(a.seatIndex) - Number(b.seatIndex)
  );

  const nextHeadSeat = useMemo(() => {
    const used = new Set(headTopRow.map((g) => Number(g.seatIndex)));
    let i = 1;
    while (used.has(i)) i++;
    return i;
  }, [headTopRow]);

  const canUndo = Boolean(undoSnapshot && undoSnapshot.length > 0);

  // -------------------- RENDER --------------------

  return (
    <div className="slc-page">
      <div className="slc-topbar">
        <div className="slc-title">
          <span className="slc-titleScript">Seating Plan</span>
          <span className="slc-subTitle">Tap + to add, tap a guest to edit</span>
        </div>

        <div className="slc-btnRow">
          <button
            className="slc-btn"
            onClick={downloadPdfSinglePage}
            disabled={guests.length === 0 || saving}
          >
            {exportingPdf ? "Exporting..." : "Download PDF"}
          </button>

          <button
            className="slc-btn slc-btnSecondary"
            onClick={() => setConfirmClearOpen(true)}
            disabled={guests.length === 0 || saving}
            title="Clear all seats"
          >
            Clear All
          </button>

          <button
            className="slc-btn slc-btnSecondary"
            onClick={() => setConfirmUndoOpen(true)}
            disabled={!canUndo || saving}
            title="Undo last clear"
          >
            <span className="slc-btnIcon">
              <IconUndo />
            </span>
            Undo
          </button>
        </div>
      </div>

      <div className="slc-sheet" ref={pdfRef} data-pdf={exportingPdf ? "1" : "0"}>
        <div className="slc-pdfTitle">LAYOUT OF THE DINING AREA</div>

        <div className="slc-layout">
          {/* HEAD TABLE */}
          <div className="slc-areaHead">
            <div className="slc-headWrap">
              <div className="slc-headTopRow">
                {headTopRow.map((g) => (
                  <SeatCard
                    key={g.id}
                    tableId="HEAD"
                    seatIndex={g.seatIndex}
                    guest={g}
                    exportingPdf={exportingPdf}
                    onAdd={openAddModal}
                    onEdit={openEditModal}
                  />
                ))}

                {!exportingPdf && (
                  <SeatEmpty
                    label={`${nextHeadSeat}`}
                    onClick={() => openAddModal("HEAD", nextHeadSeat)}
                  />
                )}
              </div>

              <div className="slc-headMid">
                <div className="slc-headSide">
                  {headLeft ? (
                    <SeatCard
                      tableId={HEAD_SPECIAL_TABLE_ID}
                      seatIndex={1}
                      guest={headLeft}
                      exportingPdf={exportingPdf}
                      onAdd={openAddModal}
                      onEdit={(g) => openEditModal(g, { isHeadLeft: true })}
                    />
                  ) : exportingPdf ? (
                    <SeatPdfOnly label={HEAD_LEFT_LABEL} />
                  ) : (
                    <SeatEmpty
                      label={HEAD_LEFT_LABEL}
                      onClick={() =>
                        openAddModal(HEAD_SPECIAL_TABLE_ID, 1, { isHeadLeft: true })
                      }
                    />
                  )}
                </div>

                <div className="slc-headBar">Head Table</div>

                <div className="slc-headSide">
                  {headRight ? (
                    <SeatCard
                      tableId={HEAD_SPECIAL_TABLE_ID}
                      seatIndex={2}
                      guest={headRight}
                      exportingPdf={exportingPdf}
                      onAdd={openAddModal}
                      onEdit={(g) => openEditModal(g, { isHeadRight: true })}
                    />
                  ) : exportingPdf ? (
                    <SeatPdfOnly label={HEAD_RIGHT_LABEL} />
                  ) : (
                    <SeatEmpty
                      label={HEAD_RIGHT_LABEL}
                      onClick={() =>
                        openAddModal(HEAD_SPECIAL_TABLE_ID, 2, { isHeadRight: true })
                      }
                    />
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* A */}
          <div className="slc-areaA">
            <TableBlock
              title="Table A"
              meta={`${groupedGuests.A.length} / ${TABLE_LIMITS.A}`}
              seats={TABLE_LIMITS.A}
              map={tableMaps.A}
              tableId="A"
              exportingPdf={exportingPdf}
              onAdd={openAddModal}
              onEdit={openEditModal}
            />
          </div>

          {/* B + Mr.Wise */}
          <div className="slc-areaB">
            <TableBlock
              title="Table B"
              meta={`${groupedGuests.B.length} / ${TABLE_LIMITS.B}`}
              seats={TABLE_LIMITS.B}
              map={tableMaps.B}
              tableId="B"
              exportingPdf={exportingPdf}
              onAdd={openAddModal}
              onEdit={openEditModal}
            />

            <div className="slc-wiseBlock">
              <div className="slc-wiseTitle">Mr Wise</div>

              {wiseGuest ? (
                <SeatCard
                  tableId={SPECIAL_TABLE_ID}
                  seatIndex={1}
                  guest={wiseGuest}
                  exportingPdf={exportingPdf}
                  onAdd={openAddModal}
                  onEdit={(g) => openEditModal(g, { isMrWise: true })}
                />
              ) : exportingPdf ? (
                <SeatPdfOnly label={MR_WISE_LABEL} />
              ) : (
                <SeatEmpty
                  label={MR_WISE_LABEL}
                  onClick={() => openAddModal(SPECIAL_TABLE_ID, 1, { isMrWise: true })}
                />
              )}
            </div>
          </div>

          {/* ENTRANCE */}
          <div className="slc-areaEntrance">
            <div className="slc-zone">ENTRANCE</div>
          </div>

          {/* C + Band + legend */}
          <div className="slc-areaCStack">
            <div className="slc-areaC">
              <TableBlock
                title="Table C"
                meta={`${groupedGuests.C.length} / ${TABLE_LIMITS.C}`}
                seats={TABLE_LIMITS.C}
                map={tableMaps.C}
                tableId="C"
                exportingPdf={exportingPdf}
                onAdd={openAddModal}
                onEdit={openEditModal}
              />
            </div>

            <div className="slc-areaBand">
              <div className="slc-bandRow">
                <div className="slc-zone slc-zoneTall">BAND</div>

                <div className="slc-legendPanel">
                  <LegendDot label="Col of the Regt" cls="rank-colrej" />
                  <LegendDot label="Maj Gen" cls="rank-majgen" />
                  <LegendDot label="Brig" cls="rank-brig" />
                  <LegendDot label="Col" cls="rank-col" />
                  <LegendDot label="Lt Col" cls="rank-ltcol" />
                  <LegendDot label="Maj" cls="rank-maj" />
                  <LegendDot label="Capt" cls="rank-capt" />
                  <LegendDot label="Lt / 2LT" cls="rank-lt" />
                  <LegendDot label="Spouse" cls="rank-spouse" />
                  <LegendDot label="Kids" cls="rank-kids" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* MODAL (Add/Edit Guest) */}
      {activeSeat && (
        <Modal
          title={
            activeSeat.isMrWise
              ? MR_WISE_LABEL
              : activeSeat.isHeadLeft
              ? HEAD_LEFT_LABEL
              : activeSeat.isHeadRight
              ? HEAD_RIGHT_LABEL
              : activeSeat.mode === "ADD"
              ? `Add Guest — ${seatLabelOf(activeSeat.tableId, activeSeat.seatIndex)}`
              : `Edit Guest — ${seatLabelOf(activeSeat.tableId, activeSeat.seatIndex)}`
          }
          onClose={closeModal}
        >
          {activeSeat.mode === "EDIT" && (
            <div className="slc-deleteMode">
              <div className="slc-deleteModeTitle">On delete:</div>

              {activeSeat.guest?.tableId !== SPECIAL_TABLE_ID &&
              activeSeat.guest?.tableId !== HEAD_SPECIAL_TABLE_ID ? (
                <>
                  <label className="slc-radio">
                    <input
                      type="radio"
                      checked={deleteMode === "SHIFT"}
                      onChange={() => setDeleteMode("SHIFT")}
                      disabled={saving}
                    />
                    Shift seats (fill gap)
                  </label>

                  <label className="slc-radio">
                    <input
                      type="radio"
                      checked={deleteMode === "KEEP"}
                      onChange={() => setDeleteMode("KEEP")}
                      disabled={saving}
                    />
                    Keep seats (leave hole)
                  </label>
                </>
              ) : (
                <div className="slc-mutedSmall">Delete will not shift other seats.</div>
              )}
            </div>
          )}

          <GuestForm
            initial={
              activeSeat.mode === "EDIT"
                ? {
                    salutation: activeSeat.guest.salutation,
                    name: activeSeat.guest.name,
                    officerId: activeSeat.guest.officerId,
                    mealPreference: activeSeat.guest.mealPreference,
                  }
                : null
            }
            saving={saving}
            error={modalError}
            onSubmit={saveSeat}
            showDelete={activeSeat.mode === "EDIT"}
            onDelete={deleteFromModal}
            showMakeRoomOption={
              activeSeat.mode === "EDIT" &&
              isShiftTable(activeSeat.tableId) &&
              activeSeat.guest?.tableId !== SPECIAL_TABLE_ID &&
              activeSeat.guest?.tableId !== HEAD_SPECIAL_TABLE_ID
            }
            makeRoomEnabled={makeRoomHere}
            onMakeRoomChange={setMakeRoomHere}
          />
        </Modal>
      )}

      {/* ✅ Confirm Clear */}
      {confirmClearOpen && (
        <Modal
          title="Clear All Seats?"
          onClose={() => (!saving ? setConfirmClearOpen(false) : null)}
        >
          <div className="slc-confirmText">
            This will delete all guests from all tables. You can undo once (until you
            refresh).
          </div>

          <div className="slc-modalActions" style={{ marginTop: 12 }}>
            <button
              className="slc-btn slc-btnSecondary"
              onClick={() => setConfirmClearOpen(false)}
              disabled={saving}
            >
              Cancel
            </button>
            <button className="slc-btn slc-btnDanger" onClick={doClearAll} disabled={saving}>
              {saving ? "Clearing..." : "Clear All"}
            </button>
          </div>
        </Modal>
      )}

      {/* ✅ Confirm Undo */}
      {confirmUndoOpen && (
        <Modal
          title="Undo Clear?"
          onClose={() => (!saving ? setConfirmUndoOpen(false) : null)}
        >
          <div className="slc-confirmText">
            This will restore the seats from the last “Clear All”.
          </div>

          <div className="slc-modalActions" style={{ marginTop: 12 }}>
            <button
              className="slc-btn slc-btnSecondary"
              onClick={() => setConfirmUndoOpen(false)}
              disabled={saving}
            >
              Cancel
            </button>
            <button className="slc-btn" onClick={doUndo} disabled={saving || !canUndo}>
              {saving ? "Restoring..." : "Undo"}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
};

// -------------------- TABLE BLOCK --------------------

const TableBlock = ({ title, meta, seats, map, tableId, exportingPdf, onAdd, onEdit }) => {
  return (
    <div className="slc-table">
      <div className="slc-tableHeader">
        <div className="slc-tableTitle">{title}</div>
        <div className="slc-tableMeta">{meta}</div>
      </div>

      <div className="slc-pairs">
        {Array.from({ length: Math.ceil(seats / 2) }, (_, i) => {
          const s1 = i * 2 + 1;
          const s2 = i * 2 + 2;

          return (
            <div className="slc-pairRow" key={`${tableId}-pair-${i}`}>
              <SeatSlot
                tableId={tableId}
                seatIndex={s1}
                guest={map.get(s1)}
                exportingPdf={exportingPdf}
                onAdd={onAdd}
                onEdit={onEdit}
              />
              <SeatSlot
                tableId={tableId}
                seatIndex={s2}
                guest={map.get(s2)}
                exportingPdf={exportingPdf}
                onAdd={onAdd}
                onEdit={onEdit}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
};

// -------------------- SEAT SLOT --------------------

const SeatSlot = ({ tableId, seatIndex, guest, exportingPdf, onAdd, onEdit }) => {
  const label = seatLabelOf(tableId, seatIndex);

  if (!guest) {
    return exportingPdf ? (
      <SeatPdfOnly label={label} />
    ) : (
      <SeatEmpty label={label} onClick={() => onAdd(tableId, seatIndex)} />
    );
  }

  return <SeatCard tableId={tableId} seatIndex={seatIndex} guest={guest} onEdit={onEdit} />;
};

// -------------------- SEAT COMPONENTS --------------------

const SeatEmpty = ({ label, onClick }) => (
  <button type="button" className="slc-seat slc-seatEmpty" onClick={onClick}>
    <span className="slc-seatLabel">{label}</span>
    <span className="slc-plus">
      <IconPlus />
    </span>
  </button>
);

const SeatPdfOnly = ({ label }) => (
  <div className="slc-seat slc-seatPdfOnly">
    <span className="slc-seatLabel">{label}</span>
  </div>
);

const SeatCard = ({ tableId, seatIndex, guest, onEdit }) => {
  const label =
    tableId === SPECIAL_TABLE_ID
      ? MR_WISE_LABEL
      : tableId === HEAD_SPECIAL_TABLE_ID
      ? guest.seatLabel
      : seatLabelOf(tableId, Number(seatIndex));

  const isVeg = guest.mealPreference === "VEG";
  const rankClass = SALUTATION_CLASS(guest.salutation);

  return (
    <button
      type="button"
      className={["slc-seat", rankClass, isVeg ? "slc-veg" : ""].join(" ")}
      onClick={() => onEdit(guest)}
      title={guest.name}
    >
      <span className="slc-seatLabel">{label}</span>
      <span className="slc-rank">{guest.salutation}</span>

      <span className="slc-textCol">
        <span className="slc-name">{guest.name}</span>
      </span>
    </button>
  );
};

const LegendDot = ({ label, cls }) => (
  <div className="slc-legendItem">
    <span className={["slc-dot", cls].join(" ")} />
    <span className="slc-legendText">{label}</span>
  </div>
);

export default SeatingLayoutComponent;