'use client';

import '@/lib/i18n';
import { useTranslation } from 'react-i18next';

export default function Loading() {
  const { t } = useTranslation('common');

  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center">
      <div className="flex gap-2">
        <span className="h-4 w-4 animate-bounce rounded-full bg-[#AA96DA] [animation-delay:0ms]" />
        <span className="h-4 w-4 animate-bounce rounded-full bg-[#C5FAD5] [animation-delay:150ms]" />
        <span className="h-4 w-4 animate-bounce rounded-full bg-[#AA96DA] [animation-delay:300ms]" />
      </div>
      <p className="mt-4 text-sm text-slate-400 dark:text-slate-500">{t('loading')}</p>
    </div>
  );
}
