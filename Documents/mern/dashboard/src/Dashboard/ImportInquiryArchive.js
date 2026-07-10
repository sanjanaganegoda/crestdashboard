import React from "react";
import InquiryDashboard from "./InquiryDashboard";

const ImportInquiryArchive = ({ setCount }) => {
  return (
    <InquiryDashboard
      selectedSheetName="IMPORT INQUIRY ARCHIVE"
      title="Import Inquiry Archive"
      setCount={setCount}
    />
  );
};

export default ImportInquiryArchive;
