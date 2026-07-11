"use client";

import "@/lib/i18n";
import { AnimatePresence, motion } from "motion/react";
import { Search, Sparkles, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

type ArticleResult = {
  id: number;
  title: string;
  description?: string;
  content?: string;
  create_time?: string;
};

const API = `${process.env.NEXT_PUBLIC_API_ORIGIN || 'http://127.0.0.1:9105'}/api`;

export function openSearchDialog() {
  window.dispatchEvent(new CustomEvent("hzj:open-search"));
}

export default function GlobalExperience() {
  return (
    <>
      <ParticleField />
      <SearchDialog />
    </>
  );
}

function ParticleField() {
  const particles = useMemo(
    () =>
      Array.from({ length: 26 }, (_, index) => ({
        id: index,
        left: `${(index * 37) % 100}%`,
        top: `${(index * 19) % 100}%`,
        delay: `${(index % 9) * 0.45}s`,
        size: 5 + (index % 4) * 3,
      })),
    []
  );

  return (
    <div className="ambient-stage pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      <div className="ambient-veil ambient-veil-one" />
      <div className="ambient-veil ambient-veil-two" />
      <div className="ambient-grain" />
      {particles.map((particle) => (
        <span
          key={particle.id}
          className="fairy-particle"
          style={{
            left: particle.left,
            top: particle.top,
            width: particle.size,
            height: particle.size,
            animationDelay: particle.delay,
          }}
        />
      ))}
    </div>
  );
}

function SearchDialog() {
  const { t } = useTranslation("common");
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<ArticleResult[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const onOpen = () => setOpen(true);
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen(true);
      }
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("hzj:open-search", onOpen);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("hzj:open-search", onOpen);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const handle = window.setTimeout(async () => {
      const keyword = query.trim();
      if (!keyword) {
        setResults([]);
        return;
      }
      setLoading(true);
      try {
        const response = await fetch(`${API}/article?page=1&size=8&keyword=${encodeURIComponent(keyword)}`);
        const json = await response.json();
        setResults(json?.data?.result || []);
      } finally {
        setLoading(false);
      }
    }, 180);
    return () => window.clearTimeout(handle);
  }, [query, open]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[80] grid place-items-center bg-[#2a2138]/45 px-4 backdrop-blur-md"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setOpen(false);
          }}
        >
          <motion.div
            className="glass-panel w-full max-w-2xl overflow-hidden rounded-[28px] p-4 shadow-[0_30px_90px_rgba(170,150,218,.3)]"
            initial={{ y: 18, scale: 0.96, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            exit={{ y: 18, scale: 0.96, opacity: 0 }}
            transition={{ type: "spring", stiffness: 260, damping: 24 }}
          >
            <div className="flex items-center gap-3 rounded-2xl bg-white/70 px-4 py-3 ring-1 ring-white/70 dark:bg-white/10">
              <Search className="h-5 w-5 text-[#AA96DA]" />
              <input
                autoFocus
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t("searchPlaceholder")}
                className="min-w-0 flex-1 bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400 dark:text-white"
              />
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="icon-button"
                aria-label={t("closeSearch")}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 max-h-[55vh] overflow-auto pr-1">
              {!query.trim() && (
                <div className="rounded-2xl border border-dashed border-[#AA96DA]/40 bg-white/45 p-8 text-center text-sm text-slate-500 dark:border-white/15 dark:bg-white/5 dark:text-slate-300">
                  <Sparkles className="mx-auto mb-3 h-7 w-7 text-[#AA96DA]" />
                  {t("searchIntro")}
                </div>
              )}
              {query.trim() && !loading && results.length === 0 && (
                <div className="rounded-2xl bg-white/45 p-8 text-center text-sm text-slate-500 dark:bg-white/5 dark:text-slate-300">
                  {t("searchEmpty")}
                </div>
              )}
              {loading && <div className="px-2 py-8 text-center text-sm text-[#AA96DA]">{t("searching")}</div>}
              <div className="space-y-2">
                {results.map((item) => (
                  <a
                    key={item.id}
                    href={`/article/${item.id}`}
                    className="block rounded-2xl bg-white/65 p-4 transition hover:-translate-y-0.5 hover:bg-white/90 hover:shadow-lg dark:bg-white/10 dark:hover:bg-white/15"
                  >
                    <div className="font-semibold text-slate-800 dark:text-white">{item.title}</div>
                    <p className="mt-1 line-clamp-2 text-sm text-slate-500 dark:text-slate-300">
                      {item.description || item.content?.slice(0, 110) || t("noDescription")}
                    </p>
                  </a>
                ))}
              </div>
            </div>

            <div className="mt-3 flex justify-center gap-3 text-xs text-slate-400">
              <span className="kbd">Ctrl/⌘ K</span>
              <span>{t("openSearch")}</span>
              <span className="kbd">ESC</span>
              <span>{t("close")}</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
