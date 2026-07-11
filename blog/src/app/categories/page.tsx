import Link from 'next/link';
import { getCateArticleCount } from '@/api';
import LocalizedText from '@/components/LocalizedText';

export const dynamic = 'force-dynamic';

export default async function CategoriesPage() {
  const res = await getCateArticleCount();
  const cates = res?.data || [];

  return (
    <div className="index-page">
      <header className="index-header">
        <span>INDEX / 分類</span>
        <h1><LocalizedText ns="common" translationKey="categories" /></h1>
      </header>
      <div className="index-grid">
        {cates.map((cate: any) => (
          <Link key={cate.id} href={`/cate/${cate.id}`}
            className="index-tile">
            <strong>{cate.name}</strong>
            <span><LocalizedText ns="common" translationKey="articleCount" values={{ count: cate.count || 0 }} /></span>
          </Link>
        ))}
      </div>
    </div>
  );
}
