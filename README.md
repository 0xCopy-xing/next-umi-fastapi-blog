# 焦茶纪念档案 · 焦茶記念アーカイブ · Kohcha Memorial Archive

> 一个为了纪念、整理与长期保存焦茶相关内容而建立的多语言数字档案。
>
> 焦茶にまつわる記憶と作品を整理し、長く残すための多言語デジタルアーカイブです。
>
> A multilingual digital archive created to preserve, organize, and share memories and works related to Kohcha.

[中文](#中文) · [日本語](#日本語) · [English](#english)

---

## 中文

### 关于焦茶纪念档案

焦茶纪念档案不仅是一个博客，也是一座可以持续维护的数字纪念空间。它用于整理和保存焦茶相关的文章、图片、短记录、分类、标签与个人资料，让珍贵内容能够被安静地阅读、清晰地管理，并在未来继续传承。

系统采用前后端分离架构，提供面向访客的阅读前台、完整的内容管理后台、独立 API 服务和 MySQL 数据库，同时支持中文、日文、英文和韩文管理界面。

### 主要功能

- 焦茶相关纪念文章、图片与短记录的长期整理和保存
- 文章、草稿、分类、标签、置顶内容与发布状态管理
- Markdown、代码高亮、KaTeX、评论和浏览统计
- 图片上传、裁切、文件分类与引用保护
- Hero、横幅、个人资料、社交链接、主题和站点 Logo 配置
- 前台品牌与 favicon 动态配置，后台使用独立图标
- API Token 与外部内容发布接口

### 技术架构

| 服务 | 技术 | 默认端口 | 目录 |
| --- | --- | --- | --- |
| 前台博客 | Next.js 16 + React 19 | `9102` | `blog` |
| 管理后台 | Umi 4 + Ant Design 6 | `9180` | `admin-umi` |
| API 服务 | FastAPI + Python | `9105` | `api-fastapi` |
| 数据库 | MySQL 8.4 | `3306` | Docker volume 或已有数据库 |

### Docker 一键部署

安装并启动 Docker Desktop 或 Docker Engine，在项目根目录执行：

```bash
docker compose up -d --build
```

部署完成后访问：

- 前台：<http://localhost:9102>
- 管理后台：<http://localhost:9180/login>
- API 健康检查：<http://localhost:9105/health>

首次启动会自动创建数据库结构，并导入 `api-fastapi/sql/current-data.sql` 中的公开初始化数据。已有 Docker 数据卷不会被覆盖。

生产部署前，请将 `.env.docker.example` 复制为 `.env`，并修改数据库密码、`JWT_SECRET`、后台初始密码和全部公网域名：

```bash
docker compose ps
```

本地体验默认账号为 `admin / 123456`。该账号仅适合本地体验，禁止直接用于公网部署。

---

## 日本語

### 焦茶記念アーカイブについて

焦茶記念アーカイブは、単なるブログではなく、焦茶にまつわる文章、画像、短い記録、カテゴリー、タグ、プロフィールを整理し、長期的に保存するためのデジタルな記念空間です。大切な内容を静かに閲覧でき、管理画面から継続的に更新できます。

閲覧用フロントエンド、コンテンツ管理画面、独立した API、MySQL データベースを分離した構成で、中国語・日本語・英語・韓国語の管理画面に対応しています。

### 主な機能

- 焦茶に関する記念記事、画像、短い記録の整理と長期保存
- 記事、下書き、カテゴリー、タグ、固定表示、公開状態の管理
- Markdown、シンタックスハイライト、KaTeX、コメント、閲覧統計
- 画像アップロード、切り抜き、ファイル分類、参照保護
- Hero、バナー、プロフィール、SNS リンク、テーマ、サイトロゴの設定
- フロント側のブランドと favicon の動的設定、管理画面専用アイコン
- API Token と外部投稿 API

### 技術構成

- フロントエンド：Next.js 16 + React 19（ポート `9102`）
- 管理画面：Umi 4 + Ant Design 6（ポート `9180`）
- API：FastAPI + Python（ポート `9105`）
- データベース：MySQL 8.4（ポート `3306`）

### Docker でワンコマンド起動

Docker Desktop または Docker Engine を起動し、プロジェクトのルートで次を実行します。

```bash
docker compose up -d --build
```

起動後の URL：

- フロント：<http://localhost:9102>
- 管理画面：<http://localhost:9180/login>
- API ヘルスチェック：<http://localhost:9105/health>

初回起動時にデータベース構造と公開初期データが自動的に読み込まれます。既存の Docker データボリュームは上書きされません。

本番公開前に `.env.docker.example` を `.env` にコピーし、データベースパスワード、`JWT_SECRET`、管理者パスワード、公開ドメインを必ず変更してください。初期アカウント `admin / 123456` はローカル確認専用です。

---

## English

### About Kohcha Memorial Archive

Kohcha Memorial Archive is more than a blog. It is a maintainable digital memorial space for organizing and preserving articles, images, short records, categories, tags, and profile information related to Kohcha. Its purpose is to keep meaningful content readable, manageable, and available for the future.

The project uses a separated architecture with a public reading experience, a complete administration console, an independent API service, and a MySQL database. The administration interface supports Chinese, Japanese, English, and Korean.

### Key features

- Long-term preservation of memorial articles, images, and short records about Kohcha
- Article, draft, category, tag, pinned-content, and publication management
- Markdown, syntax highlighting, KaTeX, comments, and view statistics
- Image upload, cropping, file organization, and reference protection
- Configurable hero, banners, profile, social links, theme, and site logo
- Dynamic frontend branding and favicon with a separate admin icon
- API tokens and external publishing endpoints

### Technology stack

- Blog frontend: Next.js 16 + React 19 on port `9102`
- Admin console: Umi 4 + Ant Design 6 on port `9180`
- API service: FastAPI + Python on port `9105`
- Database: MySQL 8.4 on port `3306`

### One-command Docker deployment

Start Docker Desktop or Docker Engine, then run this command from the project root:

```bash
docker compose up -d --build
```

Open the services at:

- Blog: <http://localhost:9102>
- Admin console: <http://localhost:9180/login>
- API health check: <http://localhost:9105/health>

On the first start, the database schema and public seed data from `api-fastapi/sql/current-data.sql` are imported automatically. Existing Docker volumes are not overwritten.

Before a public deployment, copy `.env.docker.example` to `.env` and replace the database passwords, `JWT_SECRET`, initial administrator password, and public domain settings. The default `admin / 123456` account is for local evaluation only.

---

## 本地开发 · ローカル開発 · Local development

```powershell
.\scripts\start-dev.ps1
.\scripts\health-check.ps1
.\scripts\stop-dev.ps1
```

## 构建验证 · ビルド確認 · Build verification

```powershell
cd blog
npm run build

cd ..\admin-umi
npm run build

cd ..\api-fastapi
.\.venv\Scripts\python.exe -m compileall app
```

## 安全说明 · セキュリティ · Security

不要提交真实 `.env`、私有 Token、生产数据库备份或用户数据。公开部署必须启用 HTTPS，将 `APP_ENV` 设置为 `production`，使用至少 32 字符的 `JWT_SECRET` 和至少 12 位的管理员密码。

実際の `.env`、非公開 Token、本番データベースのバックアップ、ユーザーデータをコミットしないでください。本番環境では HTTPS、`APP_ENV=production`、32 文字以上の `JWT_SECRET`、12 文字以上の管理者パスワードを使用してください。

Never commit a real `.env`, private tokens, production database backups, or user data. Public deployments must use HTTPS, set `APP_ENV=production`, and use a `JWT_SECRET` of at least 32 characters together with an administrator password of at least 12 characters.
