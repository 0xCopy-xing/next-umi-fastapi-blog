# GitHub 上传指南

本项目由三个服务组成：Next.js 前台、Umi 管理后台和 FastAPI 接口。推荐使用 Git 将源码提交到 GitHub；ZIP 和 TAR.GZ 压缩包更适合作为备份或 GitHub Release 附件。

## 一、上传前准备

1. 注册并登录 [GitHub](https://github.com/)。
2. 点击右上角 `+`，选择 `New repository`。
3. 填写仓库名称，例如 `next-umi-fastapi-blog`。
4. 根据需要选择 `Public` 或 `Private`。
5. 不要勾选自动创建 README、`.gitignore` 或 License，因为本地项目已经包含这些文件。
6. 点击 `Create repository`。

项目压缩包已排除以下内容：

- `node_modules`、`.venv` 等本地依赖
- `.next`、`dist` 等构建产物
- `.local-logs`、`*.log` 等运行日志
- `.env`、`.env.local` 等敏感配置
- Python 缓存和编辑器临时文件

提交前仍应确认 `.env` 中的数据库密码、JWT 密钥等信息没有被手工复制到其他文件。仓库只应保留 `.env.example`。

## 二、推荐方式：使用 Git 上传源码

在 PowerShell 中进入项目目录：

```powershell
cd "D:\终极\next-umi-fastapi"
```

初始化仓库并创建第一次提交：

```powershell
git init
git add .
git status
git commit -m "Initial commit"
git branch -M main
```

将下面地址替换为 GitHub 创建页面显示的仓库地址：

```powershell
git remote add origin https://github.com/YOUR_NAME/YOUR_REPOSITORY.git
git push -u origin main
```

如果 GitHub 要求身份验证，请在弹出的浏览器窗口登录。GitHub 已不支持使用账户密码直接执行 Git 推送；可以使用浏览器授权、GitHub Desktop、SSH 密钥或 Personal Access Token。

上传后检查仓库首页，确认以下目录和文件存在：

- `blog/`
- `admin-umi/`
- `api-fastapi/`
- `scripts/`
- `.gitignore`
- `README.md`
- `PROJECT_INTRO_ZH_EN_JA.md`

同时确认仓库中不存在 `.env`、`node_modules`、`.venv`、`.next`、`dist` 和日志文件。

## 三、无需命令行：使用 GitHub Desktop

1. 安装并打开 [GitHub Desktop](https://desktop.github.com/)。
2. 登录 GitHub 账户。
3. 选择 `File` > `Add local repository`。
4. 选择项目目录 `D:\终极\next-umi-fastapi`。
5. 如果提示该目录不是 Git 仓库，选择创建仓库。
6. 在左下角填写提交说明，例如 `Initial commit`，然后点击 `Commit to main`。
7. 点击顶部的 `Publish repository`。
8. 选择仓库名称和公开范围，完成发布。

## 四、使用 GitHub 网页上传

GitHub 网页不会自动解压 ZIP 或 TAR.GZ。需要先在电脑上解压，然后上传解压后的源码文件。

1. 在新仓库页面点击 `uploading an existing file`。
2. 解压本项目的 ZIP 或 TAR.GZ。
3. 将解压后的项目文件和目录拖入上传区域。
4. 等待文件清单完成。
5. 填写提交说明，例如 `Initial project upload`。
6. 点击 `Commit changes`。

网页上传对文件数量和单个文件大小有限制。项目文件较多时，优先使用 Git 或 GitHub Desktop。

## 五、将压缩包作为 GitHub Release 附件

源码推送完成后，可以同时发布 ZIP 和 TAR.GZ：

1. 打开仓库首页。
2. 点击右侧 `Releases`。
3. 点击 `Create a new release`。
4. 创建标签，例如 `v1.0.0`。
5. Release 标题填写 `v1.0.0`。
6. 将两个压缩包拖入附件区域。
7. 填写版本说明并点击 `Publish release`。

GitHub 会自动为每个标签生成 Source code ZIP 和 TAR.GZ。手工上传的两个压缩包可作为经过清理和验证的发布包。

## 六、克隆后的启动方式

复制环境变量示例，并填写数据库与安全配置：

```powershell
Copy-Item api-fastapi\.env.example api-fastapi\.env
```

安装前台依赖：

```powershell
cd blog
npm install
```

安装管理后台依赖：

```powershell
cd ..\admin-umi
npm install
```

创建 Python 环境并安装接口依赖：

```powershell
cd ..\api-fastapi
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
```

返回项目根目录启动三个服务：

```powershell
cd ..
.\scripts\start-dev.ps1
```

默认地址：

- 前台：`http://localhost:9102`
- 管理后台：`http://localhost:9180/login`
- API 健康检查：`http://127.0.0.1:9105/health`

首次公开部署前，请修改默认管理员密码，设置高强度 `JWT_SECRET`，并为 `NEXT_PUBLIC_API_ORIGIN`、`BLOG_ORIGIN` 和 `ADMIN_ORIGIN` 配置真实域名。
