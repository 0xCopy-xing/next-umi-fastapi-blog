import Link from 'next/link';
import { getArticles, isPublicArticle } from '@/api';
import dayjs from 'dayjs';
import LocalizedText from '@/components/LocalizedText';

export const dynamic = 'force-dynamic';

export default async function RecordPage() {
  const res = await getArticles(1);
  const articles = (res?.data?.result || []).filter(isPublicArticle);

  const groups: Record<string, any[]> = {};
  articles.forEach((article: any) => {
    const month = dayjs(Number(article.create_time)).format('YYYY-MM');
    if (!groups[month]) groups[month] = [];
    groups[month].push(article);
  });

  return (
    <div className="index-page archive-index">
      <header className="index-header">
        <span>ARCHIVE / 記録</span>
        <h1><LocalizedText ns="nav" translationKey="archive" /></h1>
      </header>
      {Object.entries(groups).length === 0 && <p className="text-sm text-gray-300"><LocalizedText ns="common" translationKey="noArticles" /></p>}
      {Object.entries(groups).map(([month, items]) => (
        <section key={month} className="archive-group">
          <h2><span>{month}</span><small><LocalizedText ns="common" translationKey="archiveCount" values={{ count: items.length }} /></small></h2>
          <div className="index-list">
            {items.map((item: any) => (
              <Link key={item.id} href={`/article/${item.id}`}
                className="index-row">
                <time>{dayjs(Number(item.create_time)).format('MM-DD')}</time>
                <strong>{item.title}</strong>
                {item.cateList?.[0] && <span>{item.cateList[0].name}</span>}
              </Link>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
