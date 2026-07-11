import { CUSTOM_PLATFORM, detectSocialPlatform, getSocialPlatform } from '@/config/socialPlatforms';

export type NormalizedProfileLink = {
  name: string;
  url: string;
  platform: string;
  icon?: string;
  enabled?: boolean | number;
};

const normalizeLinkSource = (items: any[] = []): NormalizedProfileLink[] => (
  (Array.isArray(items) ? items : [])
    .map((item) => {
      const url = item?.url || item?.href || '';
      const explicitPlatform = item?.platform && item.platform !== CUSTOM_PLATFORM.key
        ? getSocialPlatform(item.platform)
        : undefined;
      const detectedPlatform = explicitPlatform || detectSocialPlatform(`${item?.name || item?.label || item?.title || ''} ${url}`);
      const platform = explicitPlatform?.key || detectedPlatform?.key || item?.platform || CUSTOM_PLATFORM.key;
      const name = item?.name || item?.label || item?.title || explicitPlatform?.label || detectedPlatform?.label || url;

      return {
        name,
        url,
        platform,
        icon: item?.icon || item?.logo || explicitPlatform?.icon || detectedPlatform?.icon,
        enabled: item?.enabled,
      };
    })
    .filter((item) => item.url && item.enabled !== 0 && item.enabled !== false)
);

export const normalizeProfileLinks = (userLinks: any[] = []) => normalizeLinkSource(userLinks).slice(0, 8);

export const initialsFor = (name = '') => (
  name
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .trim()
    .slice(0, 2)
    .toUpperCase() || '↗'
);

export const externalAttrs = (url = '') => (
  url.startsWith('#') || url.startsWith('/')
    ? {}
    : { target: '_blank', rel: 'noreferrer' }
);
