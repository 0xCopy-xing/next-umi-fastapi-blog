import { useTranslation } from 'react-i18next';
import { GlobalOutlined } from '@ant-design/icons';
import { useEffect, useRef, useState } from 'react';
import dayjs from 'dayjs';
import 'dayjs/locale/zh-cn';
import 'dayjs/locale/en';
import 'dayjs/locale/ja';
import 'dayjs/locale/ko';

const langMap: Record<string, { label: string; dayjs: string }> = {
  ja: { label: 'japanese', dayjs: 'ja' },
  en: { label: 'english', dayjs: 'en' },
  'zh-CN': { label: 'chinese', dayjs: 'zh-cn' },
  ko: { label: 'korean', dayjs: 'ko' },
};

const langOptions = Object.entries(langMap);

export default function LanguageSwitcher() {
  const { t, i18n } = useTranslation(['layout']);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);
  const currentLanguage = langMap[i18n.resolvedLanguage || i18n.language]
    ? (i18n.resolvedLanguage || i18n.language)
    : 'ja';
  const currentLabel = t(`layout:${langMap[currentLanguage].label}`);

  const handleChange = (code: string) => {
    i18n.changeLanguage(code);
    dayjs.locale(langMap[code]?.dayjs || 'ja');
    setOpen(false);
  };

  useEffect(() => {
    const close = (event: MouseEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  return (
    <div className="admin-lang-switcher" ref={ref}>
      <button
        type="button"
        className="admin-lang-trigger"
        onClick={() => setOpen((value) => !value)}
        aria-label={t('layout:switchLanguage')}
        aria-expanded={open}
      >
        <GlobalOutlined className="admin-lang-icon" />
        <span className="admin-lang-current">{currentLabel}</span>
      </button>
      {open && (
        <div className="admin-lang-dropdown" role="listbox" aria-label={t('layout:switchLanguage')}>
          {langOptions.map(([code, { label }]) => {
            const active = currentLanguage === code;
            return (
              <button
                key={code}
                type="button"
                className={`admin-lang-option ${active ? 'is-active' : ''}`}
                onClick={() => handleChange(code)}
                role="option"
                aria-selected={active}
              >
                <span>{t(`layout:${label}`)}</span>
                {active && <em>✓</em>}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
