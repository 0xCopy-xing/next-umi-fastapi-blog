import api from './index';

export const getConfig = (name: string) => api.get(`/web_config/name/${name}`);
export const updateConfig = (name: string, data: any) => api.patch(`/web_config/json/name/${name}`, { data });
