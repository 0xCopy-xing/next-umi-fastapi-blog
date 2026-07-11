import { useEffect, useState, useCallback } from 'react';
import { Button, Popconfirm, message, Upload, Image, Modal, Input, Tag, Spin } from 'antd';
import { CloudUploadOutlined, DeleteOutlined, ReloadOutlined, PlusOutlined, AppstoreOutlined, UnorderedListOutlined, FolderOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import api from '../../api';
import { resolveFileUrl, uploadFiles, getFileDirs } from '../../api/file';

const ACCEPT_ALL = '*/*';

export default function FilePage() {
  const { t } = useTranslation(['file', 'common']);
  const [list, setList] = useState<any[]>([]);
  const [dirs, setDirs] = useState<{ name: string; count: number }[]>([]);
  const [currentDir, setCurrentDir] = useState<string>('image');
  const [loading, setLoading] = useState(false);
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
  const [newDirOpen, setNewDirOpen] = useState(false);
  const [newDirName, setNewDirName] = useState('');

  const loadDirs = useCallback(async () => {
    try {
      const res: any = await getFileDirs();
      setDirs(res.data || []);
    } catch {}
  }, []);

  const load = useCallback(async (dir?: string) => {
    const target = dir ?? currentDir;
    setLoading(true);
    try {
      const res: any = await api.get('/file/list', { params: { dir: target } });
      setList(res.data || []);
    } finally {
      setLoading(false);
    }
  }, [currentDir]);

  useEffect(() => {
    loadDirs();
    load();
  }, [load, loadDirs]);

  const handleDelete = async (url: string) => {
    const item = list.find(file => file.url === url);
    if (item?.refCount > 0) {
      message.warning(t('file:inUseDeleteDisabled'));
      return;
    }
    await api.delete('/file', { params: { filePath: url } });
    message.success(t('common:success'));
    load();
  };

  const handleUpload = async (file: File) => {
    await uploadFiles([file], currentDir);
    message.success(t('file:uploadSuccess'));
    load();
    return false;
  };

  const handleDirChange = (dir: string) => {
    setCurrentDir(dir);
    load(dir);
  };

  const handleNewDir = async () => {
    if (!newDirName.trim()) return;
    const blank = new File([''], '.keep', { type: 'text/plain' });
    await uploadFiles([blank], newDirName.trim());
    message.success(t('file:folderCreated'));
    setNewDirOpen(false);
    setNewDirName('');
    loadDirs();
  };

  const formatSize = (value: number) => {
    if (!value) return '-';
    if (value > 1048576) return (value / 1048576).toFixed(1) + ' MB';
    if (value > 1024) return (value / 1024).toFixed(1) + ' KB';
    return value + ' B';
  };

  const isImage = (name: string) => /\.(jpg|jpeg|png|gif|webp|svg|bmp)/i.test(name);

  return (
    <div style={{ display: 'flex', height: 'calc(100vh - 180px)', gap: 0, overflow: 'hidden' }}>
      <div style={{
        width: 220,
        minWidth: 220,
        display: 'flex',
        flexDirection: 'column',
        borderRight: '1px solid rgba(170,150,218,.2)',
        background: 'rgba(250,247,255,.5)',
        borderRadius: '16px 0 0 16px',
        overflow: 'hidden',
      }}>
        <div style={{
          padding: '14px 16px',
          fontSize: 13,
          fontWeight: 900,
          color: '#6e58af',
          borderBottom: '1px solid rgba(170,150,218,.14)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}>
          <span>{t('file:folders')}</span>
          <Button type="text" size="small" icon={<PlusOutlined />} onClick={() => setNewDirOpen(true)} />
        </div>
        <div style={{ flex: 1, overflow: 'auto', padding: '6px 0' }}>
          {dirs.map((dir) => (
            <div
              key={dir.name}
              onClick={() => handleDirChange(dir.name)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '9px 16px',
                cursor: 'pointer',
                fontSize: 13,
                fontWeight: currentDir === dir.name ? 900 : 600,
                color: currentDir === dir.name ? '#6e58af' : '#5d5365',
                background: currentDir === dir.name ? 'rgba(170,150,218,.14)' : 'transparent',
                borderRight: currentDir === dir.name ? '3px solid #AA96DA' : '3px solid transparent',
                transition: 'all .12s',
              }}
              onMouseEnter={(event) => { if (currentDir !== dir.name) event.currentTarget.style.background = 'rgba(170,150,218,.06)'; }}
              onMouseLeave={(event) => { if (currentDir !== dir.name) event.currentTarget.style.background = 'transparent'; }}
            >
              <FolderOutlined style={{ fontSize: 16, color: currentDir === dir.name ? '#AA96DA' : '#b8aec8' }} />
              <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{dir.name}</span>
              <Tag style={{ margin: 0, fontSize: 10, lineHeight: '16px', padding: '0 6px' }}>{dir.count}</Tag>
            </div>
          ))}
        </div>
      </div>

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', borderRadius: '0 16px 16px 0' }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 8,
          padding: '12px 18px',
          borderBottom: '1px solid rgba(170,150,218,.14)',
          background: 'rgba(250,247,255,.4)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 13, fontWeight: 900, color: '#3f3748' }}>/ {currentDir}</span>
            <Tag style={{ margin: 0 }}>{t('file:itemCount', { count: list.length })}</Tag>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <Upload accept={ACCEPT_ALL} showUploadList={false} beforeUpload={handleUpload}>
              <Button size="small" type="primary" icon={<CloudUploadOutlined />}>{t('common:upload')}</Button>
            </Upload>
            <Button size="small" icon={<PlusOutlined />} onClick={() => setNewDirOpen(true)}>{t('file:newFolder')}</Button>
            <Button
              size="small"
              icon={viewMode === 'table' ? <AppstoreOutlined /> : <UnorderedListOutlined />}
              onClick={() => setViewMode(viewMode === 'table' ? 'grid' : 'table')}
            />
            <Button size="small" icon={<ReloadOutlined />} onClick={() => load()} />
          </div>
        </div>

        <div style={{ flex: 1, overflow: 'auto', padding: 14 }}>
          {loading ? (
            <div style={{ textAlign: 'center', padding: 60 }}><Spin /></div>
          ) : list.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 60, color: '#aaa2ad', fontWeight: 700 }}>
              {t('file:emptyFolder')}
            </div>
          ) : viewMode === 'table' ? (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ color: '#8d8395', fontWeight: 900, fontSize: 11, textTransform: 'uppercase', borderBottom: '1px solid rgba(170,150,218,.14)' }}>
                  <th style={{ textAlign: 'left', padding: '8px 10px', width: 50 }}> </th>
                  <th style={{ textAlign: 'left', padding: '8px 10px' }}>{t('file:filename')}</th>
                  <th style={{ textAlign: 'center', padding: '8px 10px', width: 80 }}>{t('file:references')}</th>
                  <th style={{ textAlign: 'right', padding: '8px 10px', width: 100 }}>{t('file:size')}</th>
                  <th style={{ textAlign: 'center', padding: '8px 10px', width: 60 }}>{t('common:actions')}</th>
                </tr>
              </thead>
              <tbody>
                {list.map((item: any) => {
                  const referenced = item.refCount > 0;
                  return (
                    <tr key={item.name} style={{ borderBottom: '1px solid rgba(170,150,218,.07)', transition: 'background .12s', opacity: referenced ? 0.75 : 1 }}
                      onMouseEnter={(event) => event.currentTarget.style.background = 'rgba(170,150,218,.06)'}
                      onMouseLeave={(event) => event.currentTarget.style.background = 'transparent'}
                    >
                      <td style={{ padding: '6px 10px', textAlign: 'center' }}>
                        {isImage(item.name)
                          ? <Image src={resolveFileUrl(item.url)} width={36} height={36} style={{ objectFit: 'cover', borderRadius: 6 }} preview={{ mask: null }} />
                          : <span style={{ fontSize: 20 }}>FILE</span>
                        }
                      </td>
                      <td style={{ padding: '6px 10px', fontWeight: 700, color: '#4c4454', maxWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.name}</td>
                      <td style={{ padding: '6px 10px', textAlign: 'center' }}>
                        {referenced ? <Tag color="green" style={{ margin: 0, fontSize: 10 }}>{item.refCount}</Tag> : <span style={{ color: '#ccc', fontSize: 11 }}>-</span>}
                      </td>
                      <td style={{ padding: '6px 10px', textAlign: 'right', color: '#8d8395', fontSize: 12 }}>{formatSize(item.size)}</td>
                      <td style={{ padding: '6px 10px', textAlign: 'center' }}>
                        <Popconfirm
                          title={referenced ? t('file:inUseDeleteDisabled') : t('common:confirmDelete')}
                          onConfirm={() => handleDelete(item.url)}
                          disabled={referenced}
                        >
                          <Button size="small" type="text" danger={!referenced} icon={<DeleteOutlined />}
                            style={{ color: referenced ? '#ccc' : undefined, cursor: referenced ? 'not-allowed' : 'pointer' }}
                            onClick={referenced ? (event) => { event.stopPropagation(); message.info(t('file:inUseDeleteDisabled')); } : undefined}
                          />
                        </Popconfirm>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
              gap: 12,
            }}>
              {list.map((item: any) => {
                const referenced = item.refCount > 0;
                return (
                  <div key={item.name} style={{
                    border: '1px solid rgba(170,150,218,.18)',
                    borderRadius: 12,
                    overflow: 'hidden',
                    background: 'rgba(250,247,255,.6)',
                    opacity: referenced ? 0.7 : 1,
                    transition: 'transform .15s, box-shadow .15s',
                  }}
                    onMouseEnter={(event) => { event.currentTarget.style.transform = 'translateY(-2px)'; event.currentTarget.style.boxShadow = '0 8px 20px rgba(96,80,145,.1)'; }}
                    onMouseLeave={(event) => { event.currentTarget.style.transform = ''; event.currentTarget.style.boxShadow = ''; }}
                  >
                    <div style={{ height: 110, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f5f0ff', padding: 8 }}>
                      {isImage(item.name)
                        ? <img src={resolveFileUrl(item.url)} alt="" style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain', borderRadius: 6 }} />
                        : <span style={{ fontSize: 28 }}>FILE</span>
                      }
                    </div>
                    <div style={{ padding: '6px 10px' }}>
                      <div style={{ fontSize: 12, fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: '#4c4454' }}>{item.name}</div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
                        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                          <span style={{ fontSize: 11, color: '#999' }}>{formatSize(item.size)}</span>
                          {referenced && <Tag color="green" style={{ margin: 0, fontSize: 9, lineHeight: '14px', padding: '0 5px' }}>{item.refCount}</Tag>}
                        </div>
                        <Popconfirm
                          title={referenced ? t('file:inUseDeleteDisabled') : t('common:confirmDelete')}
                          onConfirm={() => handleDelete(item.url)}
                          disabled={referenced}
                        >
                          <Button size="small" type="text" danger={!referenced} icon={<DeleteOutlined />}
                            style={{ height: 24, width: 24, color: referenced ? '#ddd' : undefined }}
                            onClick={referenced ? (event) => { event.stopPropagation(); message.info(t('file:inUseDeleteDisabled')); } : undefined}
                          />
                        </Popconfirm>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <Modal
        title={t('file:newFolder')}
        open={newDirOpen}
        onOk={handleNewDir}
        onCancel={() => { setNewDirOpen(false); setNewDirName(''); }}
        okText={t('common:create')}
        cancelText={t('common:cancel')}
      >
        <Input
          placeholder={t('file:folderPlaceholder')}
          value={newDirName}
          onChange={(event) => setNewDirName(event.target.value)}
          onPressEnter={handleNewDir}
        />
        <div style={{ marginTop: 8, fontSize: 12, color: '#999' }}>
          {t('file:folderHint')}
        </div>
      </Modal>
    </div>
  );
}
