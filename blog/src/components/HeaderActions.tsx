'use client';

import LanguageSwitcher from '@/components/LanguageSwitcher';
import ThemeToggle from '@/components/ThemeToggle';

export default function HeaderActions() {
  return (
    <div className="site-actions">
      <LanguageSwitcher />
      <ThemeToggle />
    </div>
  );
}
