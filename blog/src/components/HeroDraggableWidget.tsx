'use client';

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
} from 'react';

type HeroDraggableWidgetProps = {
  id: string;
  className: string;
  children: ReactNode;
  x?: number;
  y?: number;
  rotation?: number;
  link?: string;
};

type DragState = {
  pointerId: number;
  pointerX: number;
  pointerY: number;
  startX: number;
  startY: number;
  bounds: {
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
  };
} | null;

const toNumber = (value: unknown) => {
  const next = Number(value);
  return Number.isFinite(next) ? next : 0;
};

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const snap = (value: number) => Math.round(value / 4) * 4;

const hashString = (value: string) => {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash * 31 + value.charCodeAt(i)) >>> 0;
  }
  return hash;
};

const fallbackPosition = (id: string, className: string) => {
  const hash = hashString(`${id}:${className}`);
  const indexMatch = id.match(/(\d+)$/);
  const index = indexMatch ? Number(indexMatch[1]) : hash % 5;

  if (className.includes('hero-sticker')) {
    const slots = [
      { x: -28, y: 8 },
      { x: -172, y: 94 },
      { x: 48, y: 172 },
      { x: -286, y: 210 },
      { x: -108, y: 292 },
    ];
    const slot = slots[index % slots.length];
    return {
      x: slot.x + ((hash % 37) - 18),
      y: slot.y + (((hash >> 5) % 29) - 14),
    };
  }

  if (className.includes('hero-mini-note')) {
    const slots = [
      { x: 0, y: 0 },
      { x: 132, y: 86 },
      { x: 28, y: 188 },
    ];
    const slot = slots[index % slots.length];
    return {
      x: slot.x + ((hash % 25) - 12),
      y: slot.y + (((hash >> 4) % 25) - 12),
    };
  }

  return {
    x: (hash % 120) - 60,
    y: ((hash >> 4) % 120) - 60,
  };
};

const dragBoundsFor = (element: HTMLElement, position: { x: number; y: number }) => {
  const container = element.closest('.home-hero-full') as HTMLElement | null;
  const containerRect = (container || document.documentElement).getBoundingClientRect();
  const rect = element.getBoundingClientRect();
  const margin = 14;

  let minX = position.x + containerRect.left + margin - rect.left;
  let maxX = position.x + containerRect.right - margin - rect.right;
  let minY = position.y + containerRect.top + margin - rect.top;
  let maxY = position.y + containerRect.bottom - margin - rect.bottom;

  if (minX > maxX) {
    minX = position.x - 80;
    maxX = position.x + 80;
  }
  if (minY > maxY) {
    minY = position.y - 80;
    maxY = position.y + 80;
  }

  return { minX, maxX, minY, maxY };
};

const externalAttrs = (url = '') => (
  url.startsWith('#') || url.startsWith('/')
    ? {}
    : { target: '_blank', rel: 'noreferrer' }
);

export default function HeroDraggableWidget({
  id,
  className,
  children,
  x,
  y,
  rotation = 0,
  link = '',
}: HeroDraggableWidgetProps) {
  const basePosition = useMemo(() => {
    const hasX = Number.isFinite(Number(x));
    const hasY = Number.isFinite(Number(y));
    const fallback = fallbackPosition(id, className);
    return {
      x: hasX ? toNumber(x) : fallback.x,
      y: hasY ? toNumber(y) : fallback.y,
    };
  }, [className, id, x, y]);
  const dragRef = useRef<DragState>(null);
  const draggedRef = useRef(false);
  const [isDragging, setIsDragging] = useState(false);
  const [position, setPosition] = useState(basePosition);

  useEffect(() => {
    setPosition(basePosition);
  }, [basePosition]);

  const startDrag = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;

    dragRef.current = {
      pointerId: event.pointerId,
      pointerX: event.clientX,
      pointerY: event.clientY,
      startX: position.x,
      startY: position.y,
      bounds: dragBoundsFor(event.currentTarget, position),
    };
    draggedRef.current = false;
    setIsDragging(true);

    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // 一部の埋め込みブラウザでは、短いタップ時に capture が拒否されることがある。
    }
    event.preventDefault();
    event.stopPropagation();
  };

  const moveDrag = (event: PointerEvent<HTMLElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    const dx = event.clientX - drag.pointerX;
    const dy = event.clientY - drag.pointerY;
    if (Math.abs(dx) + Math.abs(dy) > 3) {
      draggedRef.current = true;
    }

    setPosition({
      x: clamp(drag.startX + dx, drag.bounds.minX, drag.bounds.maxX),
      y: clamp(drag.startY + dy, drag.bounds.minY, drag.bounds.maxY),
    });
    event.preventDefault();
    event.stopPropagation();
  };

  const stopDrag = (event: PointerEvent<HTMLElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    const next = {
      x: snap(clamp(drag.startX + event.clientX - drag.pointerX, drag.bounds.minX, drag.bounds.maxX)),
      y: snap(clamp(drag.startY + event.clientY - drag.pointerY, drag.bounds.minY, drag.bounds.maxY)),
    };

    setPosition(next);
    dragRef.current = null;
    setIsDragging(false);
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      // ポインタが画面外に出た時点で capture が解放済みの場合がある。
    }
    event.preventDefault();
    event.stopPropagation();
  };

  const cancelClickAfterDrag = (event: MouseEvent<HTMLElement>) => {
    if (!draggedRef.current) return;
    event.preventDefault();
    event.stopPropagation();
    draggedRef.current = false;
  };

  const style = {
    transform: `translate3d(${position.x}px, ${position.y}px, 0) rotate(${rotation}deg)`,
  } satisfies CSSProperties;

  const props = {
    className: `${className}${isDragging ? ' is-dragging' : ''}`,
    style,
    onPointerDown: startDrag,
    onPointerMove: moveDrag,
    onPointerUp: stopDrag,
    onPointerCancel: stopDrag,
    onClickCapture: cancelClickAfterDrag,
  };

  if (link) {
    return (
      <a href={link} {...externalAttrs(link)} {...props}>
        {children}
      </a>
    );
  }

  return <div {...props}>{children}</div>;
}
