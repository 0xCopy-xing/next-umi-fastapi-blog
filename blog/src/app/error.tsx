'use client';

import '@/lib/i18n';
import { useTranslation } from 'react-i18next';

export default function ErrorPage({ error, reset }: { error: Error; reset: () => void }) {
  const { t } = useTranslation('common');

  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 text-center">
      <div className="glass-panel rounded-[32px] p-10 md:p-14">
        <div className="mx-auto mb-6 grid h-20 w-20 place-items-center rounded-full bg-gradient-to-br from-pink-200 via-white to-sky-200 text-4xl shadow-lg">
          !
        </div>
        <h1 className="text-4xl font-black text-slate-800 dark:text-white">{t('errorTitle')}</h1>
        <p className="mt-3 text-sm text-slate-500 dark:text-slate-300">
          {error.message || t('unexpectedError')}
        </p>
        <button onClick={reset} className="primary-pill mt-8">
          {t('retry')}
        </button>
      </div>
    </div>
  );
}
