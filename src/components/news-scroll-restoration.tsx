"use client";
import { useEffect } from "react";

export default function NewsScrollRestoration() {
  useEffect(() => {
    try {
      if (sessionStorage.getItem("mcn-news-restore") !== "1") return;
      const saved = Number(sessionStorage.getItem("mcn-news-scroll-y") || "0");
      sessionStorage.removeItem("mcn-news-restore");
      requestAnimationFrame(() => requestAnimationFrame(() => window.scrollTo({ top: Number.isFinite(saved) ? saved : 0, behavior: "instant" as ScrollBehavior })));
    } catch {}
  }, []);
  return null;
}
