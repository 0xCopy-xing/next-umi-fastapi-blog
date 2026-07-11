import Link from 'next/link';
import { getArticlesByCate, getCates, isPublicArticle } from '@/api';
import dayjs from 'dayjs';
import LocalizedText from '@/components/LocalizedText';

export const dynamic = 'force-dynamic';

export default async function CateArticlePage({ params }: any) {
  const { id } = await params;
  const [articlesRes, catesRes] = await Promise.all([
    getArticlesByCate(Number(id)),
    getCates(),
  ]);
  const articles = (articlesRes?.data || []).filter(isPublicArticle);
  const cates = catesRes?.data?.result || [];
  const cate = cates.find((item: any) => item.id === Number(id));
  const name = cate?.name || null;

  return (
    <div className="index-page">
      <header className="index-header">
        <span>CATEGORY / 分類</span>
        <h1>{name || <LocalizedText ns="common" translationKey="categories" />}</h1>
      </header>
      {articles.length === 0 && <p className="text-sm text-gray-300"><LocalizedText ns="common" translationKey="noArticles" /></p>}
      <div className="index-article-list">
        {articles.map((article: any) => (
          <Link key={article.id} href={`/article/${article.id}`}
            className="index-article">
            <time>{dayjs(Number(article.create_time)).format('YYYY-MM-DD')}</time>
            <div><h2>{article.title}</h2><p>{article.description || article.content?.slice(0, 100)}</p></div>
          </Link>
        ))}
      </div>
    </div>
  );
}
