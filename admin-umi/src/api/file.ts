import api, { API_ORIGIN } from './index';

export const resolveFileUrl = (url?: string) => {
  if (!url) return '';
  if (/^(https?:|data:|blob:)/i.test(url)) return url;
  if (url.startsWith('/uploads')) return `${API_ORIGIN}${url}`;
  return url;
};

export const listFiles = (dir = 'image') => api.get('/file/list', { params: { dir } });

export const getFileDirs = () => api.get('/file/dirs');

export const uploadFiles = (files: File[], dir = 'image') => {
  const formData = new FormData();
  files.forEach((file) => formData.append('files', file));
  formData.append('dir', dir);
  return api.post('/file', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 30000,
  });
};
