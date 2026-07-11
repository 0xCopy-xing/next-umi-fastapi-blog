'use client';

import { useEffect, useRef } from 'react';

const API = `${process.env.NEXT_PUBLIC_API_ORIGIN || 'http://127.0.0.1:9105'}/api`;

export default function ArticleViewTracker({ articleId }: { articleId: string | number }) {
  const tracked = useRef(false);

  useEffect(() => {
    if (tracked.current) return;
    tracked.current = true;

    fetch(`${API}/article/${articleId}/view`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    }).catch(() => {
      // 閲覧記録は補助機能なので、通信失敗は画面に出さない。
    });
  }, [articleId]);

  return null;
}
