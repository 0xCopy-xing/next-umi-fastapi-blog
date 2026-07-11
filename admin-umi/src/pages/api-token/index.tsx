import { useEffect, useState } from 'react';
import { Alert, Button, Card, Form, Input, Modal, Popconfirm, Select, Space, Table, Tooltip, Typography, message } from 'antd';
import { PlusOutlined, DeleteOutlined, CopyOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { API_ORIGIN } from '../../api';
import { getApiTokens, createApiToken, deleteApiToken } from '../../api/extras';
import { login } from '../../api/auth';

export default function ApiTokenPage() {
  const { t } = useTranslation(['api-token', 'login', 'common']);
  const [list, setList] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [copyTarget, setCopyTarget] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [form] = Form.useForm();
  const [authForm] = Form.useForm();
  const externalBase = `${API_ORIGIN}/api/external`;

  const permissionOptions = [
    { value: 'all', label: t('api-token:permissionAll') },
    { value: 'post', label: t('api-token:permissionPost') },
    { value: 'quick', label: t('api-token:permissionQuick') },
  ];

  const permissionLabel = (value: string) => (
    permissionOptions.find((item) => item.value === value)?.label || value || '-'
  );

  const load = async () => {
    const res: any = await getApiTokens();
    setList(res.data || []);
  };
  useEffect(() => { load(); }, []);

  const handleCreate = async () => {
    const values = await form.validateFields();
    await createApiToken({ name: values.name, permissions: values.permissions || 'all' });
    message.success(t('common:success'));
    setOpen(false);
    load();
  };

  const handleDelete = async (id: number) => {
    await deleteApiToken(id);
    message.success(t('common:success'));
    load();
  };

  const handleCopyClick = (token: string) => {
    setCopyTarget(token);
    authForm.resetFields();
    setAuthOpen(true);
  };

  const handleAuthCopy = async () => {
    const values = await authForm.validateFields();
    setAuthLoading(true);
    try {
      await login(values.username, values.password);
      await navigator.clipboard.writeText(copyTarget);
      message.success(t('api-token:copySuccess'));
      setAuthOpen(false);
    } catch {
      message.error(t('login:errorAuth'));
    } finally {
      setAuthLoading(false);
    }
  };

  const columns = [
    { title: t('api-token:name'), dataIndex: 'name' },
    {
      title: t('api-token:token'), dataIndex: 'token', ellipsis: true,
      render: (token: string) => (
        <Space>
          <span style={{ fontFamily: 'monospace', fontSize: 12 }}>{token}</span>
          <Tooltip title={t('api-token:copyToken')}>
            <Button type="text" size="small" icon={<CopyOutlined />} onClick={() => handleCopyClick(token)} />
          </Tooltip>
        </Space>
      ),
    },
    { title: t('api-token:permissions'), dataIndex: 'permissions', width: 140, render: permissionLabel },
    { title: t('api-token:createTime'), dataIndex: 'create_time', width: 160 },
    { title: t('common:actions'), width: 80, render: (_: any, record: any) => (
      <Popconfirm title={t('common:confirmDelete')} onConfirm={() => handleDelete(record.id)}>
        <Button size="small" danger icon={<DeleteOutlined />} />
      </Popconfirm>
    )},
  ];

  return (
    <div>
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center' }}>
        <h2 style={{ margin: 0, color: '#2c3531' }}>{t('api-token:title')}</h2>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => { form.resetFields(); form.setFieldsValue({ permissions: 'all' }); setOpen(true); }}>{t('api-token:create')}</Button>
      </div>
      <Card className="dashboard-card" style={{ marginBottom: 16 }}>
        <Alert
          type="info"
          showIcon
          message={t('api-token:externalTitle')}
          description={t('api-token:externalDesc')}
          style={{ marginBottom: 14 }}
        />
        <Space direction="vertical" size={6} style={{ width: '100%' }}>
          <Typography.Text code>POST {externalBase}/article</Typography.Text>
          <Typography.Text code>POST {externalBase}/quick</Typography.Text>
          <Typography.Text type="secondary">{t('api-token:authHeader')}</Typography.Text>
        </Space>
      </Card>
      <Table dataSource={list} columns={columns} rowKey="id" pagination={false} />

      <Modal title={t('api-token:newToken')} open={open} onOk={handleCreate} onCancel={() => setOpen(false)}>
        <Form form={form} layout="vertical" initialValues={{ permissions: 'all' }}>
          <Form.Item name="name" label={t('api-token:name')} rules={[{ required: true, message: t('common:required') }]}><Input placeholder={t('api-token:namePlaceholder')} /></Form.Item>
          <Form.Item name="permissions" label={t('api-token:permissions')} rules={[{ required: true, message: t('common:required') }]}>
            <Select options={permissionOptions} />
          </Form.Item>
          <Alert type="warning" showIcon message={t('api-token:newTokenDesc')} />
        </Form>
      </Modal>

      <Modal
        title={t('api-token:authTitle')}
        open={authOpen}
        onOk={handleAuthCopy}
        onCancel={() => setAuthOpen(false)}
        okText={t('api-token:confirmCopy')}
        cancelText={t('common:cancel')}
        confirmLoading={authLoading}
      >
        <p style={{ marginBottom: 16, color: '#8d8395' }}>{t('api-token:authDesc')}</p>
        <Form form={authForm} layout="vertical">
          <Form.Item name="username" label={t('login:username')} rules={[{ required: true, message: t('api-token:usernameRequired') }]}>
            <Input placeholder={t('api-token:usernamePlaceholder')} />
          </Form.Item>
          <Form.Item name="password" label={t('login:password')} rules={[{ required: true, message: t('api-token:passwordRequired') }]}>
            <Input.Password placeholder={t('api-token:passwordPlaceholder')} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
