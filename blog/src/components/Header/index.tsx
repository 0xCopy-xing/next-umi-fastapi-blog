import { getBanners, getWebConfig } from '@/api';
import { NAV_ITEMS } from '@/config/navigation';
import HeaderClient from './HeaderClient';

export default async function Header() {
  const [bannersRes, webRes] = await Promise.all([
    getBanners(), getWebConfig(),
  ]);

  const menus = NAV_ITEMS
    .filter(item => item.enabled !== false)
    .sort((a, b) => a.order - b.order);

  const banners = (bannersRes?.data || []).filter((banner: any) => banner.enabled !== 0);
  const web = webRes?.data?.value || {};
  return <HeaderClient menus={menus} banners={banners} web={web} />;
}
