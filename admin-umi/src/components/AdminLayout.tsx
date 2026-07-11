import LanguageSwitcher from './LanguageSwitcher';
import { Navigate, Outlet, useLocation, useNavigate } from '@/utils/router';
import { useTranslation } from 'react-i18next';
import { Layout, Menu, Button, Avatar, Tooltip, Drawer } from 'antd';
import {
  DashboardOutlined, FileTextOutlined, TagsOutlined, FolderOutlined,
  ApiOutlined, NotificationOutlined,
  SettingOutlined, LogoutOutlined, HomeOutlined, FileOutlined, MenuFoldOutlined,
  MenuOutlined, MenuUnfoldOutlined, EditOutlined,
} from '@ant-design/icons';
import { useEffect, useMemo, useState } from 'react';
import { getMe } from '../api/auth';
import { getConfig } from '../api/config';
import { resolveFileUrl } from '../api/file';

const { Sider, Content, Header } = Layout;
const BLOG_ORIGIN = process.env.UMI_APP_BLOG_ORIGIN || 'http://localhost:9102';

type AdminLayoutProps = {
  onLogout?: () => void;
};

export default function AdminLayout({ onLogout }: AdminLayoutProps) {
  const { t } = useTranslation('layout');
  const navigate = useNavigate();
  const location = useLocation();
  const [token, setToken] = useState(() => {
    return typeof window !== 'undefined' ? localStorage.getItem('hzj_admin_token') : '';
  });
  const [user, setUser] = useState<any>(null);
  const [profileConfig, setProfileConfig] = useState<any>(null);
  const [webConfig, setWebConfig] = useState<any>(null);
  const [collapsed, setCollapsed] = useState(() => {
    return localStorage.getItem('admin_sidebar_collapsed') === 'true';
  });
  const [isMobile, setIsMobile] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const menuItems = useMemo(() => [
    { key: '/', icon: <DashboardOutlined />, label: t('dashboard') },
    { key: '/compose', icon: <EditOutlined />, label: t('compose', { defaultValue: 'Compose' }) },
    {
      key: 'content', icon: <FileTextOutlined />, label: t('contentManagement'),
      children: [
        { key: '/cate', icon: <FolderOutlined />, label: t('categoryManagement') },
        { key: '/article', icon: <FileTextOutlined />, label: t('articleManagement') },
        { key: '/draft', icon: <EditOutlined />, label: t('draftBox') },
        { key: '/tag', icon: <TagsOutlined />, label: t('tagManagement') },
      ],
    },
    {
      key: 'extend', icon: <NotificationOutlined />, label: t('extensions'),
      children: [
        { key: '/banner', icon: <NotificationOutlined />, label: t('themeManagement') },
        { key: '/api-token', icon: <ApiOutlined />, label: t('apiManagement') },
      ],
    },
    { key: '/setup', icon: <SettingOutlined />, label: t('systemConfig') },
    { key: '/file', icon: <FileOutlined />, label: t('fileManagement') },
  ], [t]);

  const routeTitle = useMemo(() => {
    for (const item of menuItems) {
      if (item.key === location.pathname) return item.label;
      const child = item.children?.find((entry) => entry.key === location.pathname);
      if (child) return child.label;
    }
    return t('dashboard');
  }, [location.pathname, menuItems, t]);

  useEffect(() => {
    getMe().then((res: any) => setUser(res.data)).catch(() => {});
  }, []);

  useEffect(() => {
    const syncProfileConfig = () => {
      getConfig('user').then((res: any) => {
        setProfileConfig(res.data?.value || null);
      }).catch(() => {});
    };
    const handleUserConfigUpdated = (event: Event) => {
      setProfileConfig((event as CustomEvent).detail || null);
    };

    syncProfileConfig();
    window.addEventListener('admin:user-config-updated', handleUserConfigUpdated);
    return () => window.removeEventListener('admin:user-config-updated', handleUserConfigUpdated);
  }, []);

  useEffect(() => {
    const syncWebConfig = () => {
      getConfig('web').then((res: any) => {
        setWebConfig(res.data?.value || null);
      }).catch(() => {});
    };
    const handleWebConfigUpdated = (event: Event) => {
      setWebConfig((event as CustomEvent).detail || null);
    };

    syncWebConfig();
    window.addEventListener('admin:web-config-updated', handleWebConfigUpdated);
    return () => window.removeEventListener('admin:web-config-updated', handleWebConfigUpdated);
  }, []);

  useEffect(() => {
    const media = window.matchMedia('(max-width: 768px)');
    const sync = () => setIsMobile(media.matches);
    sync();
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, []);

  const selectedKeys = useMemo(() => [location.pathname], [location.pathname]);
  const profileAvatar = resolveFileUrl(profileConfig?.avatar || user?.avatar);
  const brandLogo = resolveFileUrl(webConfig?.logo);
  const profileName = profileConfig?.name || user?.name || 'Admin';

  const handleCollapse = (next: boolean) => {
    setCollapsed(next);
    localStorage.setItem('admin_sidebar_collapsed', String(next));
  };

  const handleMenuClick = ({ key }: { key: string }) => {
    navigate(key);
    setMobileOpen(false);
  };

  const logout = () => {
    localStorage.removeItem('hzj_admin_token');
    setToken('');
    onLogout?.();
    navigate('/login');
  };

  if (!token) return <Navigate to="/login" />;

  return (
    <Layout className="admin-shell">
        <Sider
          collapsible
          collapsed={collapsed}
          onCollapse={handleCollapse}
          collapsedWidth={64}
          trigger={null}
          width={216}
          theme="light"
          className="admin-sider"
        >
          <div className="admin-brand">
            <div className="admin-brand-mark has-logo">
              {brandLogo ? <img src={brandLogo} alt="" /> : <span aria-hidden="true">焦</span>}
            </div>
            {!collapsed && (
              <div>
                <strong>{t('cosineAdmin')}</strong>
                <span>{t('adminSubtitle')}</span>
              </div>
            )}
          </div>
          <Menu
            mode="inline"
            inlineCollapsed={collapsed}
            defaultOpenKeys={['content', 'extend']}
            selectedKeys={selectedKeys}
            items={menuItems}
            onClick={handleMenuClick}
            className="admin-menu"
          />
          <button
            type="button"
            className="admin-sider-trigger"
            aria-label={t('toggleNavigation', { defaultValue: '切换导航' })}
            onClick={() => handleCollapse(!collapsed)}
          >
            {collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
          </button>
        </Sider>

      <Layout className="admin-main-layout">
        <Header className="admin-header">
          <div className="admin-header-left">
            <Button
              type="text"
              className="admin-icon-btn"
              aria-label={t('toggleNavigation', { defaultValue: '切换导航' })}
              icon={isMobile ? <MenuOutlined /> : <MenuUnfoldOutlined />}
              onClick={() => isMobile ? setMobileOpen(true) : handleCollapse(!collapsed)}
            />
            <div className="admin-route-heading">
              <span className="admin-eyebrow">SHINBUN / EDITORIAL DESK</span>
              <h1>{routeTitle}</h1>
            </div>
          </div>

          <div className="admin-header-actions">
            <LanguageSwitcher />

            <Tooltip title={t('frontend')}>
              <a href={BLOG_ORIGIN} target="_blank" className="admin-front-link" aria-label={t('frontend')}>
                <HomeOutlined />
                <span>{t('frontend')}</span>
              </a>
            </Tooltip>
            <div className="admin-user">
              <Avatar src={profileAvatar} size={38}>
                {profileName?.[0] || 'A'}
              </Avatar>
              <span>{profileName}</span>
            </div>
            <Tooltip title={t('logout')}>
              <Button type="text" className="admin-icon-btn" aria-label={t('logout')} icon={<LogoutOutlined />} onClick={logout} />
            </Tooltip>
          </div>
        </Header>

        <Content className="admin-content">
          <Outlet />
        </Content>
      </Layout>

      <Drawer
        className="admin-mobile-drawer"
        open={mobileOpen}
        placement="left"
        width="min(86vw, 280px)"
        closeIcon={null}
        onClose={() => setMobileOpen(false)}
        styles={{ body: { padding: 0 } }}
      >
        <div className="admin-brand admin-drawer-brand">
          <div className="admin-brand-mark has-logo">
            {brandLogo ? <img src={brandLogo} alt="" /> : <span aria-hidden="true">焦</span>}
          </div>
          <div>
            <strong>{t('cosineAdmin')}</strong>
            <span>{t('adminSubtitle')}</span>
          </div>
        </div>
        <Menu
          mode="inline"
          defaultOpenKeys={['content', 'extend']}
          selectedKeys={selectedKeys}
          items={menuItems}
          onClick={handleMenuClick}
          className="admin-menu admin-drawer-menu"
        />
      </Drawer>
    </Layout>
  );
}
