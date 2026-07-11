import { getArticles, getCateArticleCount, getWebConfig, isPublicArticle } from '@/api';
import MyProfileClient from '@/components/MyProfileClient';
import { normalizeProfileLinks } from '@/lib/profileLinks';

export const dynamic = 'force-dynamic';

export default async function MyPage() {
  const [articlesRes, catesRes, userRes] = await Promise.all([
    getArticles(),
    getCateArticleCount(),
    getWebConfig('user'),
  ]);

  const articles = (articlesRes?.data?.result || []).filter(isPublicArticle);
  const cates = catesRes?.data || [];
  const user = userRes?.data?.value || {};
  const profileLinks = normalizeProfileLinks(user.links);

  return (
    <MyProfileClient
      articlesCount={articles.length}
      categoriesCount={cates.length}
      profileLinks={profileLinks}
      user={user}
    />
  );
}
