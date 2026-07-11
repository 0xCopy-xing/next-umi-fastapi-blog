'use client';

import '@/lib/i18n';
import { useTranslation } from 'react-i18next';
import { assetUrl } from '@/lib/assets';
import { externalAttrs, initialsFor } from '@/lib/profileLinks';
import type { CSSProperties } from 'react';

const iconStyle = (icon?: string) => (
  icon ? { '--profile-icon-url': `url("${icon}")` } as CSSProperties : undefined
);

type MyProfileClientProps = {
  articlesCount: number;
  categoriesCount: number;
  profileLinks: Array<{ name: string; url: string; icon?: string }>;
  user: {
    avatar?: string;
    name?: string;
    info?: string;
    email?: string;
  };
};

export default function MyProfileClient({
  articlesCount,
  categoriesCount,
  profileLinks,
  user,
}: MyProfileClientProps) {
  const { t } = useTranslation(['common', 'sidebar']);
  const avatar = user.avatar || '';
  const name = user.name || t('sidebar:profile');
  const bio = user.info || '';
  const email = user.email || '';

  return (
    <div className="my-profile-page">
      <section className="my-profile-hero">
        <div className="my-profile-avatar">
          {avatar ? <img src={assetUrl(avatar)} alt="" /> : <span aria-hidden="true">{name.slice(0, 1)}</span>}
        </div>
        <div className="my-profile-copy">
          <span className="my-profile-kicker">{t('common:profile')}</span>
          <h1>{name}</h1>
          {bio && <p>{bio}</p>}
          {email && <a className="my-profile-email" href={`mailto:${email}`}>{email}</a>}
        </div>
      </section>

      {profileLinks.length > 0 && (
        <section className="my-profile-grid" aria-label={t('common:externalLinks')}>
          {profileLinks.map((link, index) => (
            <a
              key={`${link.name}-${index}`}
              className="my-profile-link-card"
              href={link.url}
              {...externalAttrs(link.url)}
            >
              <span className="my-profile-link-icon" style={iconStyle(link.icon)}>
                {!link.icon && initialsFor(link.name)}
              </span>
              <strong>{link.name}</strong>
              <em>{link.url.replace(/^https?:\/\//, '').replace(/\/$/, '')}</em>
            </a>
          ))}
        </section>
      )}

      <section className="my-profile-stats">
        <div>
          <strong>{articlesCount}</strong>
          <span>{t('sidebar:articles')}</span>
        </div>
        <div>
          <strong>{categoriesCount}</strong>
          <span>{t('sidebar:categories')}</span>
        </div>
        <div>
          <strong>{profileLinks.length}</strong>
          <span>{t('sidebar:platforms')}</span>
        </div>
      </section>
    </div>
  );
}
