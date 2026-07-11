import api from './index';

export const getCateList = (pattern = 'list') => api.get('/cate', { params: { pattern } });
export const getCate = (id: number) => api.get(`/cate/${id}`);
export const createCate = (data: any) => api.post('/cate', data);
export const updateCate = (data: any) => api.patch('/cate', data);
export const deleteCate = (id: number) => api.delete(`/cate/${id}`);
export const getCateArticleCount = () => api.get('/cate/article/count');
