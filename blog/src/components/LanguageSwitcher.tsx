'use client';

import '@/lib/i18n';
import { useTranslation } from 'react-i18next';
import { useEffect, useState, useRef } from 'react';
import { Globe } from 'lucide-react';
import dayjs from 'dayjs';
import 'dayjs/locale/zh-cn';
import 'dayjs/locale/en';
import 'dayjs/locale/ja';
import 'dayjs/locale/ko';

const langMap: Record<string, string> = {
  'zh-CN': 'zh-cn',
  en: 'en',
  ja: 'ja',
  ko: 'ko',
};

const langLabels: Record<string, string> = {
  ja: '日本語',
  en: 'English',
  'zh-CN': '简体中文',
  ko: '한국어',
};

export default function LanguageSwitcher() {
  const { t, i18n } = useTranslation('nav');
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const locale = langMap[i18n.resolvedLanguage || i18n.language] || 'ja';
    dayjs.locale(locale);
    document.documentElement.lang = i18n.resolvedLanguage || i18n.language || 'ja';
  }, [i18n.language, i18n.resolvedLanguage]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleChange = (code: string) => {
    i18n.changeLanguage(code);
    setOpen(false);
  };

  return (
    <div className="site-lang-switcher" ref={ref}>
      <button
        type="button"
        className="site-lang-btn"
        onClick={() => setOpen(!open)}
        aria-label={t('switchLanguage')}
      >
        <Globe size={18} />
      </button>
      {open && (
        <div className="site-lang-dropdown">
          {Object.entries(langLabels).map(([code, label]) => (
            <button
              key={code}
              type="button"
              className={`site-lang-option ${i18n.resolvedLanguage === code || i18n.language === code ? 'is-active' : ''}`}
              onClick={() => handleChange(code)}
            >
              {label}
              {(i18n.resolvedLanguage === code || i18n.language === code) && <span className="site-lang-check">✓</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
