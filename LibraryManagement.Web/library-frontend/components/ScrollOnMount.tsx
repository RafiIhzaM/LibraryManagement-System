"use client";

import { useEffect } from "react";

/**
 * Handles smooth scroll to a hash section after cross-page navigation.
 * Example: user on /koleksi clicks "Tentang" → router.push("/#tentang")
 * → page loads → this component reads the hash and scrolls smoothly.
 */
export default function ScrollOnMount() {
  useEffect(() => {
    const hash = window.location.hash.slice(1); // e.g. "tentang"
    if (!hash) return;

    const scrollToEl = () => {
      if (hash === "home") {
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      const el = document.getElementById(hash);
      if (el) {
        el.scrollIntoView({ behavior: "smooth" });
      }
    };

    // Small delay so the page fully renders before scrolling
    const timer = setTimeout(scrollToEl, 80);
    return () => clearTimeout(timer);
  }, []);

  return null;
}
