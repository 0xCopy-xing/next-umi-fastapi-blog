'use client';

import '@/lib/i18n';
import { useTranslation } from 'react-i18next';

type LocalizedTextProps = {
  ns?: string;
  translationKey: string;
  values?: Record<string, string | number>;
  fallback?: string;
};

export default function LocalizedText({
  ns = 'common',
  translationKey,
  values,
  fallback,
}: LocalizedTextProps) {
  const { t } = useTranslation(ns);
  return <>{t(translationKey, { defaultValue: fallback, ...values })}</>;
}
