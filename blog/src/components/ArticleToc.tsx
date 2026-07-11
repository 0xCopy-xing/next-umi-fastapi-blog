"use client";

import "@/lib/i18n";
import type { TocHeading } from "@/lib/markdown";
import { AlignLeft, ChevronDown } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

export default function ArticleToc({ headings, variant = "both" }: { headings: TocHeading[]; variant?: "desktop" | "mobile" | "both" }) {
  const { t } = useTranslation("article");
  const visibleHeadings = useMemo(() => headings.filter((item) => item.depth >= 1 && item.depth <= 4), [headings]);
  const [activeId, setActiveId] = useState(visibleHeadings[0]?.id || "");
  const [open, setOpen] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (visibleHeadings.length === 0) return;
    const onScroll = () => {
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      setProgress(max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0);

      let current = visibleHeadings[0].id;
      for (const heading of visibleHeadings) {
        const element = document.getElementById(heading.id);
        if (element && element.getBoundingClientRect().top <= 130) current = heading.id;
      }
      setActiveId(current);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [visibleHeadings]);

  if (visibleHeadings.length === 0) return null;

  const jumpTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
    setOpen(false);
  };

  return (
    <>
      {(variant === "desktop" || variant === "both") && (
        <aside className="article-toc-desktop">
          <div className="glass-panel sticky top-24 rounded-[28px] p-4">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm font-black text-slate-700 dark:text-white">
                <AlignLeft className="h-4 w-4 text-pink-500" />
                {t("tableOfContents")}
              </div>
              <span className="text-xs text-pink-500">{Math.round(progress)}%</span>
            </div>
            <div className="mb-4 h-1 overflow-hidden rounded-full bg-white/60 dark:bg-white/10">
              <div className="h-full rounded-full bg-gradient-to-r from-pink-400 to-sky-400" style={{ width: `${progress}%` }} />
            </div>
            <nav className="max-h-[calc(100vh-220px)] space-y-1 overflow-auto pr-1">
              {visibleHeadings.map((heading) => (
                <button
                  key={heading.id}
                  type="button"
                  onClick={() => jumpTo(heading.id)}
                  className={`toc-link depth-${heading.depth} ${activeId === heading.id ? "is-active" : ""}`}
                >
                  {heading.text}
                </button>
              ))}
            </nav>
          </div>
        </aside>
      )}

      {(variant === "mobile" || variant === "both") && (
        <div className="article-toc-mobile">
          <button type="button" onClick={() => setOpen((value) => !value)} className="glass-panel flex w-full items-center justify-between rounded-2xl px-4 py-3 text-sm font-bold text-slate-700 dark:text-white">
            <span className="flex min-w-0 items-center gap-2">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-gradient-to-r from-pink-400 to-sky-400 text-white">
                {Math.round(progress)}
              </span>
              <span className="truncate">{visibleHeadings.find((item) => item.id === activeId)?.text || t("tableOfContents")}</span>
            </span>
            <ChevronDown className={`h-4 w-4 transition ${open ? "rotate-180" : ""}`} />
          </button>
          {open && (
            <div className="glass-panel mt-2 max-h-[48vh] overflow-auto rounded-2xl p-2">
              {visibleHeadings.map((heading) => (
                <button
                  key={heading.id}
                  type="button"
                  onClick={() => jumpTo(heading.id)}
                  className={`toc-link depth-${heading.depth} ${activeId === heading.id ? "is-active" : ""}`}
                >
                  {heading.text}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </>
  );
}
