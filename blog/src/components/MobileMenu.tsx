"use client";

import "@/lib/i18n";
import { AnimatePresence, motion } from "motion/react";
import { Menu, X } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { NavItem } from "@/config/navigation";

export default function MobileMenu({ menus }: { menus: NavItem[] }) {
  const { t } = useTranslation("nav");
  const [open, setOpen] = useState(false);

  return (
    <div className="md:hidden">
      <button type="button" onClick={() => setOpen(true)} className="icon-button nav-icon-button" aria-label={t("openMenu")}>
        <Menu className="h-5 w-5" />
      </button>

      <AnimatePresence>
        {open && (
          <>
            <motion.div
              className="fixed inset-0 z-[90] bg-black/45 backdrop-blur-sm"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
            />
            <motion.aside
              className="mobile-drawer"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 260, damping: 28 }}
            >
              <div className="mobile-drawer-head">
                <div>
                  <div className="text-xs font-bold uppercase tracking-[0.22em] text-pink-400">{t("menu")}</div>
                  <div className="text-xl font-black text-slate-800 dark:text-white">{t("navigation")}</div>
                </div>
                <button type="button" onClick={() => setOpen(false)} className="icon-button" aria-label={t("closeMenu")}>
                  <X className="h-4 w-4" />
                </button>
              </div>

              <nav className="mobile-drawer-nav">
                {menus.map((item) => (
                  <a key={item.mark} href={item.href} onClick={() => setOpen(false)}>
                    <strong>{t(item.mark) || item.mark}</strong>
                  </a>
                ))}
              </nav>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
