import { useEffect, useState } from 'react';
import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react';
import { Button, Card, Form, Input, InputNumber, Switch, message, Select, Slider, Collapse } from 'antd';
import { SaveOutlined, PlusOutlined, DeleteOutlined, PictureOutlined, TagsOutlined, UserOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { getConfig, updateConfig } from '../../api/config';
import ImagePicker from '../../components/ImagePicker';
import { resolveFileUrl } from '../../api/file';

const defaultTheme = {
  heroImage: '/img/site_header_1920.webp',
  heroMobileImage: '/img/site_header_800.webp',
  heroHolo: true,
  heroWidgetEnabled: true,
  heroNotesEnabled: false,
  heroStickerLabels: false,
  heroCenterImage: '',
  heroCenterTitle: '焦茶',
  heroCenterText: '作品と記憶を静かにたどる場所',
  heroTitleColor: '#ffffff',
  heroTextColor: '#ffffff',
  heroLinkColor: '#ffffff',
  heroGlassEffect: 'acrylic',
  heroGlassOpacity: 0.65,
  heroThemeWord: '焦茶',
  heroStickers: [
    {
      id: 'sticker-1',
      type: 'sticker',
      image: '',
      label: 'MEMORY NOTE',
      link: '',
      x: 0,
      y: 0,
    },
    {
      id: 'note-1',
      type: 'note',
      label: '焦茶さんを偲んで',
      link: '',
      x: 0,
      y: 0,
    },
  ],
};

const numberValue = (value: unknown) => Number(value) || 0;
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const snap = (value: number) => Math.round(value / 4) * 4;
const previewScatterSlots = [
  { x: 0, y: 0 },
  { x: -118, y: 54 },
  { x: 36, y: 112 },
  { x: -210, y: 142 },
  { x: -72, y: 205 },
  { x: 72, y: 232 },
  { x: -176, y: 252 },
];

const previewWidgetPosition = (sticker: any, index: number) => {
  const x = Number(sticker?.x);
  const y = Number(sticker?.y);
  if (Number.isFinite(x) && Number.isFinite(y) && (x !== 0 || y !== 0)) return { x, y };
  return previewScatterSlots[index % previewScatterSlots.length];
};

export default function BannerPage() {
  const { t } = useTranslation(['banner', 'common', 'article']);
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [previewTick, setPreviewTick] = useState(0);
  const [profilePreview, setProfilePreview] = useState<any>(null);

  useEffect(() => {
    getConfig('theme').then((res: any) => {
      form.setFieldsValue({ ...defaultTheme, ...(res.data?.value || {}) });
      setPreviewTick((tick) => tick + 1);
    });
  }, [form]);

  useEffect(() => {
    const syncProfilePreview = () => {
      getConfig('user').then((res: any) => {
        setProfilePreview(res.data?.value || null);
      }).catch(() => {});
    };
    const handleUserConfigUpdated = (event: Event) => {
      setProfilePreview((event as CustomEvent).detail || null);
    };

    syncProfilePreview();
    window.addEventListener('admin:user-config-updated', handleUserConfigUpdated);
    return () => window.removeEventListener('admin:user-config-updated', handleUserConfigUpdated);
  }, []);

  const save = async () => {
    setLoading(true);
    try {
      const values = await form.validateFields();
      await updateConfig('theme', { ...defaultTheme, ...values });
      message.success(t('common:success'));
    } finally {
      setLoading(false);
    }
  };

  const watchedValues = Form.useWatch([], form);
  const formValues = previewTick >= 0 ? form.getFieldsValue(true) : {};
  const values = { ...defaultTheme, ...formValues, ...(watchedValues || {}) };
  const stickerCount = (values.heroStickers || defaultTheme.heroStickers).length;
  const previewAvatar = profilePreview?.avatar || '';
  const previewName = profilePreview?.name || '焦茶';
  const previewInfo = profilePreview?.info || '作品と記憶を静かに残す場所';
  const previewLinks = (profilePreview?.links || []).filter((link: any) => link?.name && link?.url).slice(0, 8);

  const updateStickerPosition = (index: number, x: number, y: number) => {
    const stickers = [...(form.getFieldValue('heroStickers') || defaultTheme.heroStickers)];
    const current = stickers[index];
    if (!current) return;
    stickers[index] = {
      ...current,
      x,
      y,
    };
    form.setFieldsValue({ heroStickers: stickers });
    setPreviewTick((tick) => tick + 1);
  };

  const startStickerDrag = (index: number, event: ReactPointerEvent<HTMLElement>) => {
    if (event.button !== 0) return;

    const target = event.currentTarget;

    const stickers = form.getFieldValue('heroStickers') || defaultTheme.heroStickers;
    const sticker = stickers[index];
    if (!sticker) return;

    const startPointer = { x: event.clientX, y: event.clientY };
    const startPosition = previewWidgetPosition(sticker, index);
    let nextPosition = { ...startPosition };

    const move = (pointerEvent: PointerEvent) => {
      if (pointerEvent.pointerId !== event.pointerId) return;
      nextPosition = {
        x: clamp(startPosition.x + pointerEvent.clientX - startPointer.x, -800, 800),
        y: clamp(startPosition.y + pointerEvent.clientY - startPointer.y, -800, 800),
      };
      updateStickerPosition(index, Math.round(nextPosition.x), Math.round(nextPosition.y));
      pointerEvent.preventDefault();
    };

    const stop = (pointerEvent: PointerEvent) => {
      if (pointerEvent.pointerId !== event.pointerId) return;
      target.classList.remove('is-dragging');
      updateStickerPosition(index, snap(nextPosition.x), snap(nextPosition.y));
      target.removeEventListener('pointermove', move);
      target.removeEventListener('pointerup', stop);
      target.removeEventListener('pointercancel', stop);
      try {
        target.releasePointerCapture(pointerEvent.pointerId);
      } catch {
        // ポインタがプレビュー外に出た時点で capture が解放済みの場合がある。
      }
    };

    target.classList.add('is-dragging');
    target.addEventListener('pointermove', move);
    target.addEventListener('pointerup', stop);
    target.addEventListener('pointercancel', stop);
    try {
      target.setPointerCapture(event.pointerId);
    } catch {
      // 古い埋め込みブラウザでは、短いタップ時に capture が拒否されることがある。
    }
    event.preventDefault();
    event.stopPropagation();
  };

  return (
    <div>
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between', gap: 12 }}>
        <h2 style={{ margin: 0, color: '#2c3531' }}>{t('banner:title')}</h2>
        <Button type="primary" icon={<SaveOutlined />} loading={loading} onClick={save}>{t('banner:save')}</Button>
      </div>

      <div className="theme-editor-grid">
        <Card className="dashboard-card" title={t('banner:title')}>
          <Form form={form} layout="vertical" initialValues={defaultTheme}>
            <Collapse
              size="small"
              expandIconPosition="end"
              defaultActiveKey={['hero-image']}
              items={[
                {
                  key: 'hero-image',
                  label: t('banner:heroImageBlock'),
                  extra: <PictureOutlined style={{ color: '#AA96DA' }} />,
                  children: (
                    <>
                      <Form.Item name="heroImage" label={t('banner:desktopImage')}>
                        <ImagePicker
                          dir="hero"
                          placeholder={t('banner:desktopImage')}
                          cropAspect={16 / 9}
                          cropTitle={t('banner:cropDesktopTitle')}
                          cropDescription={t('banner:cropDesktopDesc')}
                        />
                      </Form.Item>
                      <Form.Item name="heroMobileImage" label={t('banner:mobileImage')}>
                        <ImagePicker
                          dir="hero"
                          placeholder={t('banner:mobileImage')}
                          cropAspect={9 / 16}
                          cropTitle={t('banner:cropMobileTitle')}
                          cropDescription={t('banner:cropMobileDesc')}
                        />
                      </Form.Item>
                      <Form.Item name="heroHolo" label={t('banner:holoLayer')} valuePropName="checked">
                        <Switch checkedChildren={t('common:enabled')} unCheckedChildren={t('common:disabled')} />
                      </Form.Item>
                      <Form.Item name="heroWidgetEnabled" label={t('banner:widgetEnabled')} valuePropName="checked">
                        <Switch checkedChildren={t('common:enabled')} unCheckedChildren={t('common:disabled')} />
                      </Form.Item>
                    </>
                  ),
                },
                {
                  key: 'stickers',
                  label: t('banner:stickersBlock', { count: stickerCount }),
                  extra: <TagsOutlined style={{ color: '#AA96DA' }} />,
                  children: (
                    <div className="theme-field-block">
                      <div className="theme-widget-visibility">
                        <Form.Item name="heroNotesEnabled" label={t('banner:notesEnabled')} valuePropName="checked">
                          <Switch checkedChildren={t('common:enabled')} unCheckedChildren={t('common:disabled')} />
                        </Form.Item>
                        <Form.Item name="heroStickerLabels" label={t('banner:stickerLabelsEnabled')} valuePropName="checked">
                          <Switch checkedChildren={t('common:enabled')} unCheckedChildren={t('common:disabled')} />
                        </Form.Item>
                      </div>
                      <Form.List name="heroStickers">
                        {(fields, { add, remove }) => (
                          <>
                            {fields.map(({ key, name }) => (
                              <div key={key} className="theme-sticker-item">
                                <div className="theme-sticker-header">
                                  <strong>{t('banner:stickerNumber', { number: name + 1 })}</strong>
                                  <Button type="text" danger icon={<DeleteOutlined />} onClick={() => remove(name)} size="small" />
                                </div>
                                <Form.Item name={[name, 'type']} label={t('article:type')}>
                                  <Select>
                                    <Select.Option value="sticker">{t('banner:stickerBlock')}</Select.Option>
                                    <Select.Option value="note">{t('banner:noteBlock')}</Select.Option>
                                  </Select>
                                </Form.Item>
                                <Form.Item noStyle shouldUpdate={(prev, curr) => prev?.heroStickers?.[name]?.type !== curr?.heroStickers?.[name]?.type}>
                                  {({ getFieldValue }) => {
                                    const type = getFieldValue(['heroStickers', name, 'type']);
                                    return type === 'sticker' ? (
                                      <>
                                        <Form.Item name={[name, 'image']} label={t('banner:profileImage')}>
                                          <ImagePicker
                                            dir="hero-widget"
                                            placeholder={t('banner:stickerImage')}
                                            cropTitle={t('banner:cropStickerTitle')}
                                          />
                                        </Form.Item>
                                        <Form.Item name={[name, 'label']} label={t('banner:stickerLabel')}>
                                          <Input placeholder="MEMORY NOTE" />
                                        </Form.Item>
                                      </>
                                    ) : (
                                      <Form.Item name={[name, 'label']} label={t('banner:noteText')}>
                                        <Input placeholder="焦茶さんを偲んで" />
                                      </Form.Item>
                                    );
                                  }}
                                </Form.Item>
                                <Form.Item name={[name, 'link']} label={t('banner:optionalLink')}>
                                  <Input placeholder="https://..." />
                                </Form.Item>
                                <div className="theme-position-grid">
                                  <Form.Item name={[name, 'x']} label={t('banner:noteX')}>
                                    <InputNumber min={-800} max={800} step={4} addonAfter="px" />
                                  </Form.Item>
                                  <Form.Item name={[name, 'y']} label={t('banner:noteY')}>
                                    <InputNumber min={-800} max={800} step={4} addonAfter="px" />
                                  </Form.Item>
                                </div>
                              </div>
                            ))}
                            {fields.length < 7 && (
                              <Button type="dashed" onClick={() => add({ id: `sticker-${Date.now()}`, type: 'sticker', image: '', label: '', link: '', x: 0, y: 0 })} block icon={<PlusOutlined />}>
                                {t('banner:addSticker', { count: fields.length })}
                              </Button>
                            )}
                          </>
                        )}
                      </Form.List>
                    </div>
                  ),
                },
                {
                  key: 'profile',
                  label: t('banner:profileBlock'),
                  extra: <UserOutlined style={{ color: '#AA96DA' }} />,
                  children: (
                    <div className="theme-field-block">
                      <Form.Item name="heroCenterImage" label={t('banner:profileImage')}>
                        <ImagePicker
                          dir="hero-widget"
                          placeholder={t('banner:profileImage')}
                          cropAspect={1}
                          cropTitle={t('banner:cropProfileTitle')}
                          cropDescription={t('banner:cropProfileDesc')}
                        />
                      </Form.Item>
                      <Form.Item name="heroCenterTitle" label={t('banner:profileTitle')}>
                        <Input placeholder="焦茶" />
                      </Form.Item>
                      <Form.Item name="heroCenterText" label={t('banner:profileDesc')}>
                        <Input placeholder="作品と記憶を静かにたどる場所" />
                      </Form.Item>
                      <div className="theme-color-grid">
                        <Form.Item name="heroTitleColor" label={t('banner:heroTitleColor', { defaultValue: 'Hero 标题颜色' })}>
                          <Input type="color" />
                        </Form.Item>
                        <Form.Item name="heroTextColor" label={t('banner:heroTextColor', { defaultValue: 'Hero 简介颜色' })}>
                          <Input type="color" />
                        </Form.Item>
                        <Form.Item name="heroLinkColor" label={t('banner:heroLinkColor', { defaultValue: 'Hero 链接颜色' })}>
                          <Input type="color" />
                        </Form.Item>
                      </div>
                      <Form.Item name="heroThemeWord" label={t('banner:themeWord')}>
                        <Input placeholder="焦茶" />
                      </Form.Item>
                      <Form.Item name="heroGlassEffect" label={t('banner:glassEffect')}>
                        <Select>
                          <Select.Option value="acrylic">{t('banner:glassAcrylic')}</Select.Option>
                          <Select.Option value="liquid">{t('banner:glassLiquid')}</Select.Option>
                          <Select.Option value="frosted">{t('banner:glassFrosted')}</Select.Option>
                        </Select>
                      </Form.Item>
                      <Form.Item name="heroGlassOpacity" label={t('banner:opacity')}>
                        <Slider min={0.15} max={0.95} step={0.05} />
                      </Form.Item>
                    </div>
                  ),
                },
              ]}
            />
          </Form>
        </Card>

        <Card className="dashboard-card" title={t('banner:livePreview')}>
          <div className="theme-hero-preview">
            <img className="theme-hero-preview-bg" src={resolveFileUrl(values.heroImage || defaultTheme.heroImage)} alt="" />
            <div className="theme-hero-preview-shade" />
            {values.heroHolo !== false && <div className="theme-hero-preview-holo" />}
            {values.heroWidgetEnabled !== false && (
              <div className="theme-hero-preview-widgets">
                {(values.heroStickers || defaultTheme.heroStickers).map((sticker: any, index: number) => (
                  sticker.type === 'note' ? (values.heroNotesEnabled === true ? (
                    <div key={sticker.id || index}
                      className="theme-hero-preview-note"
                      style={{ transform: `translate(${previewWidgetPosition(sticker, index).x}px, ${previewWidgetPosition(sticker, index).y}px) rotate(-5deg)` }}
                      onPointerDown={(event) => startStickerDrag(index, event)}
                    >
                      <strong>{sticker.label || t('banner:noteBlock')}</strong>
                    </div>
                  ) : null) : (
                    <div key={sticker.id || index}
                      className="theme-hero-preview-sticker"
                      style={{ transform: `translate(${previewWidgetPosition(sticker, index).x}px, ${previewWidgetPosition(sticker, index).y}px) rotate(6deg)` }}
                      onPointerDown={(event) => startStickerDrag(index, event)}
                    >
                      <span />
                      {sticker.image && <img src={resolveFileUrl(sticker.image)} alt="" />}
                      {values.heroStickerLabels === true && sticker.label && <strong>{sticker.label}</strong>}
                    </div>
                  )
                ))}
                <div
                  className={`theme-hero-preview-profile theme-hero-preview-profile--${values.heroGlassEffect || 'acrylic'}`}
                  style={{
                    '--hero-glass-opacity': String(values.heroGlassOpacity ?? 0.65),
                    '--hero-title-color': values.heroTitleColor || '#ffffff',
                    '--hero-text-color': values.heroTextColor || '#ffffff',
                    '--hero-link-color': values.heroLinkColor || '#ffffff',
                  } as CSSProperties}
                >
                  <span className="hero-tape hero-tape--gold" />
                  <div className="theme-hero-preview-profile-avatar">
                    <img src={resolveFileUrl(previewAvatar)} alt="" />
                  </div>
                  <strong>{previewName}</strong>
                  <p>{previewInfo}</p>
                  {previewLinks.length > 0 && (
                    <div className="theme-hero-preview-profile-nav">
                      {previewLinks.map((link: any, index: number) => (
                        <em key={`${link.name}-${index}`} title={link.name}>
                          {link.icon ? <img src={resolveFileUrl(link.icon)} alt="" /> : link.name.slice(0, 1)}
                        </em>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
