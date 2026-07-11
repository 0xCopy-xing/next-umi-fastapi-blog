import { getArticles, getCates, getTags, getWebConfig, getQuickList, getPinnedArticles, isPublicArticle } from '@/api';
import HomeClient from '@/components/HomeClient';

export const dynamic = 'force-dynamic';

const feedKeys = ['posts', 'articles', 'quick', 'media'] as const;
type FeedKey = typeof feedKeys[number];

const DEFAULT_COVER = '/img/default_cover.webp';

const getCreateTime = (item: any) => Number(item?.createTime || item?.create_time || 0);

const isQuickPost = (item: any) => item?.type === 'quick';

const isArticlePost = (item: any) => !isQuickPost(item);

const uniqueById = (items: any[]) => {
  const seen = new Set<string>();
  return items.filter((item) => {
    const key = `${item?.type || 'post'}-${item?.id}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

const markdownImages = (content = '') => {
  const matches = Array.from(content.matchAll(/!\[[^\]]*]\(([^)\s]+)(?:\s+["'][^"']*["'])?\)/g));
  return matches.map((match) => match[1]).filter(Boolean);
};

export default async function HomePage({ searchParams }: { searchParams?: Promise<{ feed?: string }> }) {
  const params = await searchParams;
  const activeFeed = feedKeys.includes(params?.feed as FeedKey) ? (params?.feed as FeedKey) : 'posts';
  const [articlesRes, quickRes, pinnedRes, catesRes, tagsRes, themeRes, userRes] = await Promise.all([
    getArticles(), getQuickList(), getPinnedArticles(), getCates(), getTags(), getWebConfig('theme'), getWebConfig('user'),
  ]);

  const articles = (articlesRes?.data?.result || []).filter(isPublicArticle);
  const pinnedArticles = (pinnedRes?.data || []).filter(isPublicArticle).slice(0, 5);
  const articlePosts = articles.filter(isArticlePost);
  const quickPosts = uniqueById([...(quickRes?.data || []), ...articles.filter(isQuickPost)].filter(isPublicArticle));
  const allPosts = uniqueById([...articlePosts, ...quickPosts]).sort((a, b) => getCreateTime(b) - getCreateTime(a));
  const mediaItems = uniqueById([...articlePosts, ...quickPosts]).flatMap((item) => {
    const images = [item.cover, ...markdownImages(item.content || '')].filter(Boolean);
    return images.map((src, index) => ({
      id: `${item.type || 'post'}-${item.id}-${index}`,
      href: `/article/${item.id}`,
      src,
      title: item.title || item.description || item.content?.slice(0, 28) || '',
      typeKey: isQuickPost(item) ? 'quickPost' : 'articlePost',
    }));
  });
  const feedItems = activeFeed === 'posts' ? allPosts : activeFeed === 'articles' ? articlePosts : activeFeed === 'quick' ? quickPosts : [];
  const featuredItems = pinnedArticles;
  const featured = featuredItems[0];
  const featuredCategory = featured?.cateList?.[0]?.name || 'Project';
  const featuredCover = featured?.cover || DEFAULT_COVER;
  const cates = catesRes?.data?.result || [];
  const tags = tagsRes?.data || [];
  const categories = cates.filter((c: any) => c.type === 'cate');
  const theme = themeRes?.data?.value || {};
  const user = userRes?.data?.value || {};

  const data = {
    activeFeed, articles, articlePosts, quickPosts, allPosts, mediaItems,
    feedItems, featuredItems, featured, featuredCategory, featuredCover,
    cates, tags, categories, theme, user,
  };

  return <HomeClient data={data} />;
}
