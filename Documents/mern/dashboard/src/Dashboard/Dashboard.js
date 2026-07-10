import React, { useState } from "react";
import "./Dashboard.scss";

import ImportInquiries from "./ImportInquiries";
import ExportInquiries from "./ExportInquiries";
import ImportInquiryArchive from "./ImportInquiryArchive";
import Flo from "./Flo";

const Dashboard = () => {
  const [activeComponent, setActiveComponent] = useState("IMPORT");

  const [importCount, setImportCount] = useState(0);
  const [exportCount, setExportCount] = useState(0);
  const [archiveCount, setArchiveCount] = useState(0);
  const [floCount, setFloCount] = useState(0);

  return (
    <div className="home-shell">
      <div className="dash-header">
        <div>
          <h2>Inquiry Dashboard</h2>
          <p>
            Source: <b>Updating Real Time from the Google Sheet</b>
          </p>
        </div>
      </div>

      <div className="sheet-tabs dashboard-main-tabs">
        <button
          type="button"
          className={`tab ${activeComponent === "IMPORT" ? "active" : ""}`}
          onClick={() => setActiveComponent("IMPORT")}
        >
          IMPORT INQUIRIES <span className="tab-count">({importCount})</span>
        </button>

        <button
          type="button"
          className={`tab ${activeComponent === "EXPORT" ? "active" : ""}`}
          onClick={() => setActiveComponent("EXPORT")}
        >
          EXPORT INQUIRIES <span className="tab-count">({exportCount})</span>
        </button>

        <button
          type="button"
          className={`tab ${activeComponent === "ARCHIVE" ? "active" : ""}`}
          onClick={() => setActiveComponent("ARCHIVE")}
        >
          IMPORT INQUIRY ARCHIVE <span className="tab-count">({archiveCount})</span>
        </button>

        <button
          type="button"
          className={`tab ${activeComponent === "FLO" ? "active" : ""}`}
          onClick={() => setActiveComponent("FLO")}
        >
          FLO <span className="tab-count">({floCount})</span>
        </button>
      </div>

      <div className="dashboard-component-content">
        {activeComponent === "IMPORT" && <ImportInquiries setCount={setImportCount} />}
        {activeComponent === "EXPORT" && <ExportInquiries setCount={setExportCount} />}
        {activeComponent === "ARCHIVE" && <ImportInquiryArchive setCount={setArchiveCount} />}
        {activeComponent === "FLO" && <Flo setCount={setFloCount} />}
      </div>
    </div>
  );
};

export default Dashboard;
