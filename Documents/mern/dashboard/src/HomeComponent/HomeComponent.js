// HomeComponent.js
import React from "react";
import "./HomeComponent.scss";
import { Link } from "react-router-dom";
import {
  FiPlusCircle,
  FiTruck,
  FiPackage,
  FiList,
  FiArrowRight,
} from "react-icons/fi";
import Dashboard from "../Dashboard/Dashboard";

const HomeComponent = () => {
  const cards = [
    {
      title: "Add Export Inquiry",
      desc: "Create a new export inquiry entry.",
      icon: <FiTruck />,
      to: "/export/add",
      tone: "primary",
    },
    {
      title: "Add Import Inquiry",
      desc: "Create a new import inquiry entry.",
      icon: <FiPackage />,
      to: "/import/add",
      tone: "secondary",
    },
    {
      title: "View Import Inquiries",
      desc: "Browse, filter, and manage import inquiries.",
      icon: <FiList />,
      to: "/import/all",
      tone: "accent",
    },
    {
      title: "View Export Inquiries",
      desc: "Browse, filter, and manage export inquiries.",
      icon: <FiList />,
      to: "/export/all",
      tone: "accent2",
    },
  ];

  return (
    <div className="home-shell inqHome">
      <div className="inqHome__hero">
        <div className="inqHome__heroLeft">
          <div className="inqHome__badge">
            <FiPlusCircle />
            <span>Inquiry Management</span>
          </div>

          <h1 className="inqHome__title">Inquiry System</h1>
          <p className="inqHome__subtitle">
            Add new inquiries or review all import/export records in one place.
          </p>
        </div>

        <div className="inqHome__heroRight">
          <div className="inqHome__stats">
            <div className="inqHome__stat">
              <div className="inqHome__statLabel">Modules</div>
              <div className="inqHome__statValue">Import + Export</div>
            </div>
            <div className="inqHome__stat">
              <div className="inqHome__statLabel">Actions</div>
              <div className="inqHome__statValue">Create / View</div>
            </div>
          </div>
        </div>
      </div>

      <div className="inqHome__grid">
        {cards.map((c) => (
          <Link
            key={c.title}
            to={c.to}
            className={`inqHome__card inqHome__tone--${c.tone}`}
          >
            <div className="inqHome__cardTop">
              <div className="inqHome__icon">{c.icon}</div>
              <div className="inqHome__text">
                <div className="inqHome__cardTitle">{c.title}</div>
                <div className="inqHome__cardDesc">{c.desc}</div>
              </div>
            </div>

            <div className="inqHome__cta">
              <span>Open</span>
              <FiArrowRight />
            </div>
          </Link>
        ))}
      </div>
      
    </div>
  );
};

export default HomeComponent;
