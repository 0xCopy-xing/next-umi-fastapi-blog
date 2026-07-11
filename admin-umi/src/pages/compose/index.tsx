import { useEffect, useRef, useState } from 'react';
import {
  Button,
  DatePicker,
  Drawer,
  Empty,
  Form,
  Input,
  List,
  Modal,
  Popover,
  Segmented,
  Select,
  Space,
  Spin,
  Tooltip,
  message,
} from 'antd';
import {
  BoldOutlined,
  CloseOutlined,
  CodeOutlined,
  DownOutlined,
  FileGifOutlined,
  FunctionOutlined,
  InfoCircleOutlined,
  ItalicOutlined,
  LinkOutlined,
  MinusOutlined,
  OrderedListOutlined,
  PictureOutlined,
  SmileOutlined,
  StrikethroughOutlined,
  TableOutlined,
  UnorderedListOutlined,
} from '@ant-design/icons';
import { AiOutlineSend } from 'react-icons/ai';
import { BiSave } from 'react-icons/bi';
import dayjs from 'dayjs';
import { useNavigate, useSearchParams } from '@/utils/router';
import { useTranslation } from 'react-i18next';
import { createArticle, getArticle, getArticleList, updateArticle } from '../../api/article';
import { getCateList } from '../../api/cate';
import { getTagList } from '../../api/tag';
import { resolveFileUrl } from '../../api/file';
import { renderAdminMarkdown } from '../../utils/markdown';
import ImagePicker from '../../components/ImagePicker';

const ARTICLE_DRAFT_KEY = 'compose_article_draft';
const QUICK_DRAFT_KEY = 'compose_quick_draft';

type EmbedType = 'all' | 'post' | 'quick';
type InsertTarget = 'article' | 'quick';

