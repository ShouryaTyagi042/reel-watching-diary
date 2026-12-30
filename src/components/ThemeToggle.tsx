"use client";

import { useEffect, useState } from "react";
import { MoonStars, SunDim } from "@phosphor-icons/react";

/** Dark until the reader says otherwise. The choice is kept in this browser. */
export function ThemeToggle() {
  const [light, setLight] = useState<boolean | null>(null);
  useEffect(() => setLight(document.documentElement.dataset.theme === "light"), []);

  function toggle() {
    const next = light ? "dark" : "light";
    setLight(!light);
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("reel-theme", next);
    } catch {
      // Private browsing or blocked storage. The choice still applies to this page.
    }
  }

  const label = light ? "Switch to dark theme" : "Switch to light theme";
  return (
    <button type="button" onClick={toggle} aria-label={label} title={label} className="btn-icon">
      {light ? <MoonStars size={18} /> : <SunDim size={19} />}
    </button>
  );
}
