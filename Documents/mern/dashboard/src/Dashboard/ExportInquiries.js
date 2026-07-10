import React from "react";
import InquiryDashboard from "./InquiryDashboard";

const ExportInquiries = ({ setCount }) => {
  return (
    <InquiryDashboard
      selectedSheetName="EXPORT INQUIRIES"
      title="Export Inquiries"
      setCount={setCount}
    />
  );
};

export default ExportInquiries;
