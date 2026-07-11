import { useEffect, useRef, useState, useCallback } from 'react';
import type { ReactNode } from 'react';
import { Button, Empty, Image, Input, Modal, Space, Spin, Upload, message } from 'antd';
import { CloudUploadOutlined, FolderOpenOutlined, ReloadOutlined, FolderOutlined } from '@ant-design/icons';
import type { UploadProps } from 'antd';
import { useTranslation } from 'react-i18next';
import api from '../api';
import { resolveFileUrl, uploadFiles, getFileDirs } from '../api/file';
import { useImageCropper } from './ImageCropper';

type FileItem = {
  name: string;
  size: number;
  url: string;
  refCount?: number;
};

type ImagePickerProps = {
  value?: string;
  onChange?: (value: string) => void;
  dir?: string;
  placeholder?: string;
  cropAspect?: number | null;
  cropTitle?: string;
  cropDescription?: string;
  children?: ReactNode;
};

const getUploadUrl = (res: any) => res?.data?.url || res?.data?.urls?.[0] || '';

const CROPPABLE_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/bmp']);

const getImageTypeByName = (name: string) => {
  const lower = name.toLowerCase();
  if (/\.(jpg|jpeg)$/i.test(lower)) return 'image/jpeg';
  if (/\.png$/i.test(lower)) return 'image/png';
  if (/\.webp$/i.test(lower)) return 'image/webp';
  if (/\.bmp$/i.test(lower)) return 'image/bmp';
  if (/\.gif$/i.test(lower)) return 'image/gif';
  if (/\.svg$/i.test(lower)) return 'image/svg+xml';
  return 'application/octet-stream';
};

const getFileName = (file: FileItem) => {
  const fromUrl = file.url.split('/').pop()?.split('?')[0];
  return file.name || fromUrl || `image-${Date.now()}`;
};

