// AddInquiry.js
import React, { useEffect, useMemo, useState } from "react";
import "./AddInquiry.scss";
import {
  addDoc,
  collection,
  serverTimestamp,
  doc,
  runTransaction,
} from "firebase/firestore";
import { db } from "../firebase/firebase";
import { FiSave, FiRefreshCcw, FiArrowLeft, FiFileText, FiCheckCircle } from "react-icons/fi";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../Context/AuthContext";

/** -------------------- Field Schemas -------------------- **/
const importFields = [
  { key: "inquiryId", label: "Inquiry ID", type: "readonly" },
  { key: "createdBy", label: "Created By", type: "readonly" },

  { key: "crestWise", label: "CREST / WISE", type: "select", options: ["CREST", "WISE"], required: true },
  { key: "mode", label: "MODE (AIR / SEA)", type: "select", options: ["AIR", "SEA"], required: true },

  { key: "date", label: "DATE", type: "date", required: true },
  { key: "month", label: "MONTH", type: "text", placeholder: "e.g. JANUARY" },
  { key: "time", label: "TIME", type: "text", placeholder: "e.g. 7.00pm" },

  { key: "customer", label: "CUSTOMER", type: "text" },
  { key: "sales", label: "SALES", type: "text" },
  { key: "references", label: "References", type: "text" },

  { key: "remarks", label: "Inquiry Details / Remarks", type: "textarea" },

  { key: "country", label: "COUNTRY", type: "text" },
  { key: "shippingTerm", label: "SHIPPING TERM", type: "text" },
  { key: "volume", label: "VOLUME", type: "text" },
  { key: "rateQuoted", label: "RATE QUOTED / OFFERED", type: "text" },

  { key: "agents", label: "Agents", type: "text" },

  {
    key: "status",
    label: "Status",
    type: "select",
    options: ["NEW", "QUOTED", "SUCCESS", "LOSS"],
    defaultValue: "NEW",
    required: true,
  },
];

const exportFields = [
  { key: "inquiryId", label: "Inquiry ID", type: "readonly" },
  { key: "createdBy", label: "Created By", type: "readonly" },

  { key: "crestWise", label: "CREST / WISE", type: "select", options: ["CREST", "WISE"], required: true },
  { key: "destination", label: "Destination", type: "text", required: true },
  { key: "country", label: "Country", type: "text", required: true },

  { key: "dateReceived", label: "Date Received", type: "date", required: true },
  { key: "customer", label: "Customer", type: "text", required: true },

  { key: "inquiryDetails", label: "Inquiry Details", type: "textarea" },
  { key: "assignedTo", label: "Assigned To", type: "text" },

  // ✅ FIX: now dropdown like imports
  {
    key: "currentStatus",
    label: "Current Status",
    type: "select",
    options: ["NEW", "QUOTED", "SUCCESS", "LOSS"],
    defaultValue: "NEW",
    required: true,
  },

  { key: "remarksUpdates", label: "Remarks / Updates", type: "textarea" },
  { key: "salesOwner", label: "Sales Owner", type: "text" },
  { key: "yourFeedback", label: "Your Feedback", type: "text", placeholder: "e.g. Pending" },
  { key: "remarksExtra", label: "Extra Notes", type: "textarea" },
];

/** -------------------- Helpers -------------------- **/
function firstNameFromEmail(email) {
  const safe = String(email || "").trim();
  if (!safe.includes("@")) return "";
  const local = safe.split("@")[0] || "";
  const cleaned = local.replace(/[._-]+/g, " ").trim();
  const first = cleaned.split(" ")[0] || "";
  return first ? first.charAt(0).toUpperCase() + first.slice(1).toLowerCase() : "";
}

