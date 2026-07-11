import api from './index';

export const getBanners = () => api.get('/banner');
export const createBanner = (d: any) => api.post('/banner', d);
export const updateBanner = (d: any) => api.patch('/banner', d);
export const deleteBanner = (id: number) => api.delete(`/banner/${id}`);

export const getApiTokens = () => api.get('/api-token');
export const createApiToken = (data: { name: string; permissions: string }) => api.post('/api-token', data);
export const deleteApiToken = (id: number) => api.delete(`/api-token/${id}`);
