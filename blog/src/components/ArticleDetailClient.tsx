'use client';

import '@/lib/i18n';
import { useTranslation } from 'react-i18next';
import Link from 'next/link';
import dayjs from 'dayjs';
import { assetUrl } from '@/lib/assets';
import CommentBox from '@/components/CommentBox';
import ArticleToc from '@/components/ArticleToc';
import MarkdownEnhancer from '@/components/MarkdownEnhancer';

type ArticleHeroImageProps = {
  src: string;
  alt: string;
  className?: string;
  fill?: boolean;
  priority?: boolean;
};

const Image = ({ src, alt, className }: ArticleHeroImageProps) => (
  <img src={src} alt={alt} className={className} />
);

export default function ArticleDetailClient({
  article, html, headings,
  cates, tags, hotArticles, pinnedArticles,
}: any) {
  const { t } = useTranslation(['article', 'common']);
  const cover = article.cover || '';
  const coverUrl = assetUrl(cover);

  return (
    <article>
      <header className={`article-cover soft-rise${coverUrl ? '' : ' article-cover--empty'}`}>
        {coverUrl ? (
          <Image src={assetUrl(cover)} alt={article.title || t('article:coverAlt')} fill className="object-cover" priority />
        ) : (
          <div className="article-cover-placeholder" aria-hidden="true" />
        )}
        <div className="article-cover-overlay" />
        <div className="article-cover-copy">
          <div className="article-cover-panel glass-panel">
            <div className="mb-3 text-sm font-bold text-pink-500 dark:text-pink-100">{t('article:label')}</div>
            <h1 className="text-3xl font-black leading-tight text-slate-850 dark:text-white md:text-5xl">{article.title}</h1>
            <div className="mt-5 flex flex-wrap items-center gap-3 text-sm text-slate-500 dark:text-slate-300">
              <span>{dayjs(Number(article.create_time)).format('YYYY-MM-DD HH:mm')}</span>
              <span className="rounded-full bg-white/60 px-3 py-1 dark:bg-white/10">{t('article:views')} {article.view || 0}</span>
              <span className="rounded-full bg-white/60 px-3 py-1 dark:bg-white/10">{t('article:comments')} {article.comment || 0}</span>
              {article.cateList?.map((c: any) => (
                <Link key={c.id} href={`/cate/${c.id}`} className="rounded-full bg-pink-100 px-3 py-1 text-pink-600 transition hover:bg-pink-200 dark:bg-pink-500/20 dark:text-pink-100">{c.name}</Link>
              ))}
            </div>
          </div>
        </div>
      </header>

      <div className="article-shell">
        <aside className="article-left">
          <ArticleToc headings={headings} variant="desktop" />
        </aside>

        <main className="article-main">
          <ArticleToc headings={headings} variant="mobile" />

          {article.tagList?.length > 0 && (
            <div className="mb-6 flex flex-wrap gap-2">
              {article.tagList.map((tag: any) => (
                <Link key={tag.id} href={`/tag/${tag.id}`} className="rounded-full bg-white/65 px-3 py-1 text-xs font-semibold text-pink-600 transition hover:bg-pink-100 dark:bg-white/10 dark:text-pink-100">{tag.name}</Link>
              ))}
            </div>
          )}

          {article.video_url && (
            <div className="aspect-video mb-6 overflow-hidden rounded-[28px] shadow-xl">
              <iframe src={article.video_url.replace('watch?v=', 'embed/')} className="h-full w-full" allowFullScreen />
            </div>
          )}

          <div className="glass-panel rounded-[32px] p-6 md:p-9">
            <div className="markdown-body" dangerouslySetInnerHTML={{ __html: html }} />
            <MarkdownEnhancer />
          </div>
          <CommentBox articleId={article.id} />
        </main>

        <aside className="article-right">
          <div className="article-right-stack">
            {cates.length > 0 && (
              <div className="glass-panel rounded-[28px] p-4">
                <h4 className="mb-3 text-sm font-black text-slate-700 dark:text-white">{t('article:category')}</h4>
                <div className="space-y-1.5">
                  {cates.filter((c: any) => c.type === 'cate').slice(0, 6).map((c: any) => (
                    <Link key={c.id} href={`/cate/${c.id}`}
                      className="flex items-center justify-between rounded-xl px-3 py-2 text-sm text-slate-600 transition hover:bg-pink-50 dark:text-slate-300 dark:hover:bg-white/10">
                      <span>{c.icon || '◆'} {c.name}</span>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {tags.length > 0 && (
              <div className="glass-panel rounded-[28px] p-4">
                <h4 className="mb-3 text-sm font-black text-slate-700 dark:text-white">{t('article:tags')}</h4>
                <div className="flex flex-wrap gap-1.5">
                  {tags.slice(0, 12).map((tag: any) => (
                    <Link key={tag.id} href={`/tag/${tag.id}`}
                      className="rounded-full bg-pink-50 px-2.5 py-1 text-xs font-semibold text-pink-600 transition hover:bg-pink-100 dark:bg-white/10 dark:text-pink-100">
                      {tag.name}
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {pinnedArticles.length > 0 && (
              <div className="glass-panel rounded-[28px] p-4">
                <h4 className="mb-3 text-sm font-black text-slate-700 dark:text-white">{t('article:pinnedPosts')}</h4>
                <div className="space-y-2">
                  {pinnedArticles.map((a: any) => (
                    <Link key={a.id} href={`/article/${a.id}`}
                      className="group block rounded-xl px-3 py-2 transition hover:bg-pink-50 dark:hover:bg-white/10">
                      <div className="line-clamp-2 text-sm font-semibold text-slate-700 group-hover:text-pink-600 dark:text-slate-200">{a.title}</div>
                      <div className="mt-0.5 text-xs text-slate-400">{dayjs(Number(a.create_time)).format('MM-DD')}</div>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {hotArticles.length > 0 && (
              <div className="glass-panel rounded-[28px] p-4">
                <h4 className="mb-3 text-sm font-black text-slate-700 dark:text-white">{t('article:hotPosts')}</h4>
                <div className="space-y-2">
                  {hotArticles.map((a: any, index: number) => (
                    <Link key={a.id} href={`/article/${a.id}`}
                      className="group flex items-start gap-3 rounded-xl px-3 py-2 transition hover:bg-pink-50 dark:hover:bg-white/10">
                      <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-pink-100 text-xs font-black text-pink-600 dark:bg-pink-500/20 dark:text-pink-100">
                        {index + 1}
                      </span>
                      <div className="min-w-0">
                        <div className="line-clamp-2 text-sm font-semibold text-slate-700 group-hover:text-pink-600 dark:text-slate-200">{a.title}</div>
                        <div className="mt-0.5 text-xs text-slate-400">{a.view || 0} {t('article:views')}</div>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>
    </article>
  );
}
