import React, { useEffect, useLayoutEffect, useRef } from "react";
import "./FooterComponent.scss";
import pmyg from "./pmyg.png";

const FooterComponent = () => {
  const ref = useRef(null);

  // Measure footer height and pad the page so content never hides behind it
  const applyPadding = () => {
    const h = ref.current?.offsetHeight || 0;
    // Use a CSS var so you can inspect/override if needed
    document.documentElement.style.setProperty("--pmyg-footer-h", `${h}px`);
    // Add padding to body (or #root) so last content stops above the fixed footer
    document.body.style.paddingBottom = `${h}px`;
  };

  useLayoutEffect(() => {
    applyPadding();
  }, []);

  useEffect(() => {
    const onResize = () => applyPadding();
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      document.body.style.paddingBottom = ""; // cleanup
      document.documentElement.style.removeProperty("--pmyg-footer-h");
    };
  }, []);

  return (
    <footer className="pmygFooter-root" ref={ref} role="contentinfo">
      <div className="pmygFooter-inner">
        <img className="pmygFooter-logo" src={pmyg} alt="Plan My Guest" />
        <p className="pmygFooter-line pmygFooter-line--brand">
          Powered by <strong>Plan My Guest</strong>.
        </p>
        <p className="pmygFooter-line pmygFooter-line--cta">
          Call <a href="tel:+94705367980">+94 70 536 7980</a> for your wedding website.
        </p>
      </div>
    </footer>
  );
};

export default FooterComponent;
