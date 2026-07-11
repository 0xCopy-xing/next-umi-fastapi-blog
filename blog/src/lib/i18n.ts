import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import commonZH from '../../public/locales/zh-CN/common.json';
import commonEN from '../../public/locales/en/common.json';
import commonJA from '../../public/locales/ja/common.json';
import commonKO from '../../public/locales/ko/common.json';

import navZH from '../../public/locales/zh-CN/nav.json';
import navEN from '../../public/locales/en/nav.json';
import navJA from '../../public/locales/ja/nav.json';
import navKO from '../../public/locales/ko/nav.json';

import homeZH from '../../public/locales/zh-CN/home.json';
import homeEN from '../../public/locales/en/home.json';
import homeJA from '../../public/locales/ja/home.json';
import homeKO from '../../public/locales/ko/home.json';

import articleZH from '../../public/locales/zh-CN/article.json';
import articleEN from '../../public/locales/en/article.json';
import articleJA from '../../public/locales/ja/article.json';
import articleKO from '../../public/locales/ko/article.json';

import sidebarZH from '../../public/locales/zh-CN/sidebar.json';
import sidebarEN from '../../public/locales/en/sidebar.json';
import sidebarJA from '../../public/locales/ja/sidebar.json';
import sidebarKO from '../../public/locales/ko/sidebar.json';

const resources = {
  'zh-CN': {
    common: commonZH, nav: navZH, home: homeZH,
    article: articleZH, sidebar: sidebarZH,
  },
  en: {
    common: commonEN, nav: navEN, home: homeEN,
    article: articleEN, sidebar: sidebarEN,
  },
  ja: {
    common: commonJA, nav: navJA, home: homeJA,
    article: articleJA, sidebar: sidebarJA,
  },
  ko: {
    common: commonKO, nav: navKO, home: homeKO,
    article: articleKO, sidebar: sidebarKO,
  },
};

i18n
  .use(initReactI18next)
  .init({
    resources,
    lng: 'ja',
    fallbackLng: 'ja',
    supportedLngs: ['zh-CN', 'en', 'ja', 'ko'],
    ns: ['common', 'nav', 'home', 'article', 'sidebar'],
    defaultNS: 'common',
    interpolation: { escapeValue: false },
  });

export default i18n;
