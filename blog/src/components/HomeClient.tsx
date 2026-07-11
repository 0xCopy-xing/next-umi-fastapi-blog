'use client';

import '@/lib/i18n';
import { useTranslation } from 'react-i18next';
import Link from 'next/link';
import dayjs from 'dayjs';
import { assetUrl } from '@/lib/assets';
import { externalAttrs, initialsFor, normalizeProfileLinks } from '@/lib/profileLinks';
import HeroDraggableWidget from './HeroDraggableWidget';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, RefObject } from 'react';

const SCROLL_THRESHOLD = 260;
const VELOCITY_THRESHOLD = 0.72;
const WHEEL_RESET_DELAY = 180;
const HERO_LOCK_TOLERANCE = 10;
const BLOG_TOP_TOLERANCE = 18;
const SCROLL_TRANSITION_LOCK = 920;
const BOUNCE_RESET_DELAY = 170;
const MAX_BOUNCE_DISTANCE = 34;
const HOME_VIEW_KEY = 'hzj-home-view';

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const readMinutes = (article: any) => {
  const source = `${article.description || ''}${article.content || ''}`;
  return Math.max(1, Math.ceil(source.length / 500));
};

type FeedKey = 'posts' | 'articles' | 'quick' | 'media';

const feedKeys: FeedKey[] = ['posts', 'articles', 'quick', 'media'];

const getCreateTime = (item: any) => Number(item?.createTime || item?.create_time || 0);

const isQuickPost = (item: any) => item?.type === 'quick';

const hasCustomWidgetPosition = (widget: any) => {
  const x = Number(widget?.x);
  const y = Number(widget?.y);
  return Number.isFinite(x) && Number.isFinite(y) && (x !== 0 || y !== 0);
};

const extractMarkdownImages = (content = '') => {
  const matches = Array.from(content.matchAll(/!\[[^\]]*]\(([^)\s]+)(?:\s+["'][^"']*["'])?\)/g));
  return matches.map((match) => match[1]).filter(Boolean);
};

const stripMarkdownImages = (content = '') => (
  content
    .replace(/!\[[^\]]*]\(([^)\s]+)(?:\s+["'][^"']*["'])?\)/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
);

const platformLogo = (link: any) => (
  link.icon ? (
    <span
      className="profile-social-icon"
      style={{ '--profile-icon-url': `url("${link.icon}")` } as CSSProperties}
      aria-hidden="true"
    />
  ) : (
    <span aria-hidden="true">{initialsFor(link.name)}</span>
  )
);

const ProfileLinks = ({ links, className = '' }: { links: any[]; className?: string }) => (
  links.length > 0 ? (
    <div className={`profile-socials ${className}`} data-count={links.length}>
      {links.map((link, index) => (
        <a
          key={`${link.name}-${index}`}
          href={link.url}
          aria-label={link.name}
          title={link.name}
          {...externalAttrs(link.url)}
        >
          {platformLogo(link)}
        </a>
      ))}
    </div>
  ) : null
);

