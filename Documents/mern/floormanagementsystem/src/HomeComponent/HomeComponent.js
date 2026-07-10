import React from "react";
import "./HomeComponent.scss";
import SeatingLayoutComponent from "../SeatingLayoutComponent/SeatingLayoutComponent";




const HomeComponent = () => {
  return (
    <div className="home-shell">
      <SeatingLayoutComponent/>
    </div>
  );
};

export default HomeComponent;
