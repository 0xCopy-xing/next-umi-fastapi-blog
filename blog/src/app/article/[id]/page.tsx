import { notFound } from 'next/navigation';
import { getArticle, getCates, getTags, getHotArticles, getPinnedArticles } from '@/api';
import { renderMarkdown } from '@/lib/markdown';
import ArticleViewTracker from '@/components/ArticleViewTracker';
import ArticleDetailClient from '@/components/ArticleDetailClient';

export const dynamic = 'force-dynamic';

export default async function ArticlePage({ params }: any) {
  const { id } = await params;
  const [res, catesRes, tagsRes, hotRes, pinnedRes] = await Promise.all([
    getArticle(id),
    getCates(),
    getTags(),
    getHotArticles(),
    getPinnedArticles(),
  ]);
  const article = res?.data;

  if (!article) return notFound();
  const { html, headings } = renderMarkdown(article.content || '');

  const cates = catesRes?.data?.result || [];
  const tags = tagsRes?.data || [];
  const hotArticles = hotRes?.data || [];
  const pinnedArticles = pinnedRes?.data || [];

  return (
    <>
      <ArticleViewTracker articleId={id} />
      <ArticleDetailClient
        article={article}
        html={html}
        headings={headings}
        cates={cates}
        tags={tags}
        hotArticles={hotArticles}
        pinnedArticles={pinnedArticles}
      />
    </>
  );
}
