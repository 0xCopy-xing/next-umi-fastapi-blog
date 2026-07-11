// サイトのナビゲーションはフロントエンドで管理する。
// バックエンドの cate テーブルは記事カテゴリだけを扱う。
// 表示文言は public/locales/*/nav.json の mark に対応する。
export type NavItem = {
  mark: string;
  href: string;
  icon: string;
  order: number;
  enabled?: boolean;
  pinned?: boolean;
};

export const NAV_ITEMS: NavItem[] = [
  { mark: 'home',       href: '/',            icon: 'home',      order: 1, enabled: true, pinned: true },
  { mark: 'archive',    href: '/record',      icon: 'archive',   order: 2, enabled: true },
  { mark: 'categories', href: '/categories',  icon: 'categories',order: 3, enabled: true },
  { mark: 'tags',       href: '/tags',        icon: 'tags',      order: 4, enabled: true },
  { mark: 'about',      href: '/my',          icon: 'user',      order: 5, enabled: true },
];