const stripMarkdown = (value = '') => value
  .replace(/```[\s\S]*?```/g, '')
  .replace(/!\[[^\]]*]\([^)]*\)/g, '')
  .replace(/\[([^\]]+)]\([^)]*\)/g, '$1')
  .replace(/[#>*_~`|-]/g, '')
  .replace(/\s+/g, ' ')
  .trim();

export default function ComposePage() {
  const { t } = useTranslation(['article', 'common']);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const composeId = searchParams.get('id');
  const [articleId, setArticleId] = useState<number | null>(null);
  const [editingType, setEditingType] = useState<'post' | 'quick' | null>(null);
  const [articleLoading, setArticleLoading] = useState(false);
  const [draftSaving, setDraftSaving] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [draftDescription, setDraftDescription] = useState('');
  const [draftCateIds, setDraftCateIds] = useState<number[]>([]);
  const [draftTagIds, setDraftTagIds] = useState<number[]>([]);
  const [draftStatus, setDraftStatus] = useState('default');
  const [draftCreateTime, setDraftCreateTime] = useState<string | undefined>(undefined);
  const [title, setTitle] = useState('');
  const [cover, setCover] = useState('');
  const [content, setContent] = useState('');
  const [quickOpen, setQuickOpen] = useState(false);
  const [quickContent, setQuickContent] = useState('');
  const [quickCateIds, setQuickCateIds] = useState<number[]>([]);
  const [quickTagIds, setQuickTagIds] = useState<number[]>([]);
  const [cates, setCates] = useState<any[]>([]);
  const [tags, setTags] = useState<any[]>([]);
  const [publishOpen, setPublishOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [insertOpen, setInsertOpen] = useState(false);
  const [gifOpen, setGifOpen] = useState(false);
  const [gifUrl, setGifUrl] = useState('');
  const [gifTarget, setGifTarget] = useState<InsertTarget>('article');
  const [embedOpen, setEmbedOpen] = useState(false);
  const [embedType, setEmbedType] = useState<EmbedType>('all');
  const [embedKeyword, setEmbedKeyword] = useState('');
  const [embedItems, setEmbedItems] = useState<any[]>([]);
  const [embedLoading, setEmbedLoading] = useState(false);
  const [form] = Form.useForm();
  const bodyRef = useRef<HTMLTextAreaElement | null>(null);
  const quickRef = useRef<HTMLTextAreaElement | null>(null);

  const articleCount = stripMarkdown(`${title} ${content}`).length;
  const quickCount = stripMarkdown(quickContent).length;

  const updateCover = (nextCover: string) => {
    setCover(nextCover);
    form.setFieldsValue({ cover: nextCover });
  };

  useEffect(() => {
    getCateList().then((res: any) => {
      const result = res.data?.result || [];
      setCates(result.filter((cate: any) => !cate.type || cate.type === 'cate'));
    });
    getTagList().then((res: any) => setTags(res.data || []));
  }, []);

  useEffect(() => {
    const loadLocalDrafts = () => {
      setArticleId(null);
      setEditingType(null);
      setDraftDescription('');
      setDraftCateIds([]);
      setDraftTagIds([]);
      setDraftStatus('default');
      setDraftCreateTime(undefined);
      setLastSavedAt(null);

      const articleDraft = localStorage.getItem(ARTICLE_DRAFT_KEY) || localStorage.getItem('compose_draft');
      if (articleDraft) {
        try {
          const parsed = JSON.parse(articleDraft);
          if (parsed.postType === 'quick') {
            setQuickContent(parsed.content || '');
            setQuickCateIds(parsed.cateIds || []);
            setQuickTagIds(parsed.tagIds || []);
          } else {
            setTitle(parsed.title || '');
            updateCover(parsed.cover || '');
            setContent(parsed.content || '');
          }
        } catch {
          setContent(localStorage.getItem('compose_content') || '');
        }
      }

      const quickDraft = localStorage.getItem(QUICK_DRAFT_KEY);
      if (quickDraft) {
        try {
          const parsed = JSON.parse(quickDraft);
          setQuickContent(parsed.content || '');
          setQuickCateIds(parsed.cateIds || []);
          setQuickTagIds(parsed.tagIds || []);
        } catch {
          setQuickContent('');
        }
      }
    };

    const loadExistingArticle = async (id: number) => {
      setArticleLoading(true);
      try {
        const res: any = await getArticle(id, { manage: true });
        const article = res.data;
        const cateIds = (article?.cateList || []).map((cate: any) => cate.id);
        const tagIds = (article?.tagList || []).map((tag: any) => tag.id);
        const nextType = article.type === 'quick' ? 'quick' : 'post';

        setArticleId(article.id);
        setEditingType(nextType);
        setDraftDescription(article.description || '');
        setDraftCateIds(cateIds);
        setDraftTagIds(tagIds);
        setDraftStatus(article.status || 'default');
        setDraftCreateTime(article.create_time || article.createTime);
        setLastSavedAt(
          article.is_draft === 1 || article.isDraft === 1
            ? dayjs(Number(article.create_time || article.createTime || Date.now())).format('HH:mm')
            : null
        );

        if (nextType === 'quick') {
          setQuickOpen(true);
          setQuickContent(article.content || '');
          setQuickCateIds(cateIds);
          setQuickTagIds(tagIds);
          setTitle('');
          updateCover('');
          setContent('');
        } else {
          setQuickOpen(false);
          setTitle(article.title || '');
          updateCover(article.cover || '');
          setContent(article.content || '');
        }
      } catch {
        message.error(t('article:contentNotFound'));
        navigate('/article');
      } finally {
        setArticleLoading(false);
      }
    };

    if (!composeId) {
      loadLocalDrafts();
      return;
    }

    const id = Number(composeId);
    if (!Number.isFinite(id) || id <= 0) {
      message.error(t('article:contentNotFound'));
      navigate('/article');
      return;
    }

    loadExistingArticle(id);
  }, [composeId, navigate, t]);

  useEffect(() => {
    if (composeId) return;
    localStorage.setItem(ARTICLE_DRAFT_KEY, JSON.stringify({ title, cover, content }));
    localStorage.setItem('compose_content', content);
  }, [title, cover, content, composeId]);

  useEffect(() => {
    localStorage.setItem(QUICK_DRAFT_KEY, JSON.stringify({
      content: quickContent,
      cateIds: quickCateIds,
      tagIds: quickTagIds,
    }));
  }, [quickContent, quickCateIds, quickTagIds]);

  useEffect(() => {
    if (!publishOpen) return;
    form.setFieldsValue({
      description: draftDescription || stripMarkdown(content).slice(0, 160),
      cover,
      cateIds: draftCateIds,
      tagIds: draftTagIds,
      status: draftStatus || 'default',
      createTime: draftCreateTime ? dayjs(Number(draftCreateTime)) : dayjs(),
    });
  }, [publishOpen, content, cover, draftDescription, draftCateIds, draftTagIds, draftStatus, draftCreateTime, form]);

  const insertArticleText = (snippet: string) => {
    const textarea = bodyRef.current;
    const start = textarea?.selectionStart ?? content.length;
    const end = textarea?.selectionEnd ?? content.length;
    const next = `${content.slice(0, start)}${snippet}${content.slice(end)}`;
    setContent(next);
    requestAnimationFrame(() => {
      bodyRef.current?.focus();
      const cursor = start + snippet.length;
      bodyRef.current?.setSelectionRange(cursor, cursor);
    });
  };

  const insertQuickText = (snippet: string) => {
    const textarea = quickRef.current;
    const start = textarea?.selectionStart ?? quickContent.length;
    const end = textarea?.selectionEnd ?? quickContent.length;
    const next = `${quickContent.slice(0, start)}${snippet}${quickContent.slice(end)}`;
    setQuickContent(next);
    requestAnimationFrame(() => {
      quickRef.current?.focus();
      const cursor = start + snippet.length;
      quickRef.current?.setSelectionRange(cursor, cursor);
    });
  };

  const insertText = (target: InsertTarget, snippet: string) => {
    if (target === 'quick') insertQuickText(snippet);
    else insertArticleText(snippet);
  };

  const wrapArticleText = (before: string, after = before, fallback = t('article:textFallback')) => {
    const textarea = bodyRef.current;
    const start = textarea?.selectionStart ?? content.length;
    const end = textarea?.selectionEnd ?? content.length;
    const selected = content.slice(start, end) || fallback;
    const snippet = `${before}${selected}${after}`;
    setContent(`${content.slice(0, start)}${snippet}${content.slice(end)}`);
    requestAnimationFrame(() => {
      bodyRef.current?.focus();
      bodyRef.current?.setSelectionRange(start + before.length, start + before.length + selected.length);
    });
  };

  const handleStyleInsert = (value: string) => {
    if (value === 'h2') insertArticleText(`\n\n## ${t('article:heading2')}\n\n`);
    if (value === 'h3') insertArticleText(`\n\n### ${t('article:heading3')}\n\n`);
  };

  const insertPickedImage = (target: InsertTarget, url: string) => {
    insertText(target, `\n\n![image](${url})\n\n`);
    message.success(t('article:imageInserted'));
  };

  const openGif = (target: InsertTarget) => {
    setGifTarget(target);
    setGifOpen(true);
  };

  const insertGif = () => {
    const next = gifUrl.trim();
    if (!next) {
      message.warning(t('article:pasteGifFirst'));
      return;
    }
    insertText(gifTarget, `\n\n![GIF](${next})\n\n`);
    setGifUrl('');
    setGifOpen(false);
  };

  const loadEmbeds = async (type = embedType, keyword = embedKeyword) => {
    setEmbedLoading(true);
    try {
      const res: any = await getArticleList({
        page: 1,
        size: 20,
        manage: true,
        ...(type !== 'all' ? { type } : {}),
        ...(keyword.trim() ? { keyword: keyword.trim() } : {}),
      });
      setEmbedItems(res.data?.result || []);
    } finally {
      setEmbedLoading(false);
    }
  };

  const openEmbed = (type: EmbedType) => {
    setInsertOpen(false);
    setEmbedType(type);
    setEmbedKeyword('');
    setEmbedOpen(true);
    loadEmbeds(type, '');
  };

  const insertEmbed = (item: any) => {
    const itemTitle = item.title || stripMarkdown(item.content).slice(0, 40) || t('article:unnamedContent');
    const itemType = item.type === 'quick' ? t('article:quick') : t('article:post');
    const summary = stripMarkdown(item.description || item.content).slice(0, 96);
    const safeTitle = itemTitle.replace(/]/g, '\\]');
    const lines = [`> **${itemType} · [${safeTitle}](/article/${item.id})**`];
    if (summary) lines.push(`> ${summary}`);
    insertArticleText(`\n\n${lines.join('\n')}\n\n`);
    setEmbedOpen(false);
  };

  const buildArticlePayload = (isDraft: 0 | 1, values: any = {}) => {
    const nextDescription = values.description !== undefined
      ? values.description
      : (draftDescription || stripMarkdown(content).slice(0, 160));
    const nextCreateTime = values.createTime
      ? values.createTime.valueOf().toString()
      : (draftCreateTime || dayjs().valueOf().toString());

    return {
      ...(articleId && editingType !== 'quick' ? { id: articleId } : {}),
      title: title.trim() || (isDraft ? t('article:untitledDraft') : ''),
      description: nextDescription,
      cover: values.cover !== undefined ? values.cover : cover,
      content,
      cateIds: values.cateIds ?? draftCateIds,
      tagIds: values.tagIds ?? draftTagIds,
      type: 'post',
      isDraft,
      status: values.status ?? draftStatus ?? 'default',
      createTime: nextCreateTime,
    };
  };

  const rememberArticleMeta = (payload: any) => {
    setDraftDescription(payload.description || '');
    setDraftCateIds(payload.cateIds || []);
    setDraftTagIds(payload.tagIds || []);
    setDraftStatus(payload.status || 'default');
    setDraftCreateTime(payload.createTime);
  };

  const upsertArticle = async (payload: any) => {
    if (articleId && editingType !== 'quick') {
      await updateArticle(payload);
      return articleId;
    }

    const res: any = await createArticle(payload);
    const nextId = Number(res.data?.data ?? res.data);
    if (nextId) {
      setArticleId(nextId);
      setEditingType('post');
      navigate(`/compose?id=${nextId}`, { replace: true });
    }
    return nextId;
  };

  const saveDraft = async () => {
    if (!title.trim() && !content.trim() && !cover) {
      message.warning(t('article:draftEmptyWarning'));
      return;
    }

    setDraftSaving(true);
    try {
      const payload = buildArticlePayload(1, { ...form.getFieldsValue(), cover });
      await upsertArticle(payload);
      rememberArticleMeta(payload);
      setLastSavedAt(dayjs().format('HH:mm'));
      localStorage.removeItem(ARTICLE_DRAFT_KEY);
      localStorage.removeItem('compose_draft');
      localStorage.removeItem('compose_content');
      message.success(t('article:draftSaved'));
    } catch (err: any) {
      message.error(err?.message || t('article:draftSaveFailed'));
    } finally {
      setDraftSaving(false);
    }
  };

  const openPublish = () => {
    if (!title.trim()) {
      message.error(t('article:titleRequired'));
      return;
    }
    if (!content.trim()) {
      message.error(t('article:contentRequired'));
      return;
    }
    setPublishOpen(true);
  };

  const publishArticle = async () => {
    const values = await form.validateFields();
    setPublishing(true);
    try {
      const payload = buildArticlePayload(0, values);
      await upsertArticle(payload);
      rememberArticleMeta(payload);
      message.success(t('article:articlePublished'));
      localStorage.removeItem(ARTICLE_DRAFT_KEY);
      localStorage.removeItem('compose_draft');
      localStorage.removeItem('compose_content');
      navigate('/article');
    } finally {
      setPublishing(false);
    }
  };

  const publishQuick = async () => {
    if (!quickContent.trim()) {
      message.error(t('article:quickContentRequired'));
      return;
    }

    setPublishing(true);
    try {
      const quickTitle = stripMarkdown(quickContent).slice(0, 48) || t('article:untitledQuick');
      const payload = {
        ...(articleId && editingType === 'quick' ? { id: articleId } : {}),
        title: quickTitle,
        description: stripMarkdown(quickContent).slice(0, 160),
        content: quickContent,
        cateIds: quickCateIds,
        tagIds: quickTagIds,
        type: 'quick',
        isDraft: 0,
        status: 'default',
        createTime: dayjs().valueOf().toString(),
      };
      if (articleId && editingType === 'quick') await updateArticle(payload);
      else await createArticle(payload);
      message.success(t('article:quickPublished'));
      setQuickContent('');
      setQuickCateIds([]);
      setQuickTagIds([]);
      localStorage.removeItem(QUICK_DRAFT_KEY);
      setQuickOpen(false);
      if (editingType === 'quick') navigate('/article');
    } finally {
      setPublishing(false);
    }
  };

  const insertMenu = (
    <div className="compose-insert-menu">
      <ImagePicker
        dir="article"
        cropTitle={t('article:cropBodyImageTitle')}
        cropDescription={t('article:cropBodyImageDesc')}
        onChange={(url) => {
          insertPickedImage('article', url);
          setInsertOpen(false);
        }}
      >
        <button type="button" className="compose-insert-item" onClick={() => setInsertOpen(false)}>
          <PictureOutlined />
          <span>{t('article:media')}</span>
        </button>
      </ImagePicker>
      <button type="button" className="compose-insert-item" onClick={() => openGif('article')}>
        <FileGifOutlined />
        <span>GIF</span>
      </button>
      <button type="button" className="compose-insert-item" onClick={() => openEmbed('all')}>
        <LinkOutlined />
        <span>{t('article:posts')}</span>
      </button>
      <button type="button" className="compose-insert-item" onClick={() => openEmbed('post')}>
        <InfoCircleOutlined />
        <span>{t('article:post')}</span>
      </button>
      <button type="button" className="compose-insert-item" onClick={() => openEmbed('quick')}>
        <SmileOutlined />
        <span>{t('article:quick')}</span>
      </button>
      <div className="compose-insert-divider" />
      <button type="button" className="compose-insert-item" onClick={() => { insertArticleText('\n\n---\n\n'); setInsertOpen(false); }}>
        <MinusOutlined />
        <span>{t('article:divider')}</span>
      </button>
      <button type="button" className="compose-insert-item" onClick={() => { insertArticleText('\n\n```js\n\n```\n\n'); setInsertOpen(false); }}>
        <CodeOutlined />
        <span>{t('article:code')}</span>
      </button>
      <button type="button" className="compose-insert-item" onClick={() => { insertArticleText('\n\n$$\n\n$$\n\n'); setInsertOpen(false); }}>
        <FunctionOutlined />
        <span>LaTeX</span>
      </button>
      <button
        type="button"
        className="compose-insert-item"
        onClick={() => {
          insertArticleText(`\n\n| ${t('article:heading')} | ${t('article:content')} |\n| --- | --- |\n|  |  |\n\n`);
          setInsertOpen(false);
        }}
      >
        <TableOutlined />
        <span>{t('article:table')}</span>
      </button>
    </div>
  );

  return (
    <div className="compose-page">
      <div className="compose-topbar">
        <div className="compose-mode">
          <Segmented
            value={quickOpen ? 'quick' : 'post'}
            onChange={(value) => {
              if (value === 'quick') setQuickOpen(true);
              else setQuickOpen(false);
            }}
            options={[
              { value: 'post', label: t('article:modeWritePost') },
              { value: 'quick', label: t('article:modeWriteQuick') },
            ]}
          />
          <h2>{t('article:composeTitle')}</h2>
          <div className={`compose-draft-state ${articleId && editingType !== 'quick' ? 'is-saved' : ''}`}>
            <span className="compose-draft-dot" />
            <span>{articleId && editingType !== 'quick' ? `${t('article:draft')} #${articleId}` : t('article:unsavedDraft')}</span>
            {lastSavedAt && <em>{lastSavedAt}</em>}
          </div>
        </div>
        <Space className="compose-actions">
          <Button onClick={() => navigate('/article')}>{t('article:backToList')}</Button>
          <Button icon={<BiSave />} loading={draftSaving} onClick={saveDraft}>{t('article:saveDraft')}</Button>
          <Button onClick={() => setPreviewOpen(true)}>{t('article:preview')}</Button>
          <Button type="primary" icon={<AiOutlineSend />} onClick={openPublish}>{t('article:publish')}</Button>
        </Space>
      </div>

      <Spin spinning={articleLoading}>
        <div className="compose-editor-shell">
          <div className="compose-toolbar">
            <div className="compose-toolbar-group">
              <Tooltip title={t('article:bold')}>
                <Button type="text" className="compose-toolbar-icon" icon={<BoldOutlined />} onClick={() => wrapArticleText('**', '**', t('article:boldText'))} />
              </Tooltip>
              <Tooltip title={t('article:italic')}>
                <Button type="text" className="compose-toolbar-icon" icon={<ItalicOutlined />} onClick={() => wrapArticleText('*', '*', t('article:italicText'))} />
              </Tooltip>
              <Tooltip title={t('article:strike')}>
                <Button type="text" className="compose-toolbar-icon" icon={<StrikethroughOutlined />} onClick={() => wrapArticleText('~~', '~~', t('article:strikeText'))} />
              </Tooltip>
            </div>

            <div className="compose-style-menu">
              <Select
                value="body"
                variant="borderless"
                onSelect={handleStyleInsert}
                suffixIcon={<DownOutlined />}
                options={[
                  { value: 'body', label: t('article:body') },
                  { value: 'h2', label: t('article:heading') },
                  { value: 'h3', label: t('article:smallHeading') },
                ]}
              />
            </div>

            <div className="compose-toolbar-separator" />

            <div className="compose-toolbar-group">
              <Tooltip title={t('article:unorderedList')}>
                <Button type="text" className="compose-toolbar-icon" icon={<UnorderedListOutlined />} onClick={() => insertArticleText(`\n\n- ${t('article:listItem')}\n`)} />
              </Tooltip>
              <Tooltip title={t('article:orderedList')}>
                <Button type="text" className="compose-toolbar-icon" icon={<OrderedListOutlined />} onClick={() => insertArticleText(`\n\n1. ${t('article:listItem')}\n`)} />
              </Tooltip>
            </div>

            <div className="compose-toolbar-separator" />

            <div className="compose-toolbar-group">
              <Tooltip title={t('article:link')}>
                <Button type="text" className="compose-toolbar-icon" icon={<LinkOutlined />} onClick={() => wrapArticleText('[', '](https://)', t('article:linkText'))} />
              </Tooltip>
              <Tooltip title={t('article:emoji')}>
                <Button type="text" className="compose-toolbar-icon" icon={<SmileOutlined />} onClick={() => insertArticleText(':)')} />
              </Tooltip>
            </div>

            <div className="compose-toolbar-separator" />

            <Popover
              open={insertOpen}
              onOpenChange={setInsertOpen}
              trigger="click"
              placement="bottomLeft"
              content={insertMenu}
              overlayClassName="compose-insert-popover"
            >
              <Button type="text" className="compose-insert-trigger">
                {t('article:insert')} <DownOutlined />
              </Button>
            </Popover>

            <Tooltip title={t('article:markdownHelp')}>
              <Button type="text" className="compose-toolbar-icon" icon={<InfoCircleOutlined />} />
            </Tooltip>

            <div className="compose-counter">{t('article:wordCount', { count: articleCount })}</div>
          </div>

          <div className="compose-canvas">
            <textarea
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              className="compose-title-input"
              placeholder={t('article:titleInputPlaceholder')}
              rows={2}
            />
            <textarea
              ref={bodyRef}
              value={content}
              onChange={(event) => setContent(event.target.value)}
              className="compose-body-input"
              placeholder={t('article:bodyPlaceholder')}
            />
          </div>
        </div>
      </Spin>

      <Modal
        open={quickOpen}
        centered
        footer={null}
        title={null}
        width="min(920px, calc(100vw - 28px))"
        closeIcon={<CloseOutlined />}
        onCancel={() => setQuickOpen(false)}
        className="compose-writer-modal"
        maskClosable={false}
        destroyOnHidden={false}
      >
        <div className="compose-dialog quick-compose-dialog">
          <div className="compose-dialog-top">
            <strong className="compose-dialog-heading">{t('article:writeQuick')}</strong>
            <span className="compose-dialog-count">{t('article:charCount', { count: quickCount })}</span>
          </div>

          <div className="compose-dialog-main">
            <div className="compose-dialog-avatar" aria-hidden="true" />
            <textarea
              ref={quickRef}
              value={quickContent}
              onChange={(event) => setQuickContent(event.target.value)}
              className="compose-dialog-textarea"
              placeholder={t('article:quickPlaceholder')}
            />
          </div>

          <div className="compose-dialog-footer">
            <div className="compose-dialog-tools">
              <Tooltip title={t('article:insertImage')}>
                <ImagePicker
                  dir="quick"
                  cropTitle={t('article:cropQuickImageTitle')}
                  cropDescription={t('article:cropQuickImageDesc')}
                  onChange={(url) => insertPickedImage('quick', url)}
                >
                  <Button type="text" className="compose-dialog-icon" icon={<PictureOutlined />} />
                </ImagePicker>
              </Tooltip>
              <Tooltip title={t('article:insertGif')}>
                <Button type="text" className="compose-dialog-icon" icon={<FileGifOutlined />} onClick={() => openGif('quick')} />
              </Tooltip>
              <Tooltip title={t('article:insertEmoji')}>
                <Button type="text" className="compose-dialog-icon" icon={<SmileOutlined />} onClick={() => insertQuickText(':)')} />
              </Tooltip>
            </div>

            <div className="compose-dialog-taxonomy">
              <Select
                mode="multiple"
                maxTagCount="responsive"
                value={quickCateIds}
                onChange={setQuickCateIds}
                options={cates.map((cate: any) => ({ label: cate.name, value: cate.id }))}
                placeholder={t('article:categories')}
              />
              <Select
                mode="multiple"
                maxTagCount="responsive"
                value={quickTagIds}
                onChange={setQuickTagIds}
                options={tags.map((tag: any) => ({ label: tag.name, value: tag.id }))}
                placeholder={t('article:tags')}
              />
              <Button type="primary" icon={<AiOutlineSend />} loading={publishing} onClick={publishQuick}>
                {t('article:publish')}
              </Button>
            </div>
          </div>
        </div>
      </Modal>

      <Drawer
        title={t('article:publishArticle')}
        width={420}
        open={publishOpen}
        onClose={() => setPublishOpen(false)}
        footer={
          <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
            <Button onClick={() => setPublishOpen(false)}>{t('common:cancel')}</Button>
            <Button type="primary" icon={<AiOutlineSend />} loading={publishing} onClick={publishArticle}>{t('article:confirmPublish')}</Button>
          </Space>
        }
        styles={{ body: { paddingBottom: 88 } }}
      >
        <div className="compose-publish-summary">
          {cover && <img src={resolveFileUrl(cover)} alt="" />}
          <strong>{title || t('article:unnamedArticle')}</strong>
          <span>{stripMarkdown(content).slice(0, 110) || t('article:noSummary')}</span>
        </div>
        <Form
          form={form}
          layout="vertical"
          onValuesChange={(changed) => {
            if (Object.prototype.hasOwnProperty.call(changed, 'cover')) {
              setCover(changed.cover || '');
            }
          }}
        >
          <Form.Item name="description" label={t('article:description')}>
            <Input.TextArea rows={3} placeholder={t('article:descriptionPlaceholder')} />
          </Form.Item>
          <Form.Item name="cover" label={t('article:cover')}>
            <ImagePicker
              dir="cover"
              placeholder="/uploads/cover/..."
              cropAspect={3 / 2}
              cropTitle={t('article:cropCoverTitle')}
              cropDescription={t('article:cropCoverDesc')}
            />
          </Form.Item>
          {cover && (
            <Button size="small" onClick={() => updateCover('')} style={{ marginTop: -12, marginBottom: 16 }}>
              {t('article:removeCover')}
            </Button>
          )}
          <Form.Item name="cateIds" label={t('article:categories')}>
            <Select mode="multiple" options={cates.map((cate: any) => ({ label: cate.name, value: cate.id }))} />
          </Form.Item>
          <Form.Item name="tagIds" label={t('article:tags')}>
            <Select mode="multiple" options={tags.map((tag: any) => ({ label: tag.name, value: tag.id }))} />
          </Form.Item>
          <Form.Item name="createTime" label={t('article:publishTime')}>
            <DatePicker showTime style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="status" label={t('article:status')}>
            <Select
              options={[
                { value: 'default', label: t('article:default') },
                { value: 'no_home', label: t('article:noHome') },
                { value: 'hide', label: t('article:hide') },
              ]}
            />
          </Form.Item>
        </Form>
      </Drawer>

      <Modal
        title={t('article:preview')}
        open={previewOpen}
        onCancel={() => setPreviewOpen(false)}
        footer={null}
        width={960}
        destroyOnHidden
      >
        <Spin spinning={false}>
          <article className="admin-markdown-preview">
            <h1>{title || t('article:unnamedArticle')}</h1>
            {cover && <img src={resolveFileUrl(cover)} alt="" />}
            <div dangerouslySetInnerHTML={{ __html: renderAdminMarkdown(content) }} />
          </article>
        </Spin>
      </Modal>

      <Modal
        title={t('article:insertInternal')}
        open={embedOpen}
        onCancel={() => setEmbedOpen(false)}
        footer={null}
        width={720}
        destroyOnHidden
      >
        <div className="compose-embed-toolbar">
          <Segmented
            value={embedType}
            onChange={(value) => {
              const next = value as EmbedType;
              setEmbedType(next);
              loadEmbeds(next, embedKeyword);
            }}
            options={[
              { value: 'all', label: t('article:posts') },
              { value: 'post', label: t('article:post') },
              { value: 'quick', label: t('article:quick') },
            ]}
          />
          <Input.Search
            className="compose-embed-search"
            placeholder={t('article:embedSearchPlaceholder')}
            value={embedKeyword}
            onChange={(event) => setEmbedKeyword(event.target.value)}
            onSearch={(value) => loadEmbeds(embedType, value)}
            enterButton={t('common:search')}
            allowClear
          />
        </div>
        <List
          className="compose-embed-list"
          loading={embedLoading}
          dataSource={embedItems}
          locale={{ emptyText: <Empty description={t('article:noContentFound')} /> }}
          renderItem={(item: any) => {
            const itemTitle = item.title || stripMarkdown(item.content).slice(0, 40) || t('article:unnamedContent');
            const summary = stripMarkdown(item.description || item.content).slice(0, 88);
            return (
              <List.Item>
                <button type="button" className="compose-embed-item" onClick={() => insertEmbed(item)}>
                  {item.cover ? <img src={resolveFileUrl(item.cover)} alt="" /> : <span className="compose-embed-placeholder" aria-hidden="true" />}
                  <span>
                    <strong>{item.type === 'quick' ? t('article:quick') : t('article:post')} · {itemTitle}</strong>
                    <em>{summary || dayjs(Number(item.create_time || item.createTime || Date.now())).format('YYYY-MM-DD HH:mm')}</em>
                  </span>
                </button>
              </List.Item>
            );
          }}
        />
      </Modal>

      <Modal
        title={t('article:insertGif')}
        open={gifOpen}
        onCancel={() => setGifOpen(false)}
        onOk={insertGif}
        okText={t('article:insert')}
        cancelText={t('common:cancel')}
        destroyOnHidden
      >
        <Input value={gifUrl} onChange={(event) => setGifUrl(event.target.value)} placeholder={t('article:gifUrlPlaceholder')} />
      </Modal>
    </div>
  );
}
