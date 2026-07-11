import { ConfigProvider, theme } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import enUS from 'antd/locale/en_US';
import jaJP from 'antd/locale/ja_JP';
import koKR from 'antd/locale/ko_KR';
import { Component, useEffect } from 'react';
import type { ErrorInfo, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import './lib/i18n';
import i18n from './lib/i18n';
import './index.css';
import './editorial.css';
import { getConfig } from './api/config';
import { resolveFileUrl } from './api/file';

const syncBrowserBrand = (webConfig: any) => {
  const title = webConfig?.title || 'admin';
  const icon = resolveFileUrl(webConfig?.logo) || '/favicon.svg';
  document.title = title;

  let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
  if (!link) {
    link = document.createElement('link');
    link.rel = 'icon';
    document.head.appendChild(link);
  }
  link.href = icon;
};

class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('App Error:', error, info);
  }

  render() {
    if (this.state.error) {
      return (
        <div style={{ padding: 40, maxWidth: 700, margin: '40px auto', fontFamily: 'monospace' }}>
          <h2 style={{ color: '#C66C98' }}>{i18n.t('common:appError')}</h2>
          <pre style={{ background: '#f5f5f5', padding: 16, borderRadius: 8, overflow: 'auto', fontSize: 13 }}>
            {this.state.error.message}
            {'\n\n'}
            {this.state.error.stack}
          </pre>
          <button
            onClick={() => {
              this.setState({ error: null });
              window.location.reload();
            }}
            style={{ padding: '8px 24px', marginTop: 16, cursor: 'pointer' }}
          >
            {i18n.t('common:reload')}
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

function AdminRuntime({ children }: { children: ReactNode }) {
  const { i18n: activeI18n } = useTranslation();
  const antdLocaleMap = {
    'zh-CN': zhCN,
    en: enUS,
    ja: jaJP,
    ko: koKR,
  } as const;
  const antdLocale =
    antdLocaleMap[(activeI18n.resolvedLanguage || activeI18n.language) as keyof typeof antdLocaleMap] || jaJP;

  useEffect(() => {
    getConfig('web')
      .then((res: any) => syncBrowserBrand(res.data?.value || null))
      .catch(() => syncBrowserBrand(null));

    // フロントと管理画面のロゴ・タイトルを同じ設定に保つ。
    const handleWebConfigUpdated = (event: Event) => {
      syncBrowserBrand((event as CustomEvent).detail || null);
    };
    window.addEventListener('admin:web-config-updated', handleWebConfigUpdated);
    return () => window.removeEventListener('admin:web-config-updated', handleWebConfigUpdated);
  }, []);

  return (
    <ErrorBoundary>
      <ConfigProvider
        locale={antdLocale}
        theme={{
          algorithm: theme.defaultAlgorithm,
          token: {
            colorPrimary: '#24315e',
            colorInfo: '#315b61',
            colorSuccess: '#315b48',
            colorWarning: '#a87520',
            colorError: '#b53a2d',
            colorText: '#201f1b',
            colorTextSecondary: '#706c62',
            colorBgContainer: '#f4efe3',
            colorBgLayout: 'transparent',
            borderRadius: 2,
            borderRadiusLG: 4,
            boxShadow: '6px 6px 0 rgba(36, 49, 94, .18)',
            fontFamily: '"Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif',
          },
          components: {
            Button: {
              borderRadius: 2,
              controlHeight: 40,
              fontWeight: 700,
              primaryShadow: '3px 3px 0 rgba(181, 58, 45, .28)',
            },
            Card: {
              borderRadiusLG: 3,
              headerBg: 'transparent',
            },
            Table: {
              borderColor: '#c8c0ae',
              headerBg: '#e4dccb',
              rowHoverBg: '#ece4d2',
            },
            Modal: {
              borderRadiusLG: 4,
            },
            Input: {
              borderRadius: 2,
              controlHeight: 40,
            },
            Select: {
              borderRadius: 2,
              controlHeight: 40,
            },
            Menu: {
              itemBorderRadius: 2,
              itemHeight: 40,
              itemSelectedBg: '#24315e',
              itemSelectedColor: '#f8f1df',
              itemHoverBg: '#e4dccb',
              itemHoverColor: '#201f1b',
            },
          },
        }}
      >
        {children}
      </ConfigProvider>
    </ErrorBoundary>
  );
}

export function rootContainer(container: ReactNode) {
  return <AdminRuntime>{container}</AdminRuntime>;
}
