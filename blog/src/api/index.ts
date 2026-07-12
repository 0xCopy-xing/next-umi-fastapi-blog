const PUBLIC_API_ORIGIN = process.env.NEXT_PUBLIC_API_ORIGIN || 'http://127.0.0.1:9105';
const SERVER_API_ORIGIN = process.env.API_INTERNAL_ORIGIN || PUBLIC_API_ORIGIN;
const API = `${SERVER_API_ORIGIN}/api`;

async function fetchAPI(path: string, options?: RequestInit) {
  const url = `${API}${path}`;

  try {
    const res = await fetch(url, {
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(8_000),
      ...options,
    });

    if (!res.ok) {
      throw new Error(`API request failed with status ${res.status}`);
    }

    return await res.json();
  } catch (error) {
    // Keep server-rendered pages available while the API is starting or offline.
    console.error(`[api] ${url}`, error);
    return {
      code: 503,
      data: null,
      message: 'API service is unavailable',
    };
  }
}

export default fetchAPI;

// 変更頻度が低い設定データは少し長めにキャッシュします。
const STALE = { next: { revalidate: 300 } } as const;
// 記事一覧などのリストデータは短くキャッシュします。
const FRESH = { next: { revalidate: 60 } } as const;
// 詳細や固定表示のような即時性が必要なデータはキャッシュしません。
const LIVE = { cache: 'no-store' as const };

export const getArticles = (page = 1) => fetchAPI(`/article?page=${page}&size=10`, FRESH);
export const getArticle = (id: number) => fetchAPI(`/article/${id}`, LIVE);
export const getCates = (type?: string) => fetchAPI(`/cate${type ? `?type=${type}` : ''}`, STALE);
export const getCateArticleCount = () => fetchAPI('/cate/article/count', STALE);
export const getTags = () => fetchAPI('/tag/article/count', STALE);
export const getBanners = () => fetchAPI('/banner', STALE);
export const getWebConfig = (name = 'web') => fetchAPI(`/web_config/name/${name}`, LIVE);
export const getArticlesByCate = (id: number, page = 1) => fetchAPI(`/article/cate/${id}?page=${page}&size=10`, FRESH);
export const getArticlesByTag = (id: number, page = 1) => fetchAPI(`/article/tag/${id}?page=${page}&size=20`, FRESH);
export const getQuickList = (page = 1) => fetchAPI(`/article/quick?page=${page}&size=20`, FRESH);
export const getHotArticles = () => fetchAPI('/article/hot', FRESH);
export const getPinnedArticles = () => fetchAPI('/article/pinned', LIVE);

export const isPublicArticle = (article: any) =>
  article?.isDraft !== 1 &&
  article?.is_draft !== 1 &&
  article?.status !== 'hide' &&
  article?.isDel !== 1 &&
  article?.is_del !== 1;
