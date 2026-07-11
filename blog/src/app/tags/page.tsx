import Link from 'next/link';
import { getTags } from '@/api';
import LocalizedText from '@/components/LocalizedText';

export const dynamic = 'force-dynamic';

export default async function TagsPage() {
  const res = await getTags();
  const tags = res?.data || [];

  return (
    <div className="index-page">
      <header className="index-header">
        <span>KEYWORDS / 索引</span>
        <h1><LocalizedText ns="common" translationKey="tags" /></h1>
      </header>
      <div className="tag-index">
        {tags.sort((a: any, b: any) => (b.count || 0) - (a.count || 0)).map((tag: any) => (
          <Link key={tag.id} href={`/tag/${tag.id}`}
            className="index-tag">
            <strong>{tag.name}</strong>
            <span>{String(tag.count || 0).padStart(2, '0')}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
