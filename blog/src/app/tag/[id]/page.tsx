import Link from 'next/link';
import { isPublicArticle, getArticlesByTag, getTags } from '@/api';
import dayjs from 'dayjs';
import LocalizedText from '@/components/LocalizedText';

export const dynamic = 'force-dynamic';

export default async function TagArticlePage({ params }: any) {
  const { id } = await params;
  const [articlesRes, tagsRes] = await Promise.all([
    getArticlesByTag(id),
    getTags(),
  ]);
  const articles = (articlesRes?.data || []).filter(isPublicArticle);
  const tags = tagsRes?.data || [];
  const tag = tags.find((item: any) => item.id === Number(id));
  const name = tag?.name || null;

  return (
    <div className="index-page">
      <header className="index-header">
        <span>TAG / 索引</span>
        <h1>{name || <LocalizedText ns="common" translationKey="tags" />}</h1>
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