function useHeroScrollGate(
  heroRef: RefObject<HTMLElement | null>,
  contentRef: RefObject<HTMLDivElement | null>
) {
  const wheelIntentRef = useRef({ total: 0, lastAt: 0, direction: 0 });
  const touchRef = useRef({ startY: 0, lastY: 0, startAt: 0, activeZone: 'free' as 'hero' | 'blog-top' | 'free' });
  const lockedUntilRef = useRef(0);
  const bounceTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const compactViewport = window.matchMedia('(max-width: 767px)');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (compactViewport.matches || reducedMotion.matches) return;

    const prevent = (event: WheelEvent | TouchEvent) => {
      if (event.cancelable) event.preventDefault();
    };

    const resetWheelIntent = () => {
      wheelIntentRef.current = { total: 0, lastAt: 0, direction: 0 };
    };

    const getContentTop = () => contentRef.current?.offsetTop ?? window.innerHeight;
    const isInHeroGate = () => window.scrollY <= HERO_LOCK_TOLERANCE;
    const isAtBlogTopGate = () => {
      const contentTop = getContentTop();
      return window.scrollY > HERO_LOCK_TOLERANCE && window.scrollY <= contentTop + BLOG_TOP_TOLERANCE;
    };

    const setBounce = (distance: number) => {
      const content = contentRef.current;
      if (!content) return;

      const bounceY = clamp(distance, 8, MAX_BOUNCE_DISTANCE);
      if (bounceTimerRef.current) window.clearTimeout(bounceTimerRef.current);

      content.classList.add('is-bouncing');
      content.style.setProperty('--blog-bounce-y', `${bounceY}px`);

      bounceTimerRef.current = window.setTimeout(() => {
        content.style.setProperty('--blog-bounce-y', '0px');
        bounceTimerRef.current = window.setTimeout(() => {
          content.classList.remove('is-bouncing');
          bounceTimerRef.current = null;
        }, BOUNCE_RESET_DELAY);
      }, BOUNCE_RESET_DELAY);
    };

    const scrollToContent = () => {
      const top = getContentTop();
      lockedUntilRef.current = performance.now() + SCROLL_TRANSITION_LOCK;
      resetWheelIntent();
      window.scrollTo({ top, behavior: 'smooth' });
    };

    const scrollToHero = () => {
      lockedUntilRef.current = performance.now() + SCROLL_TRANSITION_LOCK;
      resetWheelIntent();
      window.scrollTo({ top: heroRef.current?.offsetTop ?? 0, behavior: 'smooth' });
    };

    const updateWheelIntent = (deltaY: number) => {
      const now = performance.now();
      const direction = Math.sign(deltaY);
      const wheelIntent = wheelIntentRef.current;

      if (now - wheelIntent.lastAt > WHEEL_RESET_DELAY || wheelIntent.direction !== direction) {
        wheelIntent.total = 0;
      }

      wheelIntent.total += Math.abs(deltaY);
      wheelIntent.lastAt = now;
      wheelIntent.direction = direction;

      return wheelIntent.total;
    };

    const handleWheel = (event: WheelEvent) => {
      const now = performance.now();
      if (now < lockedUntilRef.current) {
        prevent(event);
        return;
      }

      if (event.deltaY > 0 && isInHeroGate()) {
        prevent(event);
        const total = updateWheelIntent(event.deltaY);
        if (total >= SCROLL_THRESHOLD) scrollToContent();
        return;
      }

      if (event.deltaY < 0 && isAtBlogTopGate()) {
        prevent(event);
        const total = updateWheelIntent(event.deltaY);
        if (total >= SCROLL_THRESHOLD) {
          scrollToHero();
        } else {
          setBounce(total * 0.12);
        }
      }
    };

    const handleTouchStart = (event: TouchEvent) => {
      const touch = event.touches[0];
      if (!touch) return;

      touchRef.current = {
        startY: touch.clientY,
        lastY: touch.clientY,
        startAt: performance.now(),
        activeZone: isInHeroGate() ? 'hero' : isAtBlogTopGate() ? 'blog-top' : 'free',
      };
    };

    const handleTouchMove = (event: TouchEvent) => {
      const touch = event.touches[0];
      if (!touch) return;

      const now = performance.now();
      if (now < lockedUntilRef.current) {
        prevent(event);
        return;
      }

      const state = touchRef.current;
      const travel = state.startY - touch.clientY;
      const elapsed = Math.max(now - state.startAt, 1);
      const velocity = Math.abs(travel) / elapsed;
      state.lastY = touch.clientY;

      if (state.activeZone === 'hero' && travel > 0) {
        prevent(event);
        if (travel >= SCROLL_THRESHOLD || velocity >= VELOCITY_THRESHOLD) scrollToContent();
        return;
      }

      if (state.activeZone === 'blog-top' && travel < 0) {
        prevent(event);
        const distance = Math.abs(travel);
        if (distance >= SCROLL_THRESHOLD || velocity >= VELOCITY_THRESHOLD) {
          scrollToHero();
        } else {
          setBounce(distance * 0.32);
        }
      }
    };

    const handleTouchEnd = () => {
      const state = touchRef.current;
      const travel = state.startY - state.lastY;
      const elapsed = Math.max(performance.now() - state.startAt, 1);
      const velocity = Math.abs(travel) / elapsed;

      if (state.activeZone === 'hero' && travel > 0 && (travel >= SCROLL_THRESHOLD || velocity >= VELOCITY_THRESHOLD)) {
        scrollToContent();
      }

      if (state.activeZone === 'blog-top' && travel < 0) {
        if (Math.abs(travel) >= SCROLL_THRESHOLD || velocity >= VELOCITY_THRESHOLD) {
          scrollToHero();
        } else {
          setBounce(Math.abs(travel) * 0.28);
        }
      }
    };

    window.addEventListener('wheel', handleWheel, { passive: false });
    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: false });
    window.addEventListener('touchend', handleTouchEnd, { passive: true });

    return () => {
      window.removeEventListener('wheel', handleWheel);
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);
      if (bounceTimerRef.current) window.clearTimeout(bounceTimerRef.current);
    };
  }, [contentRef, heroRef]);
}

