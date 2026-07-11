'use client';

import '@/lib/i18n';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import { Home, Link2, Newspaper, PenLine, UserRound } from 'lucide-react';
import HeaderActions from '@/components/HeaderActions';
import MobileMenu from '@/components/MobileMenu';
import { assetUrl } from '@/lib/assets';
import type { NavItem } from '@/config/navigation';

const iconMap = { home: Home, archive: Newspaper, categories: PenLine, tags: Link2, about: UserRound } as const;
const BLOG_HEADER_TOLERANCE = 2;

type HeaderClientProps = {
  menus: NavItem[];
  banners: Array<{ text?: string; link?: string }>;
  web: { title?: string; logo?: string };
};

export default function HeaderClient({ menus, banners, web }: HeaderClientProps) {
  const { t } = useTranslation('nav');
  const pathname = usePathname();
  const isHome = pathname === '/';
  const [visible, setVisible] = useState(false);
  const logoImage = web.logo;

  useEffect(() => {
    if (!isHome) {
      setVisible(true);
      return;
    }

    const handleScroll = (event?: Event) => {
      const restoredView = event instanceof CustomEvent ? event.detail?.view : null;
      if (restoredView === 'hero' || restoredView === 'blog') {
        setVisible(restoredView === 'blog');
        return;
      }

      const content = document.querySelector<HTMLElement>('.home-content');
      const contentTop = content?.getBoundingClientRect().top ?? window.innerHeight;
      setVisible(contentTop <= BLOG_HEADER_TOLERANCE);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll);
    window.addEventListener('hzj:home-view-restored', handleScroll);
    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
      window.removeEventListener('hzj:home-view-restored', handleScroll);
    };
  }, [isHome]);

  return (
    <header className={`site-header${(!isHome || visible) ? ' is-visible' : ''}`}>
      {banners.length > 0 && (
        <div className="site-banner">
          <div className="site-banner-track">
            {banners.map((banner, index: number) => (
              <a key={index} href={banner.link || '#'} target={banner.link ? '_blank' : '_self'} rel="noreferrer">
                {banner.text}
              </a>
            ))}
          </div>
        </div>
      )}

      <div className="site-header-inner">
        <Link href="/" className="site-logo" aria-label={web.title || '焦茶記念アーカイブ'}>
          {logoImage ? <img src={assetUrl(logoImage)} alt="" className="site-logo-image" /> : <span className="site-logo-text">焦茶</span>}
        </Link>

        <nav className="site-nav" aria-label={t('mainNavigation')}>
          {menus.map((item) => {
            const NavIcon = iconMap[item.mark as keyof typeof iconMap] || Home;
            return (
              <div key={item.mark} className="site-nav-item">
                <Link href={item.href} className="site-nav-link">
                  <NavIcon className="h-4 w-4" />
                  <span>{t(item.mark) || item.mark}</span>
                </Link>
              </div>
            );
          })}
        </nav>

        <div className="site-actions">
          <MobileMenu menus={menus} />
          <HeaderActions />
        </div>
      </div>
    </header>
  );
}
