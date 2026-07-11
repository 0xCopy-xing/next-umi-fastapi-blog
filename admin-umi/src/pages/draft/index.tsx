import { useEffect, useState } from 'react';
import { Button, Card, Input, message, Popconfirm, Space, Table, Tag } from 'antd';
import { DeleteOutlined, EditOutlined, PlusOutlined, ReloadOutlined, SearchOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { useNavigate } from '@/utils/router';
import { useTranslation } from 'react-i18next';
import { deleteArticle, getArticleList } from '../../api/article';

const stripText = (value = '') => value
  .replace(/```[\s\S]*?```/g, '')
  .replace(/!\[[^\]]*]\([^)]*\)/g, '')
  .replace(/\[([^\]]+)]\([^)]*\)/g, '$1')
  .replace(/[#>*_~`|-]/g, '')
  .replace(/\s+/g, ' ')
  .trim();

export default function DraftPage() {
  const { t } = useTranslation(['article', 'common']);
  const navigate = useNavigate();
  const [list, setList] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [keyword, setKeyword] = useState('');

  const load = async (currentPage = page, nextKeyword = keyword) => {
    setLoading(true);
    try {
      const res: any = await getArticleList({
        page: currentPage,
        size: 10,
        manage: true,
        isDraft: 1,
        type: 'post',
        ...(nextKeyword.trim() ? { keyword: nextKeyword.trim() } : {}),
      });
      setList(res.data?.result || []);
      setTotal(res.data?.total || 0);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(1);
  }, []);

  const handleSearch = () => {
    setPage(1);
    load(1);
  };

  const handleDelete = async (id: number) => {
    await deleteArticle(id);
    message.success(t('article:draftDeleted'));
    load();
  };

  const columns = [
    { title: 'ID', dataIndex: 'id', width: 76 },
    {
      title: t('article:draftTitle'),
      dataIndex: 'title',
      ellipsis: true,
      render: (value: string) => value || t('article:untitledDraft'),
    },
    {
      title: t('article:description'),
      dataIndex: 'content',
      ellipsis: true,
      render: (_: string, row: any) => stripText(row.description || row.content).slice(0, 96) || t('article:noBody'),
    },
    {
      title: t('article:status'),
      width: 100,
      render: () => <Tag color="gold">{t('article:draft')}</Tag>,
    },
    {
      title: t('article:savedTime'),
      dataIndex: 'create_time',
      width: 170,
      render: (value: string, row: any) => {
        const timestamp = Number(value || row.createTime);
        return timestamp ? dayjs(timestamp).format('YYYY-MM-DD HH:mm') : '-';
      },
    },
    {
      title: t('common:actions'),
      width: 150,
      render: (_: any, row: any) => (
        <Space>
          <Button size="small" icon={<EditOutlined />} onClick={() => navigate(`/compose?id=${row.id}`)}>
            {t('common:edit')}
          </Button>
          <Popconfirm title={t('article:confirmDeleteDraft')} okText={t('common:delete')} cancelText={t('common:cancel')} onConfirm={() => handleDelete(row.id)}>
            <Button size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <Card
      className="dashboard-card"
      title={t('article:draftBox')}
      extra={
        <Space>
          <Button icon={<ReloadOutlined />} onClick={() => load()}>{t('common:refresh')}</Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate('/compose')}>{t('article:writePost')}</Button>
        </Space>
      }
    >
      <div style={{ marginBottom: 16, display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
        <Input
          placeholder={t('article:searchDraft')}
          prefix={<SearchOutlined />}
          value={keyword}
          onChange={(event) => setKeyword(event.target.value)}
          onPressEnter={handleSearch}
          style={{ width: 300 }}
          allowClear
        />
        <Button type="primary" icon={<SearchOutlined />} onClick={handleSearch}>{t('common:search')}</Button>
        <Button
          icon={<ReloadOutlined />}
          onClick={() => {
            setKeyword('');
            setPage(1);
            load(1, '');
          }}
        >
          {t('common:reset')}
        </Button>
      </div>
      <Table
        dataSource={list}
        columns={columns}
        rowKey="id"
        loading={loading}
        scroll={{ x: 900 }}
        pagination={{
          current: page,
          total,
          pageSize: 10,
          onChange: (nextPage) => {
            setPage(nextPage);
            load(nextPage);
          },
        }}
      />
    </Card>
  );
}
