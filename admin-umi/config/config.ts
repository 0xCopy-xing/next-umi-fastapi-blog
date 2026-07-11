import { defineConfig } from 'umi';

export default defineConfig({
  history: { type: 'browser' },
  esbuildMinifyIIFE: true,
  npmClient: 'npm',
  routes: [
    { path: '/login', component: '@/pages/login' },
    {
      path: '/',
      component: '@/components/AdminLayout',
      routes: [
        { path: '/', component: '@/pages/dashboard' },
        { path: '/compose', component: '@/pages/compose' },
        { path: '/article', component: '@/pages/article' },
        { path: '/draft', component: '@/pages/draft' },
        { path: '/cate', component: '@/pages/cate' },
        { path: '/tag', component: '@/pages/tag' },
        { path: '/banner', component: '@/pages/banner' },
        { path: '/api-token', component: '@/pages/api-token' },
        { path: '/setup', component: '@/pages/setup' },
        { path: '/file', component: '@/pages/file' }
      ]
    },
    { path: '*', redirect: '/' }
  ]
});