const getDirFromUploadUrl = (url?: string) => {
  if (!url) return '';
  const match = url.replace(/\\/g, '/').match(/\/uploads\/([^/?#]+)\//);
  return match?.[1] || '';
};

const readLibraryImage = async (file: FileItem) => {
  const blob = await api.get('/file/content', {
    params: { filePath: file.url },
    responseType: 'blob',
  }) as unknown as Blob;
  const name = getFileName(file);
  const type = blob.type || getImageTypeByName(name);
  return new File([blob], name, {
    type,
    lastModified: Date.now(),
  });
};

export default function ImagePicker({
  value,
  onChange,
  dir: initialDir = 'image',
  placeholder,
  cropAspect = null,
  cropTitle,
  cropDescription,
  children,
}: ImagePickerProps) {
  const { t } = useTranslation(['file', 'common']);
  const [open, setOpen] = useState(false);
  const [files, setFiles] = useState<FileItem[]>([]);
  const [dirs, setDirs] = useState<{ name: string; count: number }[]>([]);
  const [currentDir, setCurrentDir] = useState(initialDir);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [pickingUrl, setPickingUrl] = useState('');
  const pickingRef = useRef('');
  const { cropImage, cropperNode } = useImageCropper();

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
      setFiles((res.data || []).filter((file: any) => /\.(jpg|jpeg|png|gif|webp|svg|bmp)/i.test(file.name)));
    } finally {
      setLoading(false);
    }
  }, [currentDir]);

  useEffect(() => {
    if (open) {
      const targetDir = getDirFromUploadUrl(value) || initialDir;
      setCurrentDir(targetDir);
      loadDirs();
      load(targetDir);
    }
  }, [initialDir, load, loadDirs, open, value]);

  const beforeUpload: UploadProps['beforeUpload'] = async (file) => {
    if (!file.type.startsWith('image/')) {
      message.warning(t('file:imageOnly'));
      return Upload.LIST_IGNORE;
    }

    setUploading(true);
    try {
      const res: any = await uploadFiles([file as File], currentDir);
      const url = getUploadUrl(res);
      if (url) {
        setFiles((items) => [
          { name: url.split('/').pop() || file.name, size: file.size, url },
          ...items.filter((item) => item.url !== url),
        ]);
        loadDirs();
      }
      message.success(t('file:uploadSuccess'));
    } finally {
      setUploading(false);
    }
    return false;
  };

  const handlePick = async (file: FileItem) => {
    if (pickingRef.current) return;

    pickingRef.current = file.url;
    setPickingUrl(file.url);
    try {
      const sourceFile = await readLibraryImage(file);
      if (!CROPPABLE_IMAGE_TYPES.has(sourceFile.type)) {
        onChange?.(file.url);
        setOpen(false);
        return;
      }

      const croppedFile = await cropImage(sourceFile, {
        aspect: cropAspect,
        title: cropTitle || (cropAspect ? t('file:fixedCropTitle') : t('file:freeCropTitle')),
        description: cropDescription || (cropAspect
          ? t('file:fixedCropDesc')
          : t('file:freeCropDesc')),
      });
      if (!croppedFile) return;

      const res: any = await uploadFiles([croppedFile], initialDir);
      const url = getUploadUrl(res);
      if (url) {
        onChange?.(url);
        if (currentDir === initialDir) {
          setFiles((items) => [
            { name: url.split('/').pop() || croppedFile.name, size: croppedFile.size, url },
            ...items.filter((item) => item.url !== url),
          ]);
        }
        loadDirs();
        message.success(t('file:imagePicked'));
        setOpen(false);
      }
    } catch (error) {
      console.error('[ImagePicker] pick image failed', error);
      message.error(t('common:error'));
    } finally {
      pickingRef.current = '';
      setPickingUrl('');
    }
  };

  const formatSize = (value: number) => {
    if (!value) return '';
    if (value > 1048576) return (value / 1048576).toFixed(1) + ' MB';
    if (value > 1024) return (value / 1024).toFixed(1) + ' KB';
    return value + ' B';
  };

  return (
    <div className="image-picker">
      {children ? (
        <div onClick={() => setOpen(true)}>
          {children}
        </div>
      ) : (
        <Space.Compact style={{ width: '100%' }}>
          <Input value={value} onChange={(event) => onChange?.(event.target.value)} placeholder={placeholder || t('file:imagePlaceholder')} />
          <Button icon={<FolderOpenOutlined />} onClick={() => setOpen(true)}>{t('file:choose')}</Button>
        </Space.Compact>
      )}

      {!children && value && (
        <div className="image-picker-preview">
          <Image src={resolveFileUrl(value)} alt="" width={96} height={64} style={{ objectFit: 'cover', borderRadius: 10 }} />
          <span>{value}</span>
        </div>
      )}

      <Modal
        title={t('file:chooseImage')}
        open={open}
        onCancel={() => setOpen(false)}
        footer={null}
        width={820}
        destroyOnHidden
      >
        <div style={{ display: 'flex', gap: 0, height: 460, border: '1px solid rgba(170,150,218,.15)', borderRadius: 12, overflow: 'hidden' }}>
          <div style={{ width: 170, minWidth: 170, display: 'flex', flexDirection: 'column', borderRight: '1px solid rgba(170,150,218,.12)', background: 'rgba(250,247,255,.4)' }}>
            <div style={{ padding: '10px 12px', fontSize: 12, fontWeight: 900, color: '#6e58af', borderBottom: '1px solid rgba(170,150,218,.1)' }}>{t('file:folders')}</div>
            <div style={{ flex: 1, overflow: 'auto' }}>
              {dirs.map((dir) => (
                <div key={dir.name} onClick={() => { setCurrentDir(dir.name); load(dir.name); }}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 6, padding: '8px 12px', cursor: 'pointer', fontSize: 12,
                    fontWeight: currentDir === dir.name ? 900 : 600,
                    color: currentDir === dir.name ? '#6e58af' : '#5d5365',
                    background: currentDir === dir.name ? 'rgba(170,150,218,.12)' : 'transparent',
                    borderRight: currentDir === dir.name ? '3px solid #AA96DA' : '3px solid transparent',
                  }}
                >
                  <FolderOutlined style={{ fontSize: 14, color: currentDir === dir.name ? '#AA96DA' : '#b8aec8' }} />
                  <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{dir.name}</span>
                </div>
              ))}
            </div>
          </div>

          <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 14px', borderBottom: '1px solid rgba(170,150,218,.1)', background: 'rgba(250,247,255,.3)' }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: '#3f3748' }}>/ {currentDir}</span>
              <Space size={4}>
                <Upload accept="image/*" showUploadList={false} beforeUpload={beforeUpload}>
                  <Button size="small" type="primary" icon={<CloudUploadOutlined />} loading={uploading}>{t('common:upload')}</Button>
                </Upload>
                <Button size="small" icon={<ReloadOutlined />} onClick={() => load()} />
              </Space>
            </div>
            <div style={{ flex: 1, overflow: 'auto', padding: 10 }}>
              <Spin spinning={loading}>
                {files.length === 0 ? (
                  <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t('file:noImages')} style={{ marginTop: 40 }} />
                ) : (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))', gap: 10 }}>
                    {files.map((file) => {
                      const active = value === file.url;
                      return (
                        <div key={file.url} onClick={() => handlePick(file)}
                          style={{
                            border: active ? '2px solid #AA96DA' : '1px solid rgba(170,150,218,.15)',
                            borderRadius: 10, overflow: 'hidden', cursor: 'pointer',
                            background: active ? 'rgba(170,150,218,.08)' : 'rgba(250,247,255,.6)',
                            opacity: pickingUrl === file.url ? 0.55 : 1,
                            transition: 'all .15s',
                          }}
                          onMouseEnter={(event) => { if (!active) event.currentTarget.style.borderColor = '#AA96DA'; }}
                          onMouseLeave={(event) => { if (!active) event.currentTarget.style.borderColor = 'rgba(170,150,218,.15)'; }}
                        >
                          <div style={{ height: 90, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f5f0ff', padding: 6 }}>
                            <img src={resolveFileUrl(file.url)} alt="" style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain', borderRadius: 4 }} />
                          </div>
                          <div style={{ padding: '4px 8px' }}>
                            <div style={{ fontSize: 11, fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: '#4c4454' }}>{file.name}</div>
                            <div style={{ fontSize: 10, color: '#aaa' }}>{formatSize(file.size)}</div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </Spin>
            </div>
          </div>
        </div>
      </Modal>
      {cropperNode}
    </div>
  );
}
