import api from './index';

export const getTagList = () => api.post('/tag/list');
export const createTag = (name: string) => api.post('/tag', { name });
export const deleteTag = (id: number) => api.delete(`/tag/${id}`);
export const getTagCount = () => api.get('/tag/article/count');
