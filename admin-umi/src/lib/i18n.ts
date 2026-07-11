import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

import commonZH from '../locales/zh-CN/common.json';
import commonEN from '../locales/en/common.json';
import commonJA from '../locales/ja/common.json';
import commonKO from '../locales/ko/common.json';

import layoutZH from '../locales/zh-CN/layout.json';
import layoutEN from '../locales/en/layout.json';
import layoutJA from '../locales/ja/layout.json';
import layoutKO from '../locales/ko/layout.json';

import loginZH from '../locales/zh-CN/login.json';
import loginEN from '../locales/en/login.json';
import loginJA from '../locales/ja/login.json';
import loginKO from '../locales/ko/login.json';

import dashboardZH from '../locales/zh-CN/dashboard.json';
import dashboardEN from '../locales/en/dashboard.json';
import dashboardJA from '../locales/ja/dashboard.json';
import dashboardKO from '../locales/ko/dashboard.json';

import articleZH from '../locales/zh-CN/article.json';
import articleEN from '../locales/en/article.json';
import articleJA from '../locales/ja/article.json';
import articleKO from '../locales/ko/article.json';

import cateZH from '../locales/zh-CN/cate.json';
import cateEN from '../locales/en/cate.json';
import cateJA from '../locales/ja/cate.json';
import cateKO from '../locales/ko/cate.json';

import tagZH from '../locales/zh-CN/tag.json';
import tagEN from '../locales/en/tag.json';
import tagJA from '../locales/ja/tag.json';
import tagKO from '../locales/ko/tag.json';

import bannerZH from '../locales/zh-CN/banner.json';
import bannerEN from '../locales/en/banner.json';
import bannerJA from '../locales/ja/banner.json';
import bannerKO from '../locales/ko/banner.json';

import apiTokenZH from '../locales/zh-CN/api-token.json';
import apiTokenEN from '../locales/en/api-token.json';
import apiTokenJA from '../locales/ja/api-token.json';
import apiTokenKO from '../locales/ko/api-token.json';

import setupZH from '../locales/zh-CN/setup.json';
import setupEN from '../locales/en/setup.json';
import setupJA from '../locales/ja/setup.json';
import setupKO from '../locales/ko/setup.json';

import fileZH from '../locales/zh-CN/file.json';
import fileEN from '../locales/en/file.json';
import fileJA from '../locales/ja/file.json';
import fileKO from '../locales/ko/file.json';

const resources = {
  'zh-CN': {
    common: commonZH, layout: layoutZH, login: loginZH,
    dashboard: dashboardZH, article: articleZH, cate: cateZH, tag: tagZH,
    banner: bannerZH,
    'api-token': apiTokenZH, setup: setupZH, file: fileZH,
  },
  en: {
    common: commonEN, layout: layoutEN, login: loginEN,
    dashboard: dashboardEN, article: articleEN, cate: cateEN, tag: tagEN,
    banner: bannerEN,
    'api-token': apiTokenEN, setup: setupEN, file: fileEN,
  },
  ja: {
    common: commonJA, layout: layoutJA, login: loginJA,
    dashboard: dashboardJA, article: articleJA, cate: cateJA, tag: tagJA,
    banner: bannerJA,
    'api-token': apiTokenJA, setup: setupJA, file: fileJA,
  },
  ko: {
    common: commonKO, layout: layoutKO, login: loginKO,
    dashboard: dashboardKO, article: articleKO, cate: cateKO, tag: tagKO,
    banner: bannerKO,
    'api-token': apiTokenKO, setup: setupKO, file: fileKO,
  },
};

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: 'ja',
    supportedLngs: ['zh-CN', 'en', 'ja', 'ko'],
    ns: ['common', 'layout', 'login', 'dashboard', 'article', 'cate', 'tag',
         'banner', 'api-token', 'setup', 'file'],
    defaultNS: 'common',
    interpolation: { escapeValue: false },
    detection: {
      order: ['localStorage'],
      caches: ['localStorage'],
      lookupLocalStorage: 'admin_i18n_lng',
    },
  });

export default i18n;
