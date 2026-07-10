// src/InquiryDetails/InquiryDetails.js
import React, { useEffect, useMemo, useState } from "react";
import "./InquiryDetails.scss";
import { doc, getDoc, updateDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../firebase/firebase";
import { useNavigate, useParams } from "react-router-dom";
import { FiArrowLeft, FiEdit2, FiX, FiSave, FiDollarSign } from "react-icons/fi";

function safe(v) {
  return String(v ?? "").trim();
}
function upper(v) {
  return safe(v).toUpperCase();
}

export default function InquiryDetails({ type = "import" }) {
  const navigate = useNavigate();
  const { docId } = useParams();

  const collectionName = useMemo(
    () => (type === "export" ? "exportInquiries" : "importInquiries"),
    [type]
  );

  const statusKey = useMemo(
    () => (type === "export" ? "currentStatus" : "status"),
    [type]
  );

  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");
  const [data, setData] = useState(null);

  // edit mode (basic details)
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({});

  // quote panel
  const [quoteOpen, setQuoteOpen] = useState(false);
  const [quoteValue, setQuoteValue] = useState("");
  const [quoteAgent, setQuoteAgent] = useState("");

  useEffect(() => {
    const load = async () => {
      if (!docId) {
        setNotice("❌ Missing inquiry id in the URL.");
        setLoading(false);
        return;
      }

      setLoading(true);
      setNotice("");
      try {
        const ref = doc(db, collectionName, docId);
        const snap = await getDoc(ref);

        if (!snap.exists()) {
          setNotice("❌ Inquiry not found.");
          setData(null);
          return;
        }

        const d = { docId: snap.id, ...snap.data() };
        setData(d);
        setDraft(d);

        // prefill quote fields if already exist
        setQuoteValue(safe(d.quoteValue));
        setQuoteAgent(safe(d.quoteAgent));
      } catch (e) {
        console.error(e);
        setNotice("❌ Failed to load inquiry details.");
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [docId, collectionName]);

  const onDraftChange = (key, value) => {
    setDraft((p) => ({ ...p, [key]: value }));
  };

  const saveEdits = async () => {
    if (!data?.docId) return;

    setNotice("");
    try {
      const ref = doc(db, collectionName, data.docId);

      // ✅ keep only editable fields (avoid overwriting createdAt, createdByUid, etc.)
      // add more keys if you want
      const editable = {
        customer: safe(draft.customer),
        country: safe(draft.country),
        destination: safe(draft.destination),
        inquiryDetails: safe(draft.inquiryDetails),
        remarksUpdates: safe(draft.remarksUpdates),
        remarks: safe(draft.remarks),
        updatedAt: serverTimestamp(),
      };

      // some fields exist only for import/export; updateDoc ignores undefined
      if (type === "import") {
        editable.sales = safe(draft.sales);
        editable.mode = safe(draft.mode);
        editable.shippingTerm = safe(draft.shippingTerm);
        editable.volume = safe(draft.volume);
        editable.rateQuoted = safe(draft.rateQuoted);
        editable.agents = safe(draft.agents);
      } else {
        editable.assignedTo = safe(draft.assignedTo);
        editable.salesOwner = safe(draft.salesOwner);
        editable.currentStatus = safe(draft.currentStatus);
      }

      await updateDoc(ref, editable);

      setData((p) => ({ ...p, ...editable }));
      setEditing(false);
      setNotice("✅ Details updated successfully.");
    } catch (e) {
      console.error(e);
      setNotice("❌ Failed to save changes.");
    }
  };

  const saveQuote = async () => {
    if (!data?.docId) return;

    const qv = safe(quoteValue);
    const qa = safe(quoteAgent);

    if (!qv || !qa) {
      setNotice("❌ Quote Value and Agent are required.");
      return;
    }

    setNotice("");
    try {
      const ref = doc(db, collectionName, data.docId);

      const patch = {
        quoteValue: qv,
        quoteAgent: qa,
        quotedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        [statusKey]: "QUOTED", // ✅ auto status change
      };

      await updateDoc(ref, patch);

      setData((p) => ({ ...p, ...patch }));
      setDraft((p) => ({ ...p, ...patch }));

      setQuoteOpen(false);
      setNotice("✅ Quote saved. Status updated to QUOTED.");
    } catch (e) {
      console.error(e);
      setNotice("❌ Failed to save quote.");
    }
  };

  const statusLabel = useMemo(() => {
    if (!data) return "—";
    return upper(data[statusKey]) || "—";
  }, [data, statusKey]);

  if (loading) {
    return (
      <div className="home-shell inqDetailsShell">
        <div className="inqDetails__topbar">
          <button type="button" className="inqDetails__backBtn" onClick={() => navigate(-1)}>
            <FiArrowLeft />
            <span>Back</span>
          </button>
          <div>
            <h2 className="inqDetails__title">Inquiry Details</h2>
            <p className="inqDetails__sub">Loading...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="home-shell inqDetailsShell">
      <div className="inqDetails__topbar">
        <button type="button" className="inqDetails__backBtn" onClick={() => navigate(-1)}>
          <FiArrowLeft />
          <span>Back</span>
        </button>

        <div>
          <h2 className="inqDetails__title">{type === "export" ? "Export Inquiry" : "Import Inquiry"}</h2>
          <p className="inqDetails__sub">
            <b>{data?.inquiryId || "—"}</b> • Status: <b>{statusLabel}</b>
          </p>
        </div>

        <div className="inqDetails__actions">
          {!editing ? (
            <button type="button" className="inqDetails__btn ghost" onClick={() => setEditing(true)}>
              <FiEdit2 />
              <span>Edit</span>
            </button>
          ) : (
            <button type="button" className="inqDetails__btn ghost" onClick={() => { setEditing(false); setDraft(data); }}>
              <FiX />
              <span>Cancel</span>
            </button>
          )}

          <button type="button" className="inqDetails__btn solid" onClick={() => setQuoteOpen(true)}>
            <FiDollarSign />
            <span>Add Quote</span>
          </button>
        </div>
      </div>

      {notice ? (
        <div className={`inqDetails__notice ${notice.includes("✅") ? "ok" : "bad"}`}>{notice}</div>
      ) : null}

      {!data ? (
        <div className="inqDetails__card">
          <div className="inqDetails__empty">No inquiry data.</div>
        </div>
      ) : (
        <>
          {/* Details Card */}
          <div className="inqDetails__card">
            <div className="inqDetails__grid">
              <InfoRow label="Inquiry ID" value={data.inquiryId} />
              <InfoRow label="Created By" value={data.createdBy} />
              <InfoRow label="Crest / Wise" value={data.crestWise} />

              {type === "import" ? (
                <>
                  <InfoRow label="Mode" value={editing ? (
                    <input className="inqDetails__control" value={safe(draft.mode)} onChange={(e) => onDraftChange("mode", e.target.value)} />
                  ) : data.mode} />

                  <InfoRow label="Date" value={data.date} />
                  <InfoRow label="Sales" value={editing ? (
                    <input className="inqDetails__control" value={safe(draft.sales)} onChange={(e) => onDraftChange("sales", e.target.value)} />
                  ) : data.sales} />

                  <InfoRow label="Customer" value={editing ? (
                    <input className="inqDetails__control" value={safe(draft.customer)} onChange={(e) => onDraftChange("customer", e.target.value)} />
                  ) : data.customer} />

                  <InfoRow label="Country" value={editing ? (
                    <input className="inqDetails__control" value={safe(draft.country)} onChange={(e) => onDraftChange("country", e.target.value)} />
                  ) : data.country} />

                  <InfoRow label="Shipping Term" value={editing ? (
                    <input className="inqDetails__control" value={safe(draft.shippingTerm)} onChange={(e) => onDraftChange("shippingTerm", e.target.value)} />
                  ) : data.shippingTerm} />

                  <InfoRow label="Volume" value={editing ? (
                    <input className="inqDetails__control" value={safe(draft.volume)} onChange={(e) => onDraftChange("volume", e.target.value)} />
                  ) : data.volume} />

                  <InfoRow label="Rate Quoted / Offered" value={editing ? (
                    <input className="inqDetails__control" value={safe(draft.rateQuoted)} onChange={(e) => onDraftChange("rateQuoted", e.target.value)} />
                  ) : data.rateQuoted} />

                  <InfoRow label="Agents" value={editing ? (
                    <input className="inqDetails__control" value={safe(draft.agents)} onChange={(e) => onDraftChange("agents", e.target.value)} />
                  ) : data.agents} />

                  <InfoRow label="Remarks" value={editing ? (
                    <textarea className="inqDetails__control inqDetails__textarea" rows={4} value={safe(draft.remarks)} onChange={(e) => onDraftChange("remarks", e.target.value)} />
                  ) : data.remarks} />
                </>
              ) : (
                <>
                  <InfoRow label="Destination" value={editing ? (
                    <input className="inqDetails__control" value={safe(draft.destination)} onChange={(e) => onDraftChange("destination", e.target.value)} />
                  ) : data.destination} />

                  <InfoRow label="Country" value={editing ? (
                    <input className="inqDetails__control" value={safe(draft.country)} onChange={(e) => onDraftChange("country", e.target.value)} />
                  ) : data.country} />

                  <InfoRow label="Date Received" value={data.dateReceived} />

                  <InfoRow label="Customer" value={editing ? (
                    <input className="inqDetails__control" value={safe(draft.customer)} onChange={(e) => onDraftChange("customer", e.target.value)} />
                  ) : data.customer} />

                  <InfoRow label="Assigned To" value={editing ? (
                    <input className="inqDetails__control" value={safe(draft.assignedTo)} onChange={(e) => onDraftChange("assignedTo", e.target.value)} />
                  ) : data.assignedTo} />

                  <InfoRow label="Sales Owner" value={editing ? (
                    <input className="inqDetails__control" value={safe(draft.salesOwner)} onChange={(e) => onDraftChange("salesOwner", e.target.value)} />
                  ) : data.salesOwner} />

                  <InfoRow label="Inquiry Details" value={editing ? (
                    <textarea className="inqDetails__control inqDetails__textarea" rows={4} value={safe(draft.inquiryDetails)} onChange={(e) => onDraftChange("inquiryDetails", e.target.value)} />
                  ) : data.inquiryDetails} />

                  <InfoRow label="Remarks / Updates" value={editing ? (
                    <textarea className="inqDetails__control inqDetails__textarea" rows={4} value={safe(draft.remarksUpdates)} onChange={(e) => onDraftChange("remarksUpdates", e.target.value)} />
                  ) : data.remarksUpdates} />
                </>
              )}

              <InfoRow label="Quote Value" value={data.quoteValue || "—"} />
              <InfoRow label="Quote Agent" value={data.quoteAgent || "—"} />
              <InfoRow label="Status" value={statusLabel} />
            </div>

            {editing ? (
              <div className="inqDetails__saveRow">
                <button type="button" className="inqDetails__btn solid" onClick={saveEdits}>
                  <FiSave />
                  <span>Save Changes</span>
                </button>
              </div>
            ) : null}
          </div>

          {/* Quote Panel */}
          {quoteOpen ? (
            <div className="inqDetails__modalOverlay" role="dialog" aria-modal="true">
              <div className="inqDetails__modal">
                <div className="inqDetails__modalHead">
                  <div>
                    <div className="inqDetails__modalTitle">Add Quote</div>
                    <div className="inqDetails__modalSub">
                      This will save quote info and set status to <b>QUOTED</b>.
                    </div>
                  </div>
                  <button className="inqDetails__iconBtn" onClick={() => setQuoteOpen(false)} type="button">
                    <FiX />
                  </button>
                </div>

                <div className="inqDetails__modalBody">
                  <div className="inqDetails__field">
                    <label>Quote Value</label>
                    <input
                      className="inqDetails__control"
                      value={quoteValue}
                      onChange={(e) => setQuoteValue(e.target.value)}
                      placeholder="e.g. 1250 USD"
                    />
                  </div>

                  <div className="inqDetails__field">
                    <label>Agent</label>
                    <input
                      className="inqDetails__control"
                      value={quoteAgent}
                      onChange={(e) => setQuoteAgent(e.target.value)}
                      placeholder="e.g. DHL / ABC Agent"
                    />
                  </div>
                </div>

                <div className="inqDetails__modalFoot">
                  <button className="inqDetails__btn ghost" type="button" onClick={() => setQuoteOpen(false)}>
                    Cancel
                  </button>
                  <button className="inqDetails__btn solid" type="button" onClick={saveQuote}>
                    <FiSave />
                    <span>Save Quote</span>
                  </button>
                </div>
              </div>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}

function InfoRow({ label, value }) {
  return (
    <div className="inqDetails__row">
      <div className="inqDetails__label">{label}</div>
      <div className="inqDetails__value">{value || "—"}</div>
    </div>
  );
}
