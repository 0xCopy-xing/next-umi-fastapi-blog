'use client';

import '@/lib/i18n';
import Link from 'next/link';
import { useTranslation } from 'react-i18next';

export default function NotFound() {
  const { t } = useTranslation('common');

  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 text-center">
      <div className="glass-panel rounded-[32px] p-10 md:p-14">
        <div className="mx-auto mb-6 grid h-20 w-20 place-items-center rounded-full bg-gradient-to-br from-pink-200 via-white to-sky-200 text-4xl shadow-lg">
          404
        </div>
        <h1 className="text-4xl font-black text-slate-800 dark:text-white">{t('pageNotFound')}</h1>
        <p className="mt-3 text-slate-500 dark:text-slate-300">{t('pageNotFoundDescription')}</p>
        <Link href="/" className="primary-pill mt-8 inline-flex">
          {t('backToHome')}
        </Link>
      </div>
    </div>
  );
}
