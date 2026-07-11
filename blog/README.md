# Blog Frontend

Next.js 製の公開サイトです。焦茶記念アーカイブの Hero、記事一覧、記事詳細、プロフィール、アーカイブ表示を担当します。

## Scripts

```powershell
npm.cmd run dev
npm.cmd run build
npm.cmd run start
npm.cmd run lint
```

## Environment

```env
NEXT_PUBLIC_API_ORIGIN=http://127.0.0.1:9105
```

## Notes

- 公開コンテンツは API から取得します。
- `/public/img` は初期表示用のフォールバック画像です。
- `/public/icons/social` はプロフィールリンク用の内蔵アイコンです。
- コメントや UI 補足のコードコメントは日本語で書きます。
