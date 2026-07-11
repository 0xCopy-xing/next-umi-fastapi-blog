# Project Introduction / 项目介绍 / プロジェクト紹介

## 中文

### Next + Umi + FastAPI 内容管理与纪念博客系统

这是一个前后端分离的多语言内容管理项目，由 Next.js 前台、Umi 管理后台和 FastAPI 接口组成。系统适用于个人作品归档、纪念站点、专题内容发布以及轻量级博客运营。

主要功能：

- 文章、草稿、分类和标签管理
- 置顶文章、短内容和专题横幅
- 图片上传、裁切、文件分类与引用保护
- 站点标题、Logo、副标题和页脚配置
- Logo 在前台品牌区域、管理后台和 favicon 之间共享
- 个人资料、头像和社交平台链接管理
- 多语言管理界面，支持中文、英文、日文和韩文
- Token 接口与基础权限控制
- 响应式前台和移动端管理导航

技术栈：

- 前台：Next.js 16、React 19、TypeScript
- 管理后台：Umi 4、React 19、Ant Design 6
- 接口：FastAPI、Python、MySQL
- 内容能力：Markdown、代码高亮、KaTeX

本地服务地址：

- 前台：`http://localhost:9102`
- 管理后台：`http://localhost:9180/login`
- API：`http://127.0.0.1:9105`

## English

### Next + Umi + FastAPI Content Management and Memorial Blog System

This is a decoupled, multilingual content management project built with a Next.js frontend, a Umi administration console, and a FastAPI backend. It is designed for personal archives, memorial websites, editorial collections, and lightweight blog publishing.

Key features:

- Article, draft, category, and tag management
- Pinned articles, quick posts, and themed banners
- Image upload, cropping, file organization, and reference protection
- Configurable site title, logo, subtitle, and footer
- A shared logo across the public brand, admin interface, and favicons
- Profile, avatar, and social-link management
- Multilingual admin interface with Chinese, English, Japanese, and Korean
- Token-based API access and basic permission controls
- Responsive public pages and mobile administration navigation

Technology stack:

- Frontend: Next.js 16, React 19, TypeScript
- Admin console: Umi 4, React 19, Ant Design 6
- Backend: FastAPI, Python, MySQL
- Content: Markdown, syntax highlighting, and KaTeX

Local service URLs:

- Frontend: `http://localhost:9102`
- Admin: `http://localhost:9180/login`
- API: `http://127.0.0.1:9105`

## 日本語

### Next + Umi + FastAPI コンテンツ管理・記念ブログシステム

本プロジェクトは、Next.js のフロントエンド、Umi の管理画面、FastAPI のバックエンドで構成された、フロントエンドとバックエンド分離型の多言語コンテンツ管理システムです。個人作品のアーカイブ、記念サイト、特集コンテンツ、軽量なブログ運営に利用できます。

主な機能：

- 記事、下書き、カテゴリー、タグの管理
- 記事の固定表示、ショート投稿、テーマバナー
- 画像のアップロード、トリミング、分類、参照中ファイルの保護
- サイト名、ロゴ、サブタイトル、フッターの設定
- 公開サイト、管理画面、favicon で共有されるサイトロゴ
- プロフィール、アバター、SNS リンクの管理
- 中国語、英語、日本語、韓国語に対応した管理画面
- API Token と基本的な権限制御
- レスポンシブな公開画面とモバイル対応の管理ナビゲーション

技術スタック：

- フロントエンド：Next.js 16、React 19、TypeScript
- 管理画面：Umi 4、React 19、Ant Design 6
- バックエンド：FastAPI、Python、MySQL
- コンテンツ：Markdown、シンタックスハイライト、KaTeX

ローカル環境の URL：

- フロントエンド：`http://localhost:9102`
- 管理画面：`http://localhost:9180/login`
- API：`http://127.0.0.1:9105`

## Repository Structure

```text
next-umi-fastapi/
├── blog/                 Next.js public frontend
├── admin-umi/            Umi administration console
├── api-fastapi/          FastAPI backend and SQL resources
├── scripts/              Local startup and health-check scripts
├── README.md             Development notes
├── GITHUB_UPLOAD_GUIDE.md
└── PROJECT_INTRO_ZH_EN_JA.md
```

## Security Notice

Do not commit `.env` files, database passwords, JWT secrets, private API tokens, uploaded user data, or production logs. Use the included `.env.example` files as configuration templates.
