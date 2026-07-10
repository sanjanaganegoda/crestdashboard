import React, { useEffect, useRef, useState } from "react";
import { useAuth } from "../Context/AuthContext";
import { useNavigate, Link, useLocation } from "react-router-dom";
import { GiHamburgerMenu } from "react-icons/gi";
import ButtonComponent from "../ButtonComponent/ButtonComponent";
import "./NavBarComponent.scss";


const NavBarComponent = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [menuOpen, setMenuOpen] = useState(false);
  const drawerRef = useRef(null);

  const handleLogout = async () => {
    try {
      await logout();
      navigate("/login");
    } catch (error) {
      console.error("Logout error:", error);
      alert("Failed to logout. Please try again.");
    }
  };

  // Close on outside click (mobile drawer)
  useEffect(() => {
    const onDown = (e) => {
      if (!drawerRef.current) return;
      if (menuOpen && !drawerRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [menuOpen]);

  // Close on route change
  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  // Body scroll lock while open
  useEffect(() => {
    document.body.classList.toggle("menu-open", menuOpen);
    return () => document.body.classList.remove("menu-open");
  }, [menuOpen]);

  // Close on Esc
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && setMenuOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  if (!user) return null;

  return (
    <header className="nav">
      <div className="nav__inner">
        {/* Brand */}
        <Link to="/dashboard" className="nav__brand" aria-label="Home">
          Floor Management System
        </Link>

        {/* Desktop links */}
        <nav className="nav__links" aria-label="Primary">
          {/* <Link to="/" className="nav__link">Guest View</Link>
          <Link to="/dashboard" className="nav__link">Dashboard</Link>
          <Link to="/addguest" className="nav__link">Add Guests</Link>
          
          <Link to="/addallguests" className="nav__link">Assign Tables</Link>
          <Link to="/qrcode" className="nav__link">QR Code</Link> */}

          <ButtonComponent
            as="button"
            className="nav__logout ui-btn"
            onClick={handleLogout}
            aria-label="Logout"
          >
            Logout
          </ButtonComponent>
        </nav>

        {/* Mobile hamburger */}
        <button
          className="nav__burger"
          aria-label="Open menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((s) => !s)}
        >
          <GiHamburgerMenu />
        </button>
      </div>

      {/* Mobile overlay */}
      <div
        className={`nav__overlay ${menuOpen ? "is-open" : ""}`}
        onClick={() => setMenuOpen(false)}
        aria-hidden={!menuOpen}
      />

      {/* Mobile drawer */}
      <aside
        ref={drawerRef}
        className={`nav__drawer ${menuOpen ? "is-open" : ""}`}
        aria-hidden={!menuOpen}
      >
        <div className="nav__drawerHead">
          <span className="nav__brand nav__brand--drawer">Floor Management System</span>
          <ButtonComponent
            as="button"
            className="nav__close ui-btn"
            onClick={() => setMenuOpen(false)}
          >
            Close
          </ButtonComponent>
        </div>

        <nav className="nav__menu" aria-label="Mobile">
          <Link to="/" className="nav__menuLink">Guest View</Link>
          <Link to="/dashboard" className="nav__menuLink">Dashboard</Link>
          <Link to="/addguest" className="nav__menuLink">Add Guests</Link>
          <Link to="/SanjanaList" className="nav__menuLink">Sanjana’s Guests</Link>
          <Link to="/VishmiList" className="nav__menuLink">Vishmi’s Guests</Link>
          <Link to="/addallguests" className="nav__menuLink">Assign Tables</Link>
          <Link to="/qrcode" className="nav__menuLink">QR Code</Link>

          <ButtonComponent
            as="button"
            className="nav__logoutDrawer ui-btn"
            onClick={handleLogout}
          >
            Logout
          </ButtonComponent>
        </nav>
      </aside>
    </header>
  );
};

export default NavBarComponent;