function useHomeViewRestore(contentRef: RefObject<HTMLDivElement | null>) {
  useLayoutEffect(() => {
    const content = contentRef.current;
    if (!content) return;

    const previousScrollRestoration = window.history.scrollRestoration;
    window.history.scrollRestoration = 'manual';

    const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
    const isReload = navigation?.type === 'reload';
    const savedView = window.sessionStorage.getItem(HOME_VIEW_KEY);

    if (isReload) {
      window.scrollTo({ top: savedView === 'hero' ? 0 : content.offsetTop, behavior: 'auto' });
      window.requestAnimationFrame(() => {
        window.dispatchEvent(new CustomEvent('hzj:home-view-restored', {
          detail: { view: savedView === 'hero' ? 'hero' : 'blog' },
        }));
      });
    }

    const rememberView = () => {
      const contentTop = contentRef.current?.offsetTop ?? window.innerHeight;
      window.sessionStorage.setItem(HOME_VIEW_KEY, window.scrollY < contentTop - BLOG_TOP_TOLERANCE ? 'hero' : 'blog');
    };

    window.addEventListener('pagehide', rememberView);
    return () => {
      rememberView();
      window.removeEventListener('pagehide', rememberView);
      window.history.scrollRestoration = previousScrollRestoration;
    };
  }, [contentRef]);
}