function yyyymmddToday() {
  const d = new Date();
  const yyyy = String(d.getFullYear());
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}${mm}${dd}`;
}

/** ✅ Selects must have a value by default */
function buildInitialState(fields) {
  const obj = {};
  fields.forEach((f) => {
    if (f.type === "select") {
      if (f.defaultValue !== undefined) obj[f.key] = f.defaultValue;
      else obj[f.key] = f.options && f.options.length ? f.options[0] : "";
      return;
    }
    obj[f.key] = f.defaultValue !== undefined ? f.defaultValue : "";
  });
  return obj;
}

function validate(fields, form) {
  const errors = {};
  fields.forEach((f) => {
    if (!f.required) return;
    const v = String(form[f.key] ?? "").trim();
    if (!v) errors[f.key] = `${f.label} is required`;
  });
  return errors;
}

/**
 * ✅ Atomic counter-based ID generator
 * Uses: /counters/{prefix_yyyymmdd} { seq: number }
 * Produces: IM20260216-001 or EX20260216-001
 */
async function generateTodayInquiryIdAtomic(type) {
  const dayKey = yyyymmddToday();
  const prefix = type === "export" ? "EX" : "IM";
  const counterId = `${prefix}_${dayKey}`;

  const counterRef = doc(db, "counters", counterId);

  const nextSeq = await runTransaction(db, async (tx) => {
    const snap = await tx.get(counterRef);
    const current = snap.exists() ? Number(snap.data().seq || 0) : 0;
    const next = current + 1;
    tx.set(counterRef, { seq: next, updatedAt: serverTimestamp() }, { merge: true });
    return next;
  });

  const seq = String(nextSeq).padStart(3, "0");
  return { inquiryId: `${prefix}${dayKey}-${seq}`, dayKey };
}

/** -------------------- Component -------------------- **/
const AddInquiry = ({ defaultType = "import" }) => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [type, setType] = useState(defaultType);
  const activeFields = useMemo(() => (type === "import" ? importFields : exportFields), [type]);

  const collectionName = useMemo(
    () => (type === "import" ? "importInquiries" : "exportInquiries"),
    [type]
  );

  const createdBy = useMemo(() => {
    const email = user?.email || "";
    return firstNameFromEmail(email) || "User";
  }, [user]);

  const createdByUid = useMemo(() => user?.uid || "", [user]);

  const [form, setForm] = useState(() =>
    buildInitialState(defaultType === "export" ? exportFields : importFields)
  );

  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  // ✅ more explicit status ui
  const [notice, setNotice] = useState({ type: "", text: "" }); // type: "ok" | "bad" | ""

  useEffect(() => {
    let mounted = true;

    const init = async () => {
      const fields = type === "import" ? importFields : exportFields;
      const base = buildInitialState(fields);

      base.createdBy = createdBy;
      base.createdByUid = createdByUid;

      try {
        const { inquiryId } = await generateTodayInquiryIdAtomic(type);
        base.inquiryId = inquiryId;
      } catch (e) {
        console.error(e);
        base.inquiryId = "";
      }

      if (mounted) {
        setForm(base);
        setErrors({});
        setNotice({ type: "", text: "" });
      }
    };

    init();
    return () => {
      mounted = false;
    };
  }, [type, createdBy, createdByUid]);

  const onChange = (key, value) => {
    setForm((p) => ({ ...p, [key]: value }));
    setErrors((p) => ({ ...p, [key]: "" }));
  };

  const onReset = async () => {
    setErrors({});
    setNotice({ type: "", text: "" });

    const fields = type === "import" ? importFields : exportFields;
    const base = buildInitialState(fields);
    base.createdBy = createdBy;
    base.createdByUid = createdByUid;

    try {
      const { inquiryId } = await generateTodayInquiryIdAtomic(type);
      base.inquiryId = inquiryId;
    } catch (e) {
      console.error(e);
      base.inquiryId = "";
    }

    setForm(base);
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setNotice({ type: "", text: "" });

    if (!user) {
      setNotice({ type: "bad", text: "❌ You must be logged in." });
      return;
    }

    const v = validate(activeFields, form);
    setErrors(v);
    if (Object.keys(v).length) {
      setNotice({ type: "bad", text: "Please fix the highlighted fields." });
      return;
    }

    if (!form.inquiryId) {
      setNotice({ type: "bad", text: "❌ Could not generate Inquiry ID. Click Reset." });
      return;
    }

    try {
      setSaving(true);

      const payload = { ...form };
      const dayKey = yyyymmddToday();

      await addDoc(collection(db, collectionName), {
        ...payload,
        type,
        dayKey,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      // ✅ Strong success confirmation
      setNotice({
        type: "ok",
        text: `✅ Saved successfully! Inquiry ID: ${form.inquiryId}`,
      });

      // reset the form with a new ID
      await onReset();
    } catch (err) {
      console.error(err);
      setNotice({
        type: "bad",
        text: err?.message ? `❌ ${err.message}` : "❌ Failed to save. Check console.",
      });
    } finally {
      setSaving(false);
    }
  };

  const title = type === "import" ? "Add Import Inquiry" : "Add Export Inquiry";

  return (
    <div className="addInqShell">
      <div className="addInq__topbar">
        <button type="button" className="addInq__backBtn" onClick={() => navigate(-1)}>
          <FiArrowLeft />
          <span>Back</span>
        </button>

        <div className="addInq__typeSwitch">
          <button
            type="button"
            className={`addInq__typeBtn ${type === "import" ? "isActive" : ""}`}
            onClick={() => setType("import")}
            disabled={saving}
          >
            Import
          </button>
          <button
            type="button"
            className={`addInq__typeBtn ${type === "export" ? "isActive" : ""}`}
            onClick={() => setType("export")}
            disabled={saving}
          >
            Export
          </button>
        </div>
      </div>

      <div className="addInq__hero">
        <div className="addInq__heroLeft">
          <div className="addInq__badge">
            <FiFileText />
            <span>{type.toUpperCase()} FORM</span>
          </div>
          <h1 className="addInq__title">{title}</h1>
          <p className="addInq__subtitle">Saves to Firestore ({collectionName}).</p>
        </div>
      </div>

      {/* ✅ Nice status message */}
      {notice.text && (
        <div className={`addInq__notice ${notice.type === "ok" ? "ok" : "bad"}`}>
          {notice.type === "ok" ? (
            <span className="addInq__noticeIcon"><FiCheckCircle /></span>
          ) : null}
          <span>{notice.text}</span>
        </div>
      )}

      <form className="addInq__form" onSubmit={onSubmit}>
        <div className="addInq__grid">
          {activeFields.map((f) => {
            const err = errors[f.key];
            const val = form[f.key] ?? "";
            const id = `addInq-${type}-${f.key}`;

            // ✅ Read-only fields shown as text, not inputs
            if (f.type === "readonly") {
              return (
                <div className="addInq__field" key={f.key}>
                  <div className="addInq__label">{f.label}</div>
                  <div className="addInq__readonlyValue" title={val}>
                    {val || "—"}
                  </div>
                </div>
              );
            }

            const commonProps = {
              id,
              name: f.key,
              value: val,
              onChange: (e) => onChange(f.key, e.target.value),
              disabled: saving,
            };

            return (
              <div className={`addInq__field ${f.type === "textarea" ? "isTextarea" : ""}`} key={f.key}>
                <label className="addInq__label" htmlFor={id}>
                  {f.label}
                  {f.required ? <span className="addInq__req">*</span> : null}
                </label>

                {f.type === "select" ? (
                  <select className={`addInq__control ${err ? "hasError" : ""}`} {...commonProps}>
                    {(f.options || []).map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                ) : f.type === "textarea" ? (
                  <textarea
                    className={`addInq__control addInq__textarea ${err ? "hasError" : ""}`}
                    {...commonProps}
                    rows={4}
                    placeholder={f.placeholder || ""}
                  />
                ) : f.type === "date" ? (
                  <input className={`addInq__control ${err ? "hasError" : ""}`} {...commonProps} type="date" />
                ) : (
                  <input
                    className={`addInq__control ${err ? "hasError" : ""}`}
                    {...commonProps}
                    type="text"
                    placeholder={f.placeholder || ""}
                  />
                )}

                {err ? <div className="addInq__error">{err}</div> : null}
              </div>
            );
          })}
        </div>

        <div className="addInq__actions">
          <button type="button" className="addInq__btn ghost" onClick={onReset} disabled={saving}>
            <FiRefreshCcw />
            <span>Reset</span>
          </button>

          <button type="submit" className="addInq__btn solid" disabled={saving}>
            <FiSave />
            <span>{saving ? "Saving..." : "Save Inquiry"}</span>
          </button>
        </div>
      </form>
    </div>
  );
};

export default AddInquiry;
