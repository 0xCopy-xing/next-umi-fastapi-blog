import { useEffect, useState } from 'react';
import type { Key } from 'react';
import { Table, Button, Space, Modal, Input, Select, Tag, message, Popconfirm, Card, Upload, Segmented } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, UploadOutlined, SearchOutlined, ReloadOutlined, DeleteRowOutlined, PushpinFilled, PushpinOutlined, EyeOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { useNavigate } from '@/utils/router';
import { useTranslation } from 'react-i18next';
import { getArticleList, createArticle, deleteArticle, batchDeleteArticles, setArticlePinned } from '../../api/article';
import { parseMarkdownFile } from '../../utils/markdown';

const statusColors: Record<string, string> = {
  default: 'green',
  no_home: 'orange',
  hide: 'red',
};

type DraftView = 'all' | 'published' | 'draft';
type SortMode = 'latest' | 'total_views' | 'week_views' | 'hot' | 'pinned';

type FilterOverrides = {
  keyword?: string;
  filterType?: string;
  filterStatus?: string;
  draftView?: DraftView;
  sortMode?: SortMode;
};

const isDraftArticle = (row: any) => row.is_draft === 1 || row.isDraft === 1;
const isPinnedArticle = (row: any) => row.pinned === 1 || row.pinned === true;
const getWeekViews = (row: any) => Number(row.week_views ?? row.weekViews ?? 0);

