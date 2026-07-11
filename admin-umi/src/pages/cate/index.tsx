import { useEffect, useState } from 'react';
import { Table, Button, Modal, Form, Input, message, Popconfirm, Space } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { getCateList, createCate, updateCate, deleteCate } from '../../api/cate';

export default function CatePage() {
  const { t } = useTranslation(['cate', 'common']);
  const [list, setList] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [editItem, setEditItem] = useState<any>(null);
  const [form] = Form.useForm();

  const load = async () => {
    const res: any = await getCateList('list');
    setList((res.data?.result || []).filter((item: any) => item.type === 'cate'));
  };
  useEffect(() => { load(); }, []);

  const openCreate = () => {
    setEditItem(null);
    form.resetFields();
    setOpen(true);
  };

  const openEdit = (item: any) => {
    setEditItem(item);
    form.setFieldsValue(item);
    setOpen(true);
  };

  const handleOk = async () => {
    const values = await form.validateFields();
    if (editItem) {
      await updateCate({ id: editItem.id, ...values });
      message.success(t('common:success'));
    } else {
      await createCate({ ...values, type: 'cate' });
      message.success(t('common:success'));
    }
    setOpen(false);
    load();
  };

  const handleDelete = async (id: number) => {
    await deleteCate(id);
    message.success(t('common:success'));
    load();
  };

  const columns = [
    { title: 'ID', dataIndex: 'id', width: 70 },
    { title: t('cate:name'), dataIndex: 'name', render: (value: string) => value || '-' },
    { title: t('cate:icon'), dataIndex: 'icon', width: 80, render: (value: string) => <span style={{ fontSize: 20 }}>{value || '◇'}</span> },
    { title: t('cate:mark'), dataIndex: 'mark', width: 120 },
    { title: t('cate:articleCount'), dataIndex: 'articleCount', width: 90 },
    {
      title: t('common:actions'), width: 120,
      render: (_: any, record: any) => (
        <Space>
          <Button size="small" icon={<EditOutlined />} onClick={() => openEdit(record)} />
          <Popconfirm title={t('common:confirmDelete')} onConfirm={() => handleDelete(record.id)}>
            <Button size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2 style={{ margin: 0, color: '#2c3531' }}>{t('cate:title')}</h2>
        <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>{t('cate:create')}</Button>
      </div>
      <Table dataSource={list} columns={columns} rowKey="id" pagination={false} />
      <Modal
        title={editItem ? t('cate:edit') : t('cate:create')}
        open={open}
        onOk={handleOk}
        onCancel={() => setOpen(false)}
        okText={t('common:confirm')}
        cancelText={t('common:cancel')}
      >
        <Form form={form} layout="vertical">
          <Form.Item name="name" label={t('cate:name')} rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="icon" label={t('cate:icon')}><Input placeholder="◆" /></Form.Item>
          <Form.Item name="mark" label={t('cate:mark')}><Input placeholder="tech" /></Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
