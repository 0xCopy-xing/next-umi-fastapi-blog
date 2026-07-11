"use client";

import "@/lib/i18n";
import { Moon, Search, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { openSearchDialog } from "./GlobalExperience";

export default function ThemeToggle() {
  const { t } = useTranslation(["common", "nav"]);
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const saved = window.localStorage.getItem("hzj-theme");
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const nextDark = saved ? saved === "dark" : prefersDark;
    setDark(nextDark);
    document.documentElement.classList.toggle("dark", nextDark);
  }, []);

  const toggleTheme = () => {
    const nextDark = !dark;
    setDark(nextDark);
    document.documentElement.classList.toggle("dark", nextDark);
    window.localStorage.setItem("hzj-theme", nextDark ? "dark" : "light");
  };

  return (
    <div className="flex items-center gap-2">
      <button type="button" onClick={openSearchDialog} className="icon-button nav-icon-button" aria-label={t("common:search")}>
        <Search className="h-5 w-5" />
      </button>
      <button type="button" onClick={toggleTheme} className="icon-button nav-icon-button" aria-label={t("nav:switchTheme")}>
        {dark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
      </button>
    </div>
  );
}