export default function ArticlePage() {
  const { t } = useTranslation(['article', 'common']);
  const navigate = useNavigate();
  const [list, setList] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [selectedRowKeys, setSelectedRowKeys] = useState<Key[]>([]);
  const [keyword, setKeyword] = useState('');
  const [filterType, setFilterType] = useState<string | undefined>(undefined);
  const [filterStatus, setFilterStatus] = useState<string | undefined>(undefined);
  const [draftView, setDraftView] = useState<DraftView>('all');
  const [sortMode, setSortMode] = useState<SortMode>('latest');
  const [importOpen, setImportOpen] = useState(false);
  const [importPreview, setImportPreview] = useState<any[]>([]);
  const [importing, setImporting] = useState(false);

  const buildParams = (currentPage = page, overrides: FilterOverrides = {}) => {
    const nextKeyword = overrides.keyword ?? keyword;
    const nextType = overrides.filterType ?? filterType;
    const nextStatus = overrides.filterStatus ?? filterStatus;
    const nextDraftView = overrides.draftView ?? draftView;
    const nextSortMode = overrides.sortMode ?? sortMode;

    return {
      page: currentPage,
      size: 10,
      manage: true,
      sort: nextSortMode,
      ...(nextKeyword ? { keyword: nextKeyword } : {}),
      ...(nextType ? { type: nextType } : {}),
      ...(nextStatus ? { status: nextStatus } : {}),
      ...(nextDraftView === 'draft' ? { isDraft: 1 } : {}),
      ...(nextDraftView === 'published' ? { isDraft: 0 } : {}),
    };
  };

  const load = async (currentPage = page, overrides: FilterOverrides = {}) => {
    setLoading(true);
    try {
      const res: any = await getArticleList(buildParams(currentPage, overrides));
      setList(res.data?.result || []);
      setTotal(res.data?.total || 0);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSearch = () => {
    setPage(1);
    setSelectedRowKeys([]);
    load(1);
  };

  const handleReset = () => {
    const resetState: FilterOverrides = {
      keyword: '',
      filterType: undefined,
      filterStatus: undefined,
      draftView: 'all',
      sortMode: 'latest',
    };
    setKeyword('');
    setFilterType(undefined);
    setFilterStatus(undefined);
    setDraftView('all');
    setSortMode('latest');
    setPage(1);
    setSelectedRowKeys([]);
    load(1, resetState);
  };

  const handleDraftViewChange = (value: string | number) => {
    const nextView = value as DraftView;
    setDraftView(nextView);
    setPage(1);
    setSelectedRowKeys([]);
    load(1, { draftView: nextView });
  };

  const handleSortChange = (value: SortMode) => {
    setSortMode(value);
    setPage(1);
    setSelectedRowKeys([]);
    load(1, { sortMode: value });
  };

  const handleBatchDelete = async () => {
    const ids = selectedRowKeys.map(Number);
    await batchDeleteArticles(ids);
    message.success(t('article:batchDeleteSuccess'));
    setSelectedRowKeys([]);
    load();
  };

  const openCompose = (id?: number) => {
    navigate(id ? `/compose?id=${id}` : '/compose');
  };

  const handleDelete = async (id: number) => {
    await deleteArticle(id);
    message.success(t('common:success'));
    load();
  };

  const handleTogglePinned = async (row: any) => {
    const nextPinned = !isPinnedArticle(row);
    setList((items) => items.map((item) => item.id === row.id ? {
      ...item,
      pinned: nextPinned ? 1 : 0,
      pinned_at: nextPinned ? String(Date.now()) : null,
      pinnedAt: nextPinned ? String(Date.now()) : null,
    } : item));
    await setArticlePinned(row.id, nextPinned);
    message.success(nextPinned ? t('article:pinnedSuccess') : t('article:unpinnedSuccess'));
    load(page);
  };

  const handleBatchImportFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const raw = String(reader.result || '');
        if (file.name.endsWith('.json')) {
          const data = JSON.parse(raw);
          const items = Array.isArray(data) ? data : [data];
          setImportPreview(items.map((item: any) => ({
            title: item.title || '',
            type: item.type || 'post',
            content: item.content || '',
            description: item.description || '',
            cover: item.cover || '',
          })));
        } else {
          const { meta, content } = parseMarkdownFile(raw);
          setImportPreview([{
            title: meta.title || file.name.replace(/\.(md|markdown)$/i, ''),
            type: 'post',
            content,
            description: meta.description || '',
            cover: meta.cover || '',
          }]);
        }
      } catch {
        message.warning(t('article:parseFailed'));
      }
    };
    reader.readAsText(file, 'utf-8');
    return false;
  };

  const handleBatchImportSubmit = async () => {
    setImporting(true);
    let success = 0;
    let fail = 0;
    try {
      for (const item of importPreview) {
        try {
          await createArticle(item);
          success++;
        } catch {
          fail++;
        }
      }
      message.success(fail ? t('article:importDoneWithFail', { success, fail }) : t('article:importDone', { success }));
      setImportOpen(false);
      setImportPreview([]);
      load();
    } finally {
      setImporting(false);
    }
  };

  const columns = [
    { title: 'ID', dataIndex: 'id', width: 70 },
    {
      title: t('article:articleTitle'),
      dataIndex: 'title',
      ellipsis: true,
      render: (value: string, row: any) => value || (isDraftArticle(row) ? t('article:untitledDraft') : t('article:untitled')),
    },
    {
      title: (
        <span className="article-pin-column-title">
          <span>{t('article:pinnedBanner')}</span>
          <small>{t('article:pinnedBannerHint')}</small>
        </span>
      ),
      key: 'pinned',
      width: 150,
      render: (_: any, row: any) => {
        const pinned = isPinnedArticle(row);
        return (
          <Button
            size="small"
            type={pinned ? 'primary' : 'default'}
            className={`article-pin-button${pinned ? ' is-pinned' : ''}`}
            icon={pinned ? <PushpinFilled /> : <PushpinOutlined />}
            onClick={() => handleTogglePinned(row)}
          >
            {pinned ? t('article:pinned') : t('article:pin')}
          </Button>
        );
      },
    },
    {
      title: t('article:type'),
      dataIndex: 'type',
      width: 110,
      render: (value: string) => <Tag color={value === 'quick' ? 'orange' : 'blue'}>{value === 'quick' ? t('article:quick') : t('article:post')}</Tag>,
    },
    {
      title: t('article:status'),
      dataIndex: 'status',
      width: 120,
      render: (value: string, row: any) => {
        if (isDraftArticle(row)) return <Tag color="gold">{t('article:draft')}</Tag>;
        return <Tag color={statusColors[value] || 'default'}>{value === 'no_home' ? t('article:noHome') : value === 'hide' ? t('article:hide') : t('article:default')}</Tag>;
      },
    },
    {
      title: t('article:categories'),
      key: 'cates',
      width: 170,
      render: (_: any, row: any) => row.cateList?.map((cate: any) => <Tag key={cate.id}>{cate.name}</Tag>),
    },
    {
      title: t('article:views'),
      dataIndex: 'view',
      width: 100,
      render: (value: number) => (
        <span className="article-view-count"><EyeOutlined /> {Number(value || 0)}</span>
      ),
    },
    {
      title: t('article:weekViews'),
      key: 'week_views',
      width: 100,
      render: (_: any, row: any) => (
        <span className="article-view-count article-view-count-week">{getWeekViews(row)}</span>
      ),
    },
    {
      title: t('article:createTime'),
      dataIndex: 'create_time',
      width: 170,
      render: (value: string, row: any) => {
        const timestamp = Number(value || row.createTime);
        return timestamp ? dayjs(timestamp).format('YYYY-MM-DD HH:mm') : '-';
      },
    },
    {
      title: t('common:actions'),
      width: 130,
      render: (_: any, row: any) => (
        <Space>
          <Button size="small" icon={<EditOutlined />} onClick={() => openCompose(row.id)} />
          <Popconfirm title={t('article:confirmDelete')} okText={t('common:delete')} cancelText={t('common:cancel')} onConfirm={() => handleDelete(row.id)}>
            <Button size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <Card
      className="dashboard-card"
      title={t('article:title')}
      extra={
        <Space>
          <Button icon={<UploadOutlined />} onClick={() => setImportOpen(true)}>{t('article:batchImport')}</Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => openCompose()}>{t('article:createArticle')}</Button>
        </Space>
      }
    >
      <div style={{ marginBottom: 16, display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
        <Segmented
          value={draftView}
          onChange={handleDraftViewChange}
          options={[
            { label: t('common:all'), value: 'all' },
            { label: t('article:published'), value: 'published' },
            { label: t('article:draft'), value: 'draft' },
          ]}
        />
        <Select
          value={sortMode}
          onChange={(value) => handleSortChange(value as SortMode)}
          style={{ width: 170 }}
          options={[
            { label: t('article:sortLatest'), value: 'latest' },
            { label: t('article:sortTotalViews'), value: 'total_views' },
            { label: t('article:sortWeekViews'), value: 'week_views' },
            { label: t('article:sortHot'), value: 'hot' },
            { label: t('article:sortPinned'), value: 'pinned' },
          ]}
        />
        <Input
          placeholder={t('article:searchKeyword')}
          prefix={<SearchOutlined />}
          value={keyword}
          onChange={(event) => setKeyword(event.target.value)}
          onPressEnter={handleSearch}
          style={{ width: 260 }}
          allowClear
        />
        <Select
          placeholder={t('article:type')}
          value={filterType}
          onChange={(value) => setFilterType(value)}
          style={{ width: 130 }}
          allowClear
        >
          <Select.Option value="post">{t('article:post')}</Select.Option>
          <Select.Option value="quick">{t('article:quick')}</Select.Option>
        </Select>
        <Select
          placeholder={t('article:status')}
          value={filterStatus}
          onChange={(value) => setFilterStatus(value)}
          style={{ width: 150 }}
          allowClear
        >
          <Select.Option value="default">{t('article:default')}</Select.Option>
          <Select.Option value="no_home">{t('article:noHome')}</Select.Option>
          <Select.Option value="hide">{t('article:hide')}</Select.Option>
        </Select>
        <Button type="primary" icon={<SearchOutlined />} onClick={handleSearch}>{t('common:search')}</Button>
        <Button icon={<ReloadOutlined />} onClick={handleReset}>{t('common:reset')}</Button>
      </div>
      {selectedRowKeys.length > 0 && (
        <div style={{ marginBottom: 12, padding: '8px 12px', background: 'rgba(170,150,218,.12)', borderRadius: 8 }}>
          <Space>
            <span>{t('article:selectedCount', { count: selectedRowKeys.length })}</span>
            <Popconfirm title={t('article:batchDeleteConfirm')} onConfirm={handleBatchDelete}>
              <Button danger icon={<DeleteRowOutlined />} size="small">{t('article:batchDelete')}</Button>
            </Popconfirm>
            <Button size="small" onClick={() => setSelectedRowKeys([])}>{t('article:clearSelection')}</Button>
          </Space>
        </div>
      )}
      <Table
        dataSource={list}
        columns={columns}
        rowKey="id"
        loading={loading}
        scroll={{ x: 1220 }}
        rowSelection={{ selectedRowKeys, onChange: setSelectedRowKeys }}
        pagination={{ current: page, total, pageSize: 10, onChange: (nextPage) => { setPage(nextPage); load(nextPage); } }}
      />

      <ModalBatchImport
        open={importOpen}
        importing={importing}
        importPreview={importPreview}
        onCancel={() => { setImportOpen(false); setImportPreview([]); }}
        onSubmit={handleBatchImportSubmit}
        onFile={handleBatchImportFile}
        t={t}
      />
    </Card>
  );
}

function ModalBatchImport({
  open,
  importing,
  importPreview,
  onCancel,
  onSubmit,
  onFile,
  t,
}: {
  open: boolean;
  importing: boolean;
  importPreview: any[];
  onCancel: () => void;
  onSubmit: () => void;
  onFile: (file: File) => boolean;
  t: any;
}) {
  return (
    <Modal
      title={t('article:batchImport')}
      open={open}
      onCancel={onCancel}
      onOk={onSubmit}
      okText={t('common:import')}
      cancelText={t('common:cancel')}
      confirmLoading={importing}
      width={640}
      destroyOnHidden
    >
      <Upload
        accept=".md,.markdown,.json,text/markdown"
        showUploadList={false}
        beforeUpload={onFile}
      >
        <Button icon={<UploadOutlined />} style={{ marginBottom: 16 }}>{t('article:importMarkdownJson')}</Button>
      </Upload>
      <p style={{ color: '#8d8395', fontSize: 13, marginBottom: 12 }}>{t('article:batchImportDesc')}</p>
      {importPreview.length > 0 && (
        <div style={{ border: '1px solid rgba(170,150,218,.3)', borderRadius: 8, padding: 12 }}>
          <strong style={{ display: 'block', marginBottom: 8 }}>{t('article:previewCount', { count: importPreview.length })}</strong>
          {importPreview.map((item, index) => (
            <div key={index} style={{ display: 'flex', gap: 8, padding: '6px 0', borderBottom: '1px solid rgba(0,0,0,.06)', fontSize: 13 }}>
              <Tag color={item.type === 'quick' ? 'orange' : 'blue'}>{item.type === 'quick' ? t('article:quick') : t('article:post')}</Tag>
              <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.title || t('article:untitled')}</span>
            </div>
          ))}
        </div>
      )}
    </Modal>
  );
}
