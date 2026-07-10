import React, { useEffect, useLayoutEffect, useRef } from "react";
import "./FooterComponent.scss";

const FooterComponent = () => {
  const ref = useRef(null);

  // Measure footer height and pad the page so content never hides behind it
  const applyPadding = () => {
    const h = ref.current?.offsetHeight || 0;
    document.documentElement.style.setProperty("--app-footer-h", `${h}px`);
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
      document.body.style.paddingBottom = "";
      document.documentElement.style.removeProperty("--app-footer-h");
    };
  }, []);

  return (
    <footer className="appFooter-root" ref={ref} role="contentinfo">
      <div className="appFooter-inner">
        <p className="appFooter-line appFooter-line--brand">
          <strong>Inquiry System</strong>
          <span className="appFooter-dot">•</span>
          <span className="appFooter-muted">Powered by Inquiry System</span>
        </p>

        <p className="appFooter-line appFooter-line--meta">
          <span className="appFooter-muted">
            © {new Date().getFullYear()} Inquiry System. All rights reserved.
          </span>
        </p>
      </div>
    </footer>
  );
};

export default FooterComponent;
