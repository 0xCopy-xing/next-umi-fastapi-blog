import Link from 'next/link';
import { getQuickList } from '@/api';
import dayjs from 'dayjs';
import { renderMarkdown } from '@/lib/markdown';
import { assetUrl } from '@/lib/assets';
import LocalizedText from '@/components/LocalizedText';

export const dynamic = 'force-dynamic';

export default async function QuickPage() {
  const res = await getQuickList();
  const quicks = res?.data || [];

  return (
    <div className="mx-auto max-w-3xl">
      <div className="glass-panel mb-4 flex gap-3 rounded-[24px] p-2 text-sm">
        <Link href="/" className="rounded-full px-4 py-2 text-slate-500 transition hover:bg-white/70 hover:text-pink-600 dark:text-slate-300 dark:hover:bg-white/10"><LocalizedText ns="home" translationKey="articles" /></Link>
        <span className="rounded-full bg-gradient-to-r from-pink-400 to-sky-400 px-4 py-2 font-bold text-white shadow-lg shadow-pink-200/50"><LocalizedText ns="home" translationKey="quickPost" /></span>
      </div>
      {quicks.length === 0 && <p className="text-sm text-slate-300"><LocalizedText ns="home" translationKey="noQuick" /></p>}
      <div className="space-y-3">
        {quicks.map((quick: any, index: number) => {
          const { html } = renderMarkdown(quick.content || '');
          return (
            <Link key={quick.id} href={`/article/${quick.id}`}
              className="soft-card soft-rise group block overflow-hidden rounded-[28px] p-5 transition-all duration-300 hover:-translate-y-1"
              style={{ animationDelay: `${index * 60}ms` }}>
              <div className="flex gap-3">
                <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-pink-300 via-white to-sky-300 text-lg text-pink-500 shadow-md shadow-pink-200/50">
                  <LocalizedText ns="home" translationKey="flash" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="mb-2 flex items-center gap-2 text-sm">
                    <span className="font-black text-slate-800 dark:text-white"><LocalizedText ns="home" translationKey="quickPost" /></span>
                    <span className="text-slate-400">@memory</span>
                    <span className="text-slate-300">・</span>
                    <span className="text-slate-400">{dayjs(Number(quick.create_time)).format('MM-DD HH:mm')}</span>
                  </div>
                  <div className="markdown-body !text-sm !leading-7" dangerouslySetInnerHTML={{ __html: html }} />
                  {quick.cover && <img src={assetUrl(quick.cover)} alt="" className="mt-4 max-h-[320px] w-full rounded-[22px] object-cover shadow-lg" />}
                  {quick.video_url && (
                    <div className="mt-4 overflow-hidden rounded-[22px] bg-slate-900/10 shadow-lg">
                      <iframe src={quick.video_url.replace('watch?v=', 'embed/')} className="aspect-video w-full" allowFullScreen />
                    </div>
                  )}
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
