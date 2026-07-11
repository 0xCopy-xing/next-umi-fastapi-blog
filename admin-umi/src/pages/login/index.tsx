import { useState } from 'react';
import { Form, Input, Button, Card, message } from 'antd';
import { UserOutlined, LockOutlined } from '@ant-design/icons';
import { useNavigate } from '@/utils/router';
import { useTranslation } from 'react-i18next';
import { login } from '../../api/auth';
import LanguageSwitcher from '../../components/LanguageSwitcher';

type LoginPageProps = {
  onLogin?: (token: string) => void;
};

export default function LoginPage({ onLogin }: LoginPageProps) {
  const { t } = useTranslation(['login']);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const onFinish = async (values: any) => {
    setLoading(true);
    try {
      const res: any = await login(values.username, values.password);
      localStorage.setItem('hzj_admin_token', res.data.token);
      onLogin?.(res.data.token);
      message.success(t('login:loginSuccess'));
      navigate('/');
    } catch (err: any) {
      message.error(err?.message || t('login:errorAuth'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-language">
        <LanguageSwitcher />
      </div>
      <Card className="login-card" styles={{ body: { padding: 32 } }}>
        <div className="login-masthead" aria-hidden="true">
          <span>SHINBUN</span>
          <em>ARCHIVE MANAGEMENT / VOL. 01</em>
        </div>
        <h1 className="login-title">
          <strong>{t('login:title')}</strong>
          <span>{t('login:subtitle')}</span>
        </h1>
        <Form onFinish={onFinish} size="large" layout="vertical">
          <Form.Item name="username" label={t('login:username')} rules={[{ required: true, message: t('login:errorRequired') }]}>
            <Input autoComplete="username" prefix={<UserOutlined />} placeholder={t('login:username')} />
          </Form.Item>
          <Form.Item name="password" label={t('login:password')} rules={[{ required: true, message: t('login:errorRequired') }]}>
            <Input.Password autoComplete="current-password" prefix={<LockOutlined />} placeholder={t('login:password')} />
          </Form.Item>
          <Button type="primary" htmlType="submit" loading={loading} block>
            {loading ? t('login:loggingIn') : t('login:login')}
          </Button>
        </Form>
      </Card>
    </div>
  );
}
