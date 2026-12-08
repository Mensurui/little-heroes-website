"use client";

import { useEffect, useState } from "react";

/**
 * Thin gradient reading-progress bar pinned to the top of the viewport.
 * Scales from 0 to 1 as the reader scrolls through the article.
 */
export default function ReadingProgress() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const update = () => {
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      setProgress(max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0);
    };

    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  return (
    <div className="fixed top-0 inset-x-0 z-[80] h-1 bg-transparent pointer-events-none">
      <div
        className="h-full bg-gradient-to-r from-sky-400 via-cyan-400 to-emerald-400 origin-left transition-[width] duration-150 ease-out shadow-[0_0_10px_rgba(56,189,248,0.5)]"
        style={{ width: `${progress * 100}%` }}
      />
    </div>
  );
}
