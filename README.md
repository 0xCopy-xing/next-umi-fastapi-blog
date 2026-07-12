# Next / Umi / FastAPI 纪念博客

一个前后端分离的多语言内容管理与纪念博客系统，由 Next.js 前台、Umi 管理后台、FastAPI 接口和 MySQL 数据库组成。

## 项目结构

| 服务 | 技术 | 默认端口 | 目录 |
| --- | --- | --- | --- |
| 前台 | Next.js 16 + React 19 | `9102` | `blog` |
| 管理后台 | Umi 4 + Ant Design 6 | `9180` | `admin-umi` |
| API | FastAPI + Python | `9105` | `api-fastapi` |
| 数据库 | MySQL 8.4 | `3306` | Docker volume 或已有数据库 |

## Docker 一键部署

Docker Desktop 或 Docker Engine 启动后，在项目根目录执行：

```bash
docker compose up -d --build
```

默认地址：

- 前台：<http://localhost:9102>
- 管理后台：<http://localhost:9180/login>
- API 健康检查：<http://localhost:9105/health>

首次启动会自动创建数据库结构，并导入 `api-fastapi/sql/current-data.sql` 中的公开文章、配置与引用图片。已有 Docker 数据卷不会被覆盖。

生产部署前必须复制 `.env.docker.example` 为 `.env`，修改数据库密码、`JWT_SECRET`、后台初始密码和全部公网域名。启动后使用 `docker compose ps` 检查服务状态，并访问上述健康检查地址确认 API 正常。

## 本地开发

准备好 MySQL、Node.js、npm 和 Python 后执行：

```powershell
.\scripts\start-dev.ps1
```

健康检查：

```powershell
.\scripts\health-check.ps1
```

停止本地服务：

```powershell
.\scripts\stop-dev.ps1
```

## 构建验证

```powershell
cd blog
npm run build

cd ..\admin-umi
npm run build

cd ..\api-fastapi
.\.venv\Scripts\python.exe -m compileall app
```

## 数据说明

- 文章、分类、标签、配置和上传文件存储在 MySQL。
- 上传文件二进制位于 `file_store.file_data`，通过 `/uploads/...` 提供访问。
- `schema.sql` 是数据库结构；`current-data.sql` 是新环境初始化用的公开数据快照。
- 删除或重建数据库前必须先备份。不要把 `.env`、私有 Token 或正式数据库备份提交到公开仓库。

## 主要功能

- 文章、草稿、短内容、分类、标签和置顶管理
- Markdown、代码高亮、KaTeX、评论和浏览统计
- 图片上传、裁切、文件分类与引用保护
- Hero、横幅、个人资料、社交链接与主题配置
- 站点 Logo 用于前台品牌与前台 favicon，后台使用独立图标
- 中文、英文、日文和韩文管理界面
- API Token 与外部发布接口

## 安全提示

本地体验默认账号为 `admin / 123456`。公开部署前必须设置 `APP_ENV=production`、至少 32 字符的 `JWT_SECRET` 和至少 12 位的后台密码，并使用 HTTPS。
