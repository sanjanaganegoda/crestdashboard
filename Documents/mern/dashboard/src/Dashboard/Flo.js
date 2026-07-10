import React from "react";
import InquiryDashboard from "./InquiryDashboard";

const Flo = ({ setCount }) => {
  return (
    <InquiryDashboard
      selectedSheetName="FLO"
      title="FLO"
      setCount={setCount}
    />
  );
};

export default Flo;