export default function HomeClient({ data }: { data: any }) {
  const { t } = useTranslation(['home', 'sidebar', 'nav']);
  const heroRef = useRef<HTMLElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);

  const {
    activeFeed, articles, mediaItems, feedItems, featuredItems = [], tags, categories, theme, user,
  } = data;
  const [featuredIndex, setFeaturedIndex] = useState(0);
  const [featuredFlip, setFeaturedFlip] = useState<{
    from: number;
    to: number;
    direction: 1 | -1;
  } | null>(null);
  const featuredCount = Math.min(featuredItems.length, 5);
  const activeFeaturedIndex = featuredCount > 0 ? featuredIndex % featuredCount : 0;
  const visibleFeaturedIndex = featuredFlip?.to ?? activeFeaturedIndex;
  const featured = featuredCount > 0 ? featuredItems[visibleFeaturedIndex] : null;
  const outgoingFeatured = featuredFlip ? featuredItems[featuredFlip.from] : null;
  const incomingFeatured = featuredFlip ? featuredItems[featuredFlip.to] : featured;

  const heroImage = theme.heroImage || '/img/site_header_1920.webp';
  const heroMobileImage = theme.heroMobileImage || '/img/site_header_800.webp';
  const heroHolo = theme.heroHolo !== false;
  const heroWidgetEnabled = theme.heroWidgetEnabled !== false;
  const heroNotesEnabled = theme.heroNotesEnabled === true;
  const heroStickerLabels = theme.heroStickerLabels === true;
  const profileImage = user?.avatar || theme.heroCenterImage || '';
  const profileName = user?.name || '焦茶';
  const profileText = user?.info || t('home:defaultProfileText');
  const heroGlassEffect = theme.heroGlassEffect || 'acrylic';
  const heroGlassOpacity = theme.heroGlassOpacity ?? 0.65;
  const heroTitleColor = theme.heroTitleColor || '#ffffff';
  const heroTextColor = theme.heroTextColor || '#ffffff';
  const heroLinkColor = theme.heroLinkColor || '#ffffff';
  const profileLinks = normalizeProfileLinks(user?.links);
  const heroStickers = theme.heroStickers || [
    { id: 'note-1', type: 'note', label: theme.heroNoteText || t('home:heroNote'), link: '', x: theme.heroNoteX || 0, y: theme.heroNoteY || 0 },
    { id: 'sticker-1', type: 'sticker', image: theme.heroStickerImage || '', label: theme.heroStickerLabel || t('home:stickerLabel'), link: '', x: theme.heroStickerX || 0, y: theme.heroStickerY || 0 },
  ];

  const feedLabels: Record<FeedKey, string> = {
    posts: t('home:posts'),
    articles: t('home:articles'),
    quick: t('home:quick'),
    media: t('home:media'),
  };

  useHeroScrollGate(heroRef, contentRef);
  useHomeViewRestore(contentRef);

  useEffect(() => {
    setFeaturedIndex(0);
    setFeaturedFlip(null);
  }, [featuredCount]);

  useEffect(() => {
    if (featuredCount <= 1 || featuredFlip) return;
    const timer = window.setInterval(() => {
      const from = activeFeaturedIndex;
      setFeaturedFlip({
        from,
        to: (from + 1) % featuredCount,
        direction: 1,
      });
    }, 5000);
    return () => window.clearInterval(timer);
  }, [activeFeaturedIndex, featuredCount, featuredFlip]);

  useEffect(() => {
    if (!featuredFlip) return;
    const timer = window.setTimeout(() => {
      setFeaturedIndex(featuredFlip.to);
      setFeaturedFlip(null);
    }, 760);
    return () => window.clearTimeout(timer);
  }, [featuredFlip]);

  const moveFeatured = (direction: 1 | -1) => {
    if (featuredCount <= 1 || featuredFlip) return;
    setFeaturedFlip({
      from: activeFeaturedIndex,
      to: (activeFeaturedIndex + direction + featuredCount) % featuredCount,
      direction,
    });
  };

  const jumpFeatured = (index: number) => {
    if (featuredCount <= 1 || featuredFlip || index === visibleFeaturedIndex) return;
    const forwardDistance = (index - activeFeaturedIndex + featuredCount) % featuredCount;
    const backwardDistance = (activeFeaturedIndex - index + featuredCount) % featuredCount;
    setFeaturedFlip({
      from: activeFeaturedIndex,
      to: index,
      direction: forwardDistance <= backwardDistance ? 1 : -1,
    });
  };

  const renderFeaturedPage = (
    item: any,
    index: number,
    className = '',
    showDots = false,
    ariaHidden = false,
  ) => {
    if (!item) return null;
    const category = item?.cateList?.[0]?.name || t('home:project');
    const cover = item?.cover || '/img/default_cover.webp';

    return (
      <div className={`featured-page ${className}`} aria-hidden={ariaHidden || undefined}>
        <div className="featured-copy">
          <span className="featured-pin">{t('home:pinned')}</span>
          <h2>{item.title}</h2>
          <p>{item.description || item.content?.slice(0, 118) || ''}</p>
          <div className="featured-meta">
            <span>{dayjs(getCreateTime(item)).format('YYYY-MM-DD')}</span>
            <span>{category}</span>
          </div>
          <Link href={`/article/${item.id}`} className="featured-read">{t('home:readMore')} <span>→</span></Link>
        </div>
        <div className="featured-image">
          <img src={assetUrl(cover)} alt="" />
          {showDots && (
            <div className="featured-dots" aria-label={t('home:featuredDots')}>
              {featuredItems.slice(0, 5).map((dotItem: any, dotIndex: number) => (
                <button
                  type="button"
                  key={dotItem.id || dotIndex}
                  className={dotIndex === index ? 'is-active' : ''}
                  aria-label={t('home:featuredDot', { index: dotIndex + 1 })}
                  disabled={Boolean(featuredFlip)}
                  onClick={() => jumpFeatured(dotIndex)}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      <section id="top" className="home-hero-full" ref={heroRef}>
        <picture>
          <source srcSet={assetUrl(heroMobileImage)} media="(max-width: 768px)" />
          <img src={assetUrl(heroImage)} alt="" className="home-hero-image" />
        </picture>
        <div className="home-hero-shade" />
        {heroHolo && <div className="home-hero-holo" />}
        {heroWidgetEnabled && (
          <div className="home-hero-widgets">
            {heroStickers.filter((sticker: any) => sticker.type !== 'note' || heroNotesEnabled).map((sticker: any, index: number) => {
              const stickerId = sticker.id || `${sticker.type || 'sticker'}-${index}`;
              return sticker.type === 'note' ? (
                <HeroDraggableWidget
                  key={stickerId}
                  id={stickerId}
                  className="home-hero-widget hero-mini-note"
                  x={hasCustomWidgetPosition(sticker) ? sticker.x : undefined}
                  y={hasCustomWidgetPosition(sticker) ? sticker.y : undefined}
                  rotation={-5}
                  link={sticker.link}
                >
                  <span />
                  {sticker.label && <strong>{sticker.label}</strong>}
                </HeroDraggableWidget>
              ) : (
                <HeroDraggableWidget
                  key={stickerId}
                  id={stickerId}
                  className="home-hero-widget hero-sticker hero-sticker--photo"
                  x={hasCustomWidgetPosition(sticker) ? sticker.x : undefined}
                  y={hasCustomWidgetPosition(sticker) ? sticker.y : undefined}
                  rotation={6}
                  link={sticker.link}
                >
                  <span className="hero-tape" />
                  {sticker.image && <img src={assetUrl(sticker.image)} alt="" />}
                  {heroStickerLabels && sticker.label && <strong>{sticker.label}</strong>}
                </HeroDraggableWidget>
              );
            })}
            <div
              className="hero-profile-card"
              data-glass={heroGlassEffect}
              style={{
                '--hero-glass-opacity': String(heroGlassOpacity),
                '--hero-title-color': heroTitleColor,
                '--hero-text-color': heroTextColor,
                '--hero-link-color': heroLinkColor,
              } as CSSProperties}
            >
              <span className="hero-tape hero-tape--gold" />
              <div className="hero-profile-avatar">
                {profileImage ? <img src={assetUrl(profileImage)} alt="" /> : <span aria-hidden="true">{profileName.slice(0, 1)}</span>}
              </div>
              <strong>{profileName}</strong>
              <p>{profileText}</p>
              <ProfileLinks links={profileLinks} className="hero-profile-links" />
            </div>
          </div>
        )}
        <a href="#browse" className="hero-start-read">
          <span>{t('home:startRead')}</span>
          <em>↓</em>
        </a>
      </section>

      <div className="home-content home-layout" ref={contentRef}>
        <aside className="home-left">
          <div className="home-sticky-stack">
            <div className="home-sticky-scroll space-y-4">
              <div className="profile-panel soft-rise">
                <div className="profile-avatar">
                  {profileImage ? <img src={assetUrl(profileImage)} alt="" /> : <span aria-hidden="true">{profileName.slice(0, 1)}</span>}
                </div>
                <h3>{profileName}</h3>
                <p>{profileText}</p>
                <ProfileLinks links={profileLinks} />
                <div className="profile-stats">
                  <Link href="/" aria-label={t('sidebar:articles')}>
                    <strong>{articles.length}</strong>
                    <span>{t('sidebar:articles')}</span>
                  </Link>
                  <Link href="/categories" aria-label={t('sidebar:categories')}>
                    <strong>{categories.length}</strong>
                    <span>{t('sidebar:categories')}</span>
                  </Link>
                  <Link href="/tags" aria-label={t('sidebar:tags')}>
                    <strong>{tags.length}</strong>
                    <span>{t('sidebar:tags')}</span>
                  </Link>
                </div>
              </div>

              <div className="side-panel">
                <h4>{t('sidebar:categories')}</h4>
                <div className="side-link-list">
                  {categories.map((category: any) => (
                    <Link key={category.id} href={`/cate/${category.id}`}>
                      <span>{category.icon || '◆'}</span>{category.name}
                    </Link>
                  ))}
                </div>
              </div>

              <div className="side-panel">
                <h4>{t('sidebar:tags')}</h4>
                <div className="tag-cloud">
                  {tags.slice(0, 20).map((tag: any) => (
                    <Link key={tag.id} href={`/tag/${tag.id}`}>{tag.name}</Link>
                  ))}
                </div>
              </div>

            </div>
          </div>
        </aside>

        <main className="home-main">
          <section id="browse" className="featured-browser" aria-label={t('home:featured')}>
            {featured ? (
              <div
                className={`featured-card soft-rise${featuredFlip ? ' is-flipping' : ''}`}
                data-roll-direction={featuredFlip?.direction === -1 ? 'prev' : 'next'}
              >
                <button
                  type="button"
                  className="featured-arrow featured-arrow-left"
                  aria-label={t('home:prev')}
                  disabled={featuredCount <= 1 || Boolean(featuredFlip)}
                  onClick={() => moveFeatured(-1)}
                >‹</button>
                {featuredFlip && renderFeaturedPage(outgoingFeatured, featuredFlip.from, 'featured-page-out', false, true)}
                {renderFeaturedPage(
                  incomingFeatured,
                  visibleFeaturedIndex,
                  featuredFlip ? 'featured-page-in' : '',
                  true,
                )}
                <button
                  type="button"
                  className="featured-arrow featured-arrow-right"
                  aria-label={t('home:next')}
                  disabled={featuredCount <= 1 || Boolean(featuredFlip)}
                  onClick={() => moveFeatured(1)}
                >›</button>
              </div>
            ) : (
              <div className="featured-card featured-card-empty">{t('home:noFeatured')}</div>
            )}
          </section>

          <div className="home-tabs" role="tablist" aria-label={t('home:filter')}>
            {feedKeys.map((key) => {
              const href = key === 'posts' ? '/' : `/?feed=${key}`;
              const active = activeFeed === key;
              return active ? (
                <span key={key} className="home-tab-link is-active" role="tab" aria-selected="true">{feedLabels[key]}</span>
              ) : (
                <Link key={key} href={href} scroll={false} className="home-tab-link" role="tab">{feedLabels[key]}</Link>
              );
            })}
          </div>

          {activeFeed === 'media' ? (
            mediaItems.length === 0 ? (
              <p className="empty-state">{t('home:noMedia')}</p>
            ) : (
              <div className="media-grid">
                {mediaItems.map((item: any, index: number) => (
                  <Link key={item.id} href={item.href} className="media-card soft-rise" style={{ animationDelay: `${index * 35}ms` }}>
                    <img src={assetUrl(item.src)} alt="" />
                    <span>{t(`home:${item.typeKey || 'media'}`)}</span>
                    <strong>{item.title || t('home:media')}</strong>
                  </Link>
                ))}
              </div>
            )
          ) : (
            <>
              {feedItems.length === 0 && <p className="empty-state">{activeFeed === 'quick' ? t('home:noQuick') : t('home:noPosts')}</p>}
              <div className="post-stack">
                {feedItems.map((article: any, index: number) => {
                  const isQuick = isQuickPost(article);
                  const rawQuickText = article.content || article.description || article.title || '';
                  const quickText = stripMarkdownImages(rawQuickText);
                  const quickImages = isQuick ? [...extractMarkdownImages(article.content || ''), ...(article.cover ? [article.cover] : [])].filter(Boolean) : [];
                  const quickPreviewImages = [...new Set(quickImages)].slice(0, 3);
                  const description = article.description || stripMarkdownImages(article.content || '').slice(0, 118) || '';
                  const category = isQuick ? t('home:quickPost') : article.cateList?.[0]?.name || t('home:daily');
                  const cover = article.cover || '';
                  const hasCover = Boolean(cover);
                  return (
                    <Link
                      key={`${article.type || 'post'}-${article.id}`}
                      href={`/article/${article.id}`}
                      className={`${isQuick ? 'quick-post-card' : 'koharu-post-card'} soft-rise group ${!isQuick && hasCover ? (index % 2 === 1 ? 'koharu-post-card--right-cover' : 'koharu-post-card--left-cover') : !isQuick ? 'koharu-post-card--no-cover' : ''}`}
                      style={{ animationDelay: `${index * 70}ms` }}
                    >
                      {!isQuick && hasCover && (
                        <div className="koharu-cover">
                          <img src={assetUrl(cover)} alt="" />
                        </div>
                      )}
                      {isQuick ? (
                        <>
                          <div className="quick-avatar">
                            {profileImage ? <img src={assetUrl(profileImage)} alt="" /> : <span aria-hidden="true">{profileName.slice(0, 1)}</span>}
                          </div>
                          <div className="quick-body">
                            <div className="quick-meta">
                              <strong>{t('home:quickPost')}</strong>
                              <span>@memory</span>
                              <span>{dayjs(getCreateTime(article)).format('MM-DD HH:mm')}</span>
                            </div>
                            {quickText && <p>{quickText}</p>}
                            {quickPreviewImages.length > 0 && (
                              <div className="quick-thumbnails" data-count={quickPreviewImages.length}>
                                {quickPreviewImages.map((src: string, imageIndex: number) => (
                                  <span key={`${src}-${imageIndex}`}>
                                    <img src={assetUrl(src)} alt="" loading="lazy" />
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        </>
                      ) : (
                        <div className="koharu-body">
                          <div className="koharu-meta">
                            <span className="koharu-meta-category">{category}</span>
                            <span>{dayjs(getCreateTime(article)).format('YYYY-MM-DD')}</span>
                            <span>{(quickText || article.description || '').length || 120} {t('home:words')}</span>
                            <span>{readMinutes(article)} {t('home:minRead')}</span>
                          </div>
                          <h2>{article.title}</h2>
                          <p>{description}</p>
                          {(article.video_url || article.videoUrl) && <div className="video-pill">{t('home:videoEmbed')}</div>}
                          <div className="koharu-footer">
                            <span className="more-button">{t('home:more')}</span>
                          </div>
                        </div>
                      )}
                    </Link>
                  );
                })}
              </div>
            </>
          )}
        </main>
      </div>

    </>
  );
}
