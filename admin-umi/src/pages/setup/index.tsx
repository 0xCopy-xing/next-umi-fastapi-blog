import { useEffect, useState } from 'react';
import { Card, Form, Input, Button, message, Tabs, Select } from 'antd';
import { MinusCircleOutlined, PlusOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { getConfig, updateConfig } from '../../api/config';
import { changePassword } from '../../api/auth';
import ImagePicker from '../../components/ImagePicker';
import { CUSTOM_PLATFORM, SOCIAL_PLATFORMS, detectSocialPlatform, getSocialPlatform } from '../../config/socialPlatforms';

const MAX_PROFILE_LINKS = 8;

const platformOptions = [
  ...SOCIAL_PLATFORMS,
  CUSTOM_PLATFORM,
];

const makePlatformOptions = (t: any) => platformOptions.map((platform) => ({
  value: platform.key,
  label: (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
      <img src={platform.icon} alt="" style={{ width: 18, height: 18 }} />
      <span>{platform.key === CUSTOM_PLATFORM.key ? t('setup:platformCustom') : platform.label}</span>
    </span>
  ),
}));

export default function SetupPage() {
  const { t } = useTranslation(['setup', 'common']);
  const [webForm] = Form.useForm();
  const [userForm] = Form.useForm();
  const [passwordForm] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const platformSelectOptions = makePlatformOptions(t);

  useEffect(() => {
    getConfig('web').then((res: any) => {
      if (res.data?.value) webForm.setFieldsValue(res.data.value);
    });
    getConfig('user').then((res: any) => {
      if (res.data?.value) {
        const value = res.data.value;
        const links = (value.links || []).map((item: any) => {
          const platform = getSocialPlatform(item.platform) || detectSocialPlatform(`${item.name || ''} ${item.url || ''}`);
          return {
            ...item,
            platform: platform?.key || item.platform || CUSTOM_PLATFORM.key,
            icon: item.icon || platform?.icon || CUSTOM_PLATFORM.icon,
          };
        });
        userForm.setFieldsValue({ ...value, links });
      }
    });
  }, [userForm, webForm]);

  const saveWeb = async () => {
    setLoading(true);
    try {
      const values = await webForm.validateFields();
      await updateConfig('web', values);
      window.dispatchEvent(new CustomEvent('admin:web-config-updated', { detail: values }));
      message.success(t('common:success'));
    } finally {
      setLoading(false);
    }
  };

  const saveUser = async () => {
    setLoading(true);
    try {
      const values = await userForm.validateFields();
      const links = (values.links || [])
        .filter((item: any) => item?.name || item?.url)
        .map((item: any) => {
          const platform = getSocialPlatform(item.platform);
          return {
            ...item,
            platform: item.platform || CUSTOM_PLATFORM.key,
            icon: item.icon || platform?.icon || CUSTOM_PLATFORM.icon,
          };
        })
        .slice(0, MAX_PROFILE_LINKS);
      const payload = { ...values, links };
      await updateConfig('user', payload);
      window.dispatchEvent(new CustomEvent('admin:user-config-updated', { detail: payload }));
      message.success(t('common:success'));
    } finally {
      setLoading(false);
    }
  };

  const savePassword = async () => {
    setLoading(true);
    try {
      const values = await passwordForm.validateFields();
      if (values.newPassword !== values.confirmPassword) {
        message.error(t('setup:passwordMismatch'));
        return;
      }
      await changePassword(values.currentPassword, values.newPassword);
      passwordForm.resetFields();
      message.success(t('setup:passwordChanged'));
    } finally {
      setLoading(false);
    }
  };

  const handlePlatformChange = (fieldName: number, platformKey: string) => {
    const platform = getSocialPlatform(platformKey);
    userForm.setFieldValue(['links', fieldName, 'platform'], platformKey);
    userForm.setFieldValue(['links', fieldName, 'icon'], platform?.icon || CUSTOM_PLATFORM.icon);
    if (platform) {
      userForm.setFieldValue(['links', fieldName, 'name'], platform.label);
    }
  };

  const items = [
    {
      key: 'web',
      label: t('setup:webConfig'),
      children: (
        <Form form={webForm} layout="vertical" style={{ maxWidth: 720 }}>
          <Form.Item name="title" label={t('setup:siteName')}><Input /></Form.Item>
          <Form.Item name="logo" label={t('setup:siteLogo')}>
            <ImagePicker
              dir="logo"
              placeholder={t('setup:siteLogo')}
              cropAspect={1}
              cropTitle={t('setup:cropLogoTitle')}
              cropDescription={t('setup:cropLogoDesc')}
            />
          </Form.Item>
          <Form.Item name="subhead" label={t('setup:subtitle')}><Input /></Form.Item>
          <Form.Item name="footer" label={t('setup:footer')}>
            <Input.TextArea rows={7} placeholder={t('setup:footerPlaceholder')} />
          </Form.Item>
          <Button type="primary" onClick={saveWeb} loading={loading}>{t('setup:save')}</Button>
        </Form>
      )
    },
    {
      key: 'account',
      label: t('setup:account'),
      children: (
        <Form form={userForm} layout="vertical" style={{ maxWidth: 720 }}>
          <Form.Item name="name" label={t('setup:name')}><Input /></Form.Item>
          <Form.Item name="avatar" label={t('setup:avatar')}>
            <ImagePicker
              dir="avatar"
              placeholder={t('setup:avatar')}
              cropAspect={1}
              cropTitle={t('setup:cropAvatarTitle')}
              cropDescription={t('setup:cropAvatarDesc')}
            />
          </Form.Item>
          <Form.Item name="email" label={t('setup:email')}><Input /></Form.Item>
          <Form.Item name="info" label={t('setup:bio')}><Input.TextArea rows={4} /></Form.Item>
          <Form.List name="links">
            {(fields, { add, remove }) => (
              <Form.Item label={t('setup:externalLinks')}>
                <div style={{ display: 'grid', gap: 10 }}>
                  {fields.map((field) => (
                    <div
                      key={field.key}
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '180px minmax(180px, 1fr) 40px',
                        gap: 8,
                        alignItems: 'start',
                        border: '1px solid rgba(170,150,218,.22)',
                        borderRadius: 14,
                        background: 'rgba(250,247,255,.56)',
                        padding: 10,
                      }}
                    >
                      <Form.Item
                        name={[field.name, 'platform']}
                        rules={[{ required: true, message: t('setup:platformRequired') }]}
                        style={{ marginBottom: 0 }}
                      >
                        <Select
                          placeholder={t('setup:platformPlaceholder')}
                          options={platformSelectOptions}
                          virtual={false}
                          listHeight={420}
                          onChange={(value) => handlePlatformChange(field.name, value)}
                        />
                      </Form.Item>
                      <Form.Item
                        name={[field.name, 'name']}
                        rules={[{ required: true, message: t('setup:linkNameRequired') }]}
                        style={{ marginBottom: 0 }}
                      >
                        <Input placeholder={t('setup:linkNamePlaceholder')} />
                      </Form.Item>
                      <Button
                        type="text"
                        danger
                        icon={<MinusCircleOutlined />}
                        aria-label={t('setup:removeLink')}
                        onClick={() => remove(field.name)}
                      />
                      <Form.Item name={[field.name, 'icon']} hidden>
                        <Input />
                      </Form.Item>
                      <Form.Item
                        name={[field.name, 'url']}
                        rules={[{ required: true, message: t('setup:linkUrlRequired') }]}
                        style={{ gridColumn: '1 / 3', marginBottom: 0 }}
                      >
                        <Input placeholder="https://..." />
                      </Form.Item>
                    </div>
                  ))}
                  <Button
                    type="dashed"
                    icon={<PlusOutlined />}
                    onClick={() => add({ platform: CUSTOM_PLATFORM.key, icon: CUSTOM_PLATFORM.icon })}
                    disabled={fields.length >= MAX_PROFILE_LINKS}
                    block
                  >
                    {t('setup:addLink', { count: MAX_PROFILE_LINKS })}
                  </Button>
                </div>
              </Form.Item>
            )}
          </Form.List>
          <Button type="primary" onClick={saveUser} loading={loading}>{t('setup:save')}</Button>
        </Form>
      )
    },
    {
      key: 'security',
      label: t('setup:security'),
      children: (
        <Form form={passwordForm} layout="vertical" style={{ maxWidth: 520 }}>
          <Form.Item
            name="currentPassword"
            label={t('setup:currentPassword')}
            rules={[{ required: true, message: t('setup:currentPasswordRequired') }]}
          >
            <Input.Password autoComplete="current-password" />
          </Form.Item>
          <Form.Item
            name="newPassword"
            label={t('setup:newPassword')}
            rules={[{ required: true, min: 12, message: t('setup:newPasswordRequired') }]}
          >
            <Input.Password autoComplete="new-password" />
          </Form.Item>
          <Form.Item
            name="confirmPassword"
            label={t('setup:confirmPassword')}
            dependencies={['newPassword']}
            rules={[{ required: true, message: t('setup:confirmPasswordRequired') }]}
          >
            <Input.Password autoComplete="new-password" />
          </Form.Item>
          <Button type="primary" onClick={savePassword} loading={loading}>
            {t('setup:changePassword')}
          </Button>
        </Form>
      ),
    },
  ];

  return (
    <div>
      <h2 style={{ marginBottom: 24, color: '#2c3531' }}>{t('setup:title')}</h2>
      <Card><Tabs items={items} /></Card>
    </div>
  );
}
