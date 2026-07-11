import { useEffect, useState } from 'react';
import { Table, Button, Input, Popconfirm, message, Space } from 'antd';
import { PlusOutlined, DeleteOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { getTagList, createTag, deleteTag } from '../../api/tag';

export default function TagPage() {
  const { t } = useTranslation(['tag', 'common']);
  const [list, setList] = useState<any[]>([]);
  const [newName, setNewName] = useState('');

  const load = async () => {
    const res: any = await getTagList();
    setList(res.data || []);
  };
  useEffect(() => { load(); }, []);

  const handleCreate = async () => {
    if (!newName.trim()) return;
    await createTag(newName.trim());
    setNewName('');
    message.success(t('common:success'));
    load();
  };

  const handleDelete = async (id: number) => {
    await deleteTag(id);
    message.success(t('common:success'));
    load();
  };

  const columns = [
    { title: 'ID', dataIndex: 'id', width: 80 },
    { title: t('tag:name'), dataIndex: 'name' },
    {
      title: t('common:actions'), width: 100,
      render: (_: any, record: any) => (
        <Popconfirm title={t('common:confirmDelete')} onConfirm={() => handleDelete(record.id)}>
          <Button size="small" danger icon={<DeleteOutlined />} />
        </Popconfirm>
      )
    },
  ];

  return (
    <div>
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2 style={{ margin: 0, color: '#2c3531' }}>{t('tag:title')}</h2>
        <Space>
          <Input value={newName} onChange={event => setNewName(event.target.value)}
            placeholder={t('tag:placeholder')} onPressEnter={handleCreate} style={{ width: 200 }} />
          <Button type="primary" icon={<PlusOutlined />} onClick={handleCreate}>{t('tag:add')}</Button>
        </Space>
      </div>
      <Table dataSource={list} columns={columns} rowKey="id" pagination={false} />
    </div>
  );
}
