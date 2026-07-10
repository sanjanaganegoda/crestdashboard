import React from "react";
import InquiryDashboard from "./InquiryDashboard";

const ImportInquiries = ({ setCount }) => {
  return (
    <InquiryDashboard
      selectedSheetName="IMPORT INQUIRIES"
      title="Import Inquiries"
      setCount={setCount}
    />
  );
};

export default ImportInquiries;
