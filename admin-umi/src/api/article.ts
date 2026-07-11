import api from './index';

export const getArticleList = (params?: any) => api.get('/article', { params });
export const getArticle = (id: number, params?: any) => api.get(`/article/${id}`, { params });
export const createArticle = (data: any) => api.post('/article', data);
export const updateArticle = (data: any) => api.patch('/article', data);
export const deleteArticle = (id: number) => api.delete(`/article/${id}`);
export const batchDeleteArticles = (ids: number[]) => api.post('/article/batch-delete', { ids });
export const setArticlePinned = (id: number, pinned: boolean) => api.patch(`/article/${id}/pinned`, { pinned });
export const getQuickList = (params?: any) => api.get('/article/quick', { params });
export const getArticleStats = (range = 'month') => api.get('/article/stats', { params: { range } });
