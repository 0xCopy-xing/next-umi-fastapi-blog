import hashlib
import json
import os
import secrets
import time
import uuid
from contextlib import asynccontextmanager, contextmanager
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any
from urllib.parse import unquote

import bcrypt
import jwt
import pymysql
from fastapi import Depends, FastAPI, File, Form, Header, HTTPException, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, Response
from pymysql.cursors import DictCursor
from dotenv import load_dotenv


DEFAULT_MESSAGE = "正常に処理しました"
BASE_DIR = Path(__file__).resolve().parents[1]
load_dotenv(BASE_DIR / ".env")


def env(name: str, fallback: str = "") -> str:
    return os.getenv(name, fallback)


APP_ENV = env("APP_ENV", "production").strip().lower()
JWT_SECRET = env("JWT_SECRET").strip()
if not JWT_SECRET:
    if APP_ENV in {"development", "test"}:
        JWT_SECRET = secrets.token_urlsafe(48)
    else:
        raise RuntimeError("JWT_SECRET must be configured outside development")
if len(JWT_SECRET) < 32:
    raise RuntimeError("JWT_SECRET must contain at least 32 characters")

MAX_UPLOAD_BYTES = max(1, int(env("MAX_UPLOAD_BYTES", str(10 * 1024 * 1024))))
MAX_FILES_PER_UPLOAD = max(1, int(env("MAX_FILES_PER_UPLOAD", "20")))
ALLOWED_UPLOAD_MIME_TYPES = {
    "image/jpeg",
    "image/png",
    "image/gif",
    "image/webp",
    "image/svg+xml",
    "audio/mpeg",
    "audio/ogg",
    "audio/wav",
    "video/mp4",
    "video/webm",
}


def result(data: Any = None, message: str = DEFAULT_MESSAGE, code: int = 200) -> dict[str, Any]:
    return {"code": code, "message": message, "data": data}


def now_ms() -> str:
    return str(int(time.time() * 1000))


@contextmanager
def db():
    conn = pymysql.connect(
        host=env("DB_HOST", "127.0.0.1"),
        port=int(env("DB_PORT", "3306")),
        user=env("DB_USERNAME", "root"),
        password=env("DB_PASSWORD", ""),
        database=env("DB_NAME", "hzj_blog_v2"),
        charset="utf8mb4",
        cursorclass=DictCursor,
        autocommit=False,
    )
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def one(sql: str, params: tuple[Any, ...] = ()) -> dict[str, Any] | None:
    with db() as conn:
        with conn.cursor() as cur:
            cur.execute(sql, params)
            return cur.fetchone()


def many(sql: str, params: tuple[Any, ...] = ()) -> list[dict[str, Any]]:
    with db() as conn:
        with conn.cursor() as cur:
            cur.execute(sql, params)
            return list(cur.fetchall())


def execute(sql: str, params: tuple[Any, ...] = ()) -> int:
    with db() as conn:
        with conn.cursor() as cur:
            return cur.execute(sql, params)


def parse_json(value: Any, fallback: Any = None) -> Any:
    if value is None:
        return fallback
    if isinstance(value, (dict, list)):
        return value
    try:
        return json.loads(str(value))
    except Exception:
        return fallback if fallback is not None else value


ARTICLE_ALIASES = {
    "video_url": "videoUrl",
    "create_time": "createTime",
    "extra_config": "extraConfig",
    "is_draft": "isDraft",
    "is_del": "isDel",
    "pinned_at": "pinnedAt",
    "week_views": "weekViews",
}

CATE_ALIASES = {
    "create_time": "createTime",
    "extra_config": "extraConfig",
}


def add_aliases(row: dict[str, Any], aliases: dict[str, str]) -> dict[str, Any]:
    for src, dest in aliases.items():
        if src in row and dest not in row:
            row[dest] = row[src]
    return row


def normalize_article(row: dict[str, Any] | None) -> dict[str, Any] | None:
    if row is None:
        return None
    add_aliases(row, ARTICLE_ALIASES)
    row["cateList"] = article_cates(int(row["id"]))
    row["tagList"] = article_tags(int(row["id"]))
    return row


def normalize_cate(row: dict[str, Any]) -> dict[str, Any]:
    return add_aliases(row, CATE_ALIASES)


def article_cates(article_id: int) -> list[dict[str, Any]]:
    rows = many(
        "SELECT c.* FROM cate c JOIN article_cate ac ON c.id=ac.cate_id WHERE ac.article_id=%s ORDER BY c.`order` ASC, c.id ASC",
        (article_id,),
    )
    return [normalize_cate(row) for row in rows]


def article_tags(article_id: int) -> list[dict[str, Any]]:
    return many("SELECT t.* FROM tag t JOIN article_tag at ON t.id=at.tag_id WHERE at.article_id=%s ORDER BY t.name", (article_id,))


def ensure_article_config_schema() -> None:
    execute(
        "CREATE TABLE IF NOT EXISTS article_view_log ("
        "id INT AUTO_INCREMENT PRIMARY KEY,"
        "article_id INT NOT NULL,"
        "ip VARCHAR(64),"
        "view_at DATETIME NOT NULL,"
        "INDEX idx_article_view_article (article_id),"
        "INDEX idx_article_view_at (view_at),"
        "INDEX idx_article_view_ip (ip)"
        ") ENGINE=InnoDB DEFAULT CHARSET=utf8mb4"
    )
    for column, alter_sql in (
        ("pinned", "ALTER TABLE article_config ADD COLUMN pinned TINYINT DEFAULT 0"),
        ("pinned_at", "ALTER TABLE article_config ADD COLUMN pinned_at VARCHAR(255)"),
    ):
        row = one(
            "SELECT COUNT(*) AS total FROM INFORMATION_SCHEMA.COLUMNS "
            "WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'article_config' AND COLUMN_NAME = %s",
            (column,),
        )
        if not row or int(row["total"]) == 0:
            execute(alter_sql)


def ensure_article_config(article_id: int) -> None:
    execute(
        "INSERT IGNORE INTO article_config (article_id, status, is_draft, is_del) VALUES (%s, 'default', 0, 0)",
        (article_id,),
    )


def article_order(sort: str | None) -> str:
    mode = (sort or "latest").strip()
    if mode == "week_views":
        return "ORDER BY COALESCE(w.week_views, 0) DESC, a.create_time DESC"
    if mode == "total_views":
        return "ORDER BY COALESCE(a.view, 0) DESC, a.create_time DESC"
    if mode == "hot":
        return "ORDER BY (COALESCE(w.week_views, 0) * 3 + COALESCE(a.view, 0)) DESC, a.create_time DESC"
    if mode == "pinned":
        return "ORDER BY COALESCE(c.pinned, 0) DESC, COALESCE(c.pinned_at, '0') DESC, a.create_time DESC"
    return "ORDER BY a.create_time DESC"


def article_list(
    page: int = 1,
    size: int = 10,
    type_: str | None = None,
    keyword: str | None = None,
    status: str | None = None,
    is_draft: int | None = None,
    manage: bool = False,
    sort: str | None = None,
) -> dict[str, Any]:
    ensure_article_config_schema()
    page = max(page, 1)
    size = max(1, min(size, 100))
    where = ["COALESCE(c.is_del, 0) = 0"]
    params: list[Any] = []

    if not manage:
        where.append("COALESCE(c.is_draft, 0) = 0")
        where.append("COALESCE(c.status, 'default') != 'hide'")

    if type_:
        where.append("a.type = %s")
        params.append(type_.strip())
    elif not manage:
        where.append("a.type != 'quick'")

    if status:
        where.append("COALESCE(c.status, 'default') = %s")
        params.append(status.strip())

    if is_draft is not None:
        where.append("COALESCE(c.is_draft, 0) = %s")
        params.append(1 if int(is_draft) == 1 else 0)

    if keyword:
        like = f"%{keyword.strip()}%"
        where.append("(a.title LIKE %s OR a.description LIKE %s OR a.content LIKE %s)")
        params.extend([like, like, like])

    where_sql = " WHERE " + " AND ".join(where)
    join_sql = (
        " FROM article a LEFT JOIN article_config c ON a.id = c.article_id "
        "LEFT JOIN (SELECT article_id, COUNT(*) AS week_views FROM article_view_log "
        "WHERE view_at >= DATE_SUB(NOW(), INTERVAL 7 DAY) GROUP BY article_id) w ON a.id = w.article_id"
    )
    select_sql = (
        "SELECT a.*, COALESCE(c.status, 'default') AS status, COALESCE(c.is_draft, 0) AS is_draft, "
        "COALESCE(c.is_del, 0) AS is_del, COALESCE(c.pinned, 0) AS pinned, c.pinned_at AS pinned_at, "
        "COALESCE(w.week_views, 0) AS week_views"
    )
    rows = many(
        f"{select_sql}{join_sql}{where_sql} {article_order(sort)} LIMIT %s OFFSET %s",
        tuple(params + [size, (page - 1) * size]),
    )
    total_row = one(f"SELECT COUNT(*) AS total FROM article a LEFT JOIN article_config c ON a.id = c.article_id{where_sql}", tuple(params))
    return {
        "result": [normalize_article(row) for row in rows],
        "total": int(total_row["total"]) if total_row else 0,
        "page": page,
        "size": size,
    }


def replace_relations(article_id: int, cate_ids: Any, tag_ids: Any) -> None:
    with db() as conn:
        with conn.cursor() as cur:
            if isinstance(cate_ids, list):
                cur.execute("DELETE FROM article_cate WHERE article_id=%s", (article_id,))
                for cate_id in cate_ids:
                    cur.execute("INSERT IGNORE INTO article_cate (article_id, cate_id) VALUES (%s,%s)", (article_id, int(cate_id)))
            if isinstance(tag_ids, list):
                cur.execute("DELETE FROM article_tag WHERE article_id=%s", (article_id,))
                for tag_id in tag_ids:
                    cur.execute("INSERT IGNORE INTO article_tag (article_id, tag_id) VALUES (%s,%s)", (article_id, int(tag_id)))


def extract_article_payload(body: dict[str, Any]) -> dict[str, Any]:
    type_ = body.get("type") or "post"
    title = (body.get("title") or "").strip()
    if not title and type_ == "quick":
        content = (body.get("content") or "").strip()
        title = content[:48] if content else "Quick note"
    if not title:
        raise HTTPException(status_code=400, detail=result(None, "タイトルを入力してください", 400))
    return {
        "id": body.get("id"),
        "title": title,
        "type": type_,
        "description": body.get("description") or "",
        "content": body.get("content") or "",
        "cover": body.get("cover") or "",
        "video_url": body.get("video_url") or body.get("videoUrl") or "",
        "status": body.get("status") or "default",
        "is_draft": int(body.get("is_draft", body.get("isDraft", 0)) or 0),
        "create_time": str(body.get("create_time") or body.get("createTime") or now_ms()),
        "cate_ids": body.get("cateIds"),
        "tag_ids": body.get("tagIds"),
    }


def hash_password(raw: str) -> str:
    return bcrypt.hashpw(raw.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(raw: str, stored: str | None) -> bool:
    if not stored:
        return False
    if stored.startswith(("$2a$", "$2b$", "$2y$")):
        try:
            return bcrypt.checkpw(raw.encode("utf-8"), stored.encode("utf-8"))
        except (ValueError, TypeError):
            return False
    return hashlib.md5(raw.encode("utf-8")).hexdigest().lower() == stored.lower()


def jwt_token(user_id: int, username: str) -> str:
    ttl = int(env("JWT_TTL_SECONDS", "604800"))
    now = datetime.now(tz=timezone.utc)
    payload = {"sub": str(user_id), "username": username, "iat": now, "exp": now + timedelta(seconds=ttl)}
    return jwt.encode(payload, JWT_SECRET, algorithm="HS256")


def _user_from_authorization(authorization: str | None) -> dict[str, Any] | None:
    if not authorization or not authorization.startswith("Bearer "):
        return None
    token = authorization[7:].strip()
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=["HS256"])
        user_id = int(payload["sub"])
    except Exception:
        return None
    row = one("SELECT id, username, name, email, avatar, info FROM user WHERE id=%s", (user_id,))
    return row if row else None


def optional_user(authorization: str | None = Header(None)) -> dict[str, Any] | None:
    return _user_from_authorization(authorization)


def current_user(authorization: str | None = Header(None)) -> dict[str, Any]:
    user = _user_from_authorization(authorization)
    if not user:
        raise HTTPException(status_code=401, detail=result(None, "ログインしてください", 401))
    return user


def management_user(manage: bool = False, user: dict[str, Any] | None = Depends(optional_user)) -> dict[str, Any] | None:
    if manage and not user:
        raise HTTPException(status_code=401, detail=result(None, "ログインしてください", 401))
    return user


def ensure_secure_admin_password() -> None:
    if APP_ENV != "production":
        return
    row = one("SELECT id, password FROM user WHERE username=%s", ("admin",))
    if not row or not verify_password("123456", row.get("password")):
        return
    bootstrap_password = env("ADMIN_PASSWORD").strip()
    if len(bootstrap_password) < 12:
        raise RuntimeError("ADMIN_PASSWORD must be set to at least 12 characters before production startup")
    execute("UPDATE user SET password=%s WHERE id=%s", (hash_password(bootstrap_password), row["id"]))


def extract_stored_name(path: str) -> str:
    normalized = unquote((path or "").replace("\\", "/").split("?", 1)[0].split("#", 1)[0])
    if "/uploads/" in normalized:
        normalized = normalized.split("/uploads/", 1)[1]
    return normalized.rsplit("/", 1)[-1].strip()


def build_upload_url(dir_name: str | None, stored_name: str | None) -> str:
    clean_dir = (dir_name or "image").replace("\\", "/").strip("/")
    return f"/uploads/{clean_dir or 'image'}/{stored_name}" if stored_name else ""


def collect_file_references() -> dict[str, int]:
    refs: dict[str, int] = {}

    def add_from_text(value: Any) -> None:
        if not value:
            return
        text = str(value)
        marker = "/uploads/"
        start = text.find(marker)
        while start >= 0:
            end = len(text)
            for stop in ['"', "'", ")", "<", ">", " ", "\n", "\r", "\t"]:
                idx = text.find(stop, start)
                if idx >= 0:
                    end = min(end, idx)
            stored = extract_stored_name(text[start:end])
            if stored:
                refs[stored] = refs.get(stored, 0) + 1
            start = text.find(marker, start + 1)

    scan_sets = [
        ("SELECT a.cover, a.content, a.video_url, a.extra_config FROM article a LEFT JOIN article_config c ON a.id = c.article_id WHERE COALESCE(c.is_del, 0) = 0", ["cover", "content", "video_url", "extra_config"]),
        ("SELECT value FROM web_config", ["value"]),
        ("SELECT icon, url, extra_config FROM cate", ["icon", "url", "extra_config"]),
        ("SELECT avatar, extra_config FROM user", ["avatar", "extra_config"]),
    ]
    for sql, fields in scan_sets:
        try:
            for row in many(sql):
                for field in fields:
                    add_from_text(row.get(field))
        except Exception:
            continue
    return refs


@asynccontextmanager
async def lifespan(_: FastAPI):
    ensure_secure_admin_password()
    yield


app = FastAPI(title="HZJ Memorial Blog API", version="1.0.0", lifespan=lifespan)
origins = [
    env("BLOG_ORIGIN", "http://localhost:9102"),
    env("ADMIN_ORIGIN", "http://localhost:9180"),
    "http://localhost:9002",
    "http://localhost:5175",
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health() -> dict[str, Any]:
    try:
        database = one("SELECT 1 AS ok")
    except Exception as exc:
        raise HTTPException(status_code=503, detail="database unavailable") from exc
    return {"ok": bool(database and database.get("ok") == 1), "database": "ready", "time": now_ms()}


@app.post("/api/auth/login")
def login(body: dict[str, Any]) -> dict[str, Any]:
    username = str(body.get("username") or "").strip()
    password = str(body.get("password") or "")
    row = one("SELECT * FROM user WHERE username=%s", (username,))
    if not row or not verify_password(password, row.get("password")):
        return JSONResponse(status_code=401, content=result(None, "ユーザー名またはパスワードが正しくありません", 401))
    if row.get("password") and not str(row["password"]).startswith(("$2a$", "$2b$", "$2y$")):
        execute("UPDATE user SET password=%s WHERE id=%s", (hash_password(password), row["id"]))
    user = {k: v for k, v in row.items() if k != "password"}
    return result({"token": jwt_token(int(row["id"]), username), "user": user}, "ログインしました")


@app.get("/api/auth/me")
def me(user: dict[str, Any] = Depends(current_user)) -> dict[str, Any]:
    return result(user)


@app.post("/api/auth/password")
def change_password(body: dict[str, Any], user: dict[str, Any] = Depends(current_user)) -> dict[str, Any]:
    current_password = str(body.get("currentPassword") or body.get("current_password") or "")
    new_password = str(body.get("newPassword") or body.get("new_password") or "")
    if len(new_password) < 12:
        return result(None, "新しいパスワードは12文字以上で入力してください", 400)
    row = one("SELECT password FROM user WHERE id=%s", (user["id"],))
    if not row or not verify_password(current_password, row.get("password")):
        return result(None, "現在のパスワードが正しくありません", 400)
    execute("UPDATE user SET password=%s WHERE id=%s", (hash_password(new_password), user["id"]))
    return result("パスワードを変更しました")


@app.get("/api/article")
def get_articles(
    page: int = 1,
    size: int = 10,
    type: str | None = None,
    keyword: str | None = None,
    status: str | None = None,
    isDraft: int | None = None,
    is_draft: int | None = None,
    sort: str | None = None,
    manage: bool = False,
    _: dict[str, Any] | None = Depends(management_user),
) -> dict[str, Any]:
    return result(article_list(page, size, type, keyword, status, isDraft if isDraft is not None else is_draft, manage, sort))


@app.get("/api/article/quick")
def quick_list(page: int = 1, size: int = 20) -> dict[str, Any]:
    return result(article_list(page, size, "quick", manage=False)["result"])


@app.get("/api/article/hot")
def hot_articles() -> dict[str, Any]:
    data = article_list(1, 3, "post", manage=False, sort="total_views")["result"]
    return result(data)


@app.get("/api/article/pinned")
def pinned_articles() -> dict[str, Any]:
    ensure_article_config_schema()
    rows = many(
        "SELECT a.*, COALESCE(c.status, 'default') AS status, COALESCE(c.is_draft, 0) AS is_draft, "
        "COALESCE(c.is_del, 0) AS is_del, COALESCE(c.pinned, 0) AS pinned, c.pinned_at AS pinned_at "
        "FROM article a LEFT JOIN article_config c ON a.id=c.article_id "
        "WHERE COALESCE(c.is_del, 0)=0 AND COALESCE(c.is_draft, 0)=0 AND COALESCE(c.status, 'default')!='hide' "
        "AND a.type='post' AND COALESCE(c.pinned, 0)=1 "
        "ORDER BY COALESCE(c.pinned_at, '0') DESC, a.create_time DESC LIMIT 5"
    )
    return result([normalize_article(row) for row in rows])


@app.get("/api/article/cate/{cate_id}")
def articles_by_cate(cate_id: int, page: int = 1, size: int = 10) -> dict[str, Any]:
    ensure_article_config_schema()
    page = max(page, 1)
    size = max(1, min(size, 100))
    rows = many(
        "SELECT a.*, COALESCE(c.status, 'default') AS status, COALESCE(c.is_draft, 0) AS is_draft, COALESCE(c.is_del, 0) AS is_del "
        "FROM article a JOIN article_cate ac ON a.id=ac.article_id LEFT JOIN article_config c ON a.id=c.article_id "
        "WHERE ac.cate_id=%s AND COALESCE(c.is_del, 0)=0 AND COALESCE(c.is_draft, 0)=0 AND COALESCE(c.status, 'default')!='hide' "
        "ORDER BY a.create_time DESC LIMIT %s OFFSET %s",
        (cate_id, size, (page - 1) * size),
    )
    return result([normalize_article(row) for row in rows])


@app.get("/api/article/tag/{tag_id}")
def articles_by_tag(tag_id: int, page: int = 1, size: int = 10) -> dict[str, Any]:
    ensure_article_config_schema()
    page = max(page, 1)
    size = max(1, min(size, 100))
    rows = many(
        "SELECT a.*, COALESCE(c.status, 'default') AS status, COALESCE(c.is_draft, 0) AS is_draft, COALESCE(c.is_del, 0) AS is_del "
        "FROM article a JOIN article_tag at ON a.id=at.article_id LEFT JOIN article_config c ON a.id=c.article_id "
        "WHERE at.tag_id=%s AND COALESCE(c.is_del, 0)=0 AND COALESCE(c.is_draft, 0)=0 AND COALESCE(c.status, 'default')!='hide' "
        "ORDER BY a.create_time DESC LIMIT %s OFFSET %s",
        (tag_id, size, (page - 1) * size),
    )
    return result([normalize_article(row) for row in rows])


@app.get("/api/article/stats")
def article_stats(range: str = "month", _: dict[str, Any] = Depends(current_user)) -> dict[str, Any]:
    ensure_article_config_schema()
    filter_sql = {
        "day": "AND v.view_at >= DATE_SUB(NOW(), INTERVAL 1 DAY)",
        "week": "AND v.view_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)",
        "month": "AND v.view_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)",
    }.get(range, "")
    ranking = many(
        "SELECT a.id, a.title, c.name AS cate_name, COUNT(v.id) AS views "
        f"FROM article a LEFT JOIN article_view_log v ON a.id = v.article_id {filter_sql} "
        "LEFT JOIN article_config cfg ON a.id = cfg.article_id "
        "LEFT JOIN article_cate ac ON a.id = ac.article_id "
        "LEFT JOIN cate c ON ac.cate_id = c.id "
        "WHERE COALESCE(cfg.is_del, 0)=0 "
        "GROUP BY a.id, a.title, c.name ORDER BY views DESC LIMIT 10"
    )
    hourly = many(
        "SELECT HOUR(v.view_at) AS hour, COUNT(*) AS views FROM article_view_log v "
        "WHERE v.view_at >= DATE_SUB(NOW(), INTERVAL 30 DAY) GROUP BY HOUR(v.view_at) ORDER BY hour"
    )
    daily = many(
        "SELECT DATE(v.view_at) AS date, COUNT(*) AS views FROM article_view_log v "
        "WHERE v.view_at >= DATE_SUB(NOW(), INTERVAL 30 DAY) GROUP BY DATE(v.view_at) ORDER BY date"
    )
    for row in daily:
        if hasattr(row.get("date"), "isoformat"):
            row["date"] = row["date"].isoformat()
    today_views = one("SELECT COUNT(*) AS total FROM article_view_log WHERE DATE(view_at) = CURDATE()") or {"total": 0}
    today_new = one(
        "SELECT COUNT(DISTINCT ip) AS total FROM article_view_log WHERE DATE(view_at) = CURDATE() "
        "AND ip != '' AND ip IS NOT NULL "
        "AND ip NOT IN (SELECT DISTINCT ip FROM article_view_log WHERE DATE(view_at) < CURDATE() AND ip != '' AND ip IS NOT NULL)"
    ) or {"total": 0}
    today_old = one(
        "SELECT COUNT(DISTINCT ip) AS total FROM article_view_log WHERE DATE(view_at) = CURDATE() "
        "AND ip != '' AND ip IS NOT NULL "
        "AND ip IN (SELECT DISTINCT ip FROM article_view_log WHERE DATE(view_at) < CURDATE() AND ip != '' AND ip IS NOT NULL)"
    ) or {"total": 0}
    return result(
        {
            "ranking": ranking,
            "hourly": hourly,
            "dailyTrend": daily,
            "visitorStats": {
                "todayViews": int(today_views["total"]),
                "todayNewIp": int(today_new["total"]),
                "todayOldIp": int(today_old["total"]),
            },
        }
    )


@app.get("/api/article/{article_id}")
def get_article(article_id: int, manage: bool = False, _: dict[str, Any] | None = Depends(management_user)) -> dict[str, Any]:
    ensure_article_config_schema()
    sql = (
        "SELECT a.*, COALESCE(c.status, 'default') AS status, COALESCE(c.is_draft, 0) AS is_draft, "
        "COALESCE(c.is_del, 0) AS is_del, COALESCE(c.pinned, 0) AS pinned, c.pinned_at AS pinned_at "
        "FROM article a LEFT JOIN article_config c ON a.id = c.article_id "
        "WHERE a.id=%s AND COALESCE(c.is_del, 0)=0"
    )
    params: tuple[Any, ...] = (article_id,)
    if not manage:
        sql += " AND COALESCE(c.is_draft, 0)=0 AND COALESCE(c.status, 'default')!='hide'"
    row = one(sql, params)
    if not row:
        return result(None, "記事が見つかりません", 404)
    return result(normalize_article(row))


@app.post("/api/article/{article_id}/view")
def record_view(article_id: int, request: Request) -> dict[str, Any]:
    ip = request.headers.get("x-forwarded-for") or (request.client.host if request.client else "")
    ip = ip.split(",")[0].strip()
    with db() as conn:
        with conn.cursor() as cur:
            cur.execute("INSERT INTO article_view_log (article_id, ip, view_at) VALUES (%s,%s,NOW())", (article_id, ip))
            cur.execute("UPDATE article SET view = COALESCE(view, 0) + 1 WHERE id=%s", (article_id,))
    return result("ok")


@app.post("/api/article")
def create_article(body: dict[str, Any], _: dict[str, Any] = Depends(current_user)) -> dict[str, Any]:
    ensure_article_config_schema()
    payload = extract_article_payload(body)
    with db() as conn:
        with conn.cursor() as cur:
            cur.execute(
                "INSERT INTO article (title, type, description, content, cover, video_url, create_time) VALUES (%s,%s,%s,%s,%s,%s,%s)",
                (
                    payload["title"],
                    payload["type"],
                    payload["description"],
                    payload["content"],
                    payload["cover"],
                    payload["video_url"],
                    payload["create_time"],
                ),
            )
            article_id = int(cur.lastrowid)
            cur.execute(
                "INSERT INTO article_config (article_id, status, is_draft, is_del) VALUES (%s,%s,%s,0)",
                (article_id, payload["status"], payload["is_draft"]),
            )
    replace_relations(article_id, payload["cate_ids"], payload["tag_ids"])
    return result(article_id, "作成しました")


@app.patch("/api/article")
def update_article(body: dict[str, Any], _: dict[str, Any] = Depends(current_user)) -> dict[str, Any]:
    ensure_article_config_schema()
    payload = extract_article_payload(body)
    article_id = int(payload["id"] or 0)
    if not article_id:
        return result(None, "IDを入力してください", 400)
    with db() as conn:
        with conn.cursor() as cur:
            cur.execute(
                "UPDATE article SET title=%s, type=%s, description=%s, content=%s, cover=%s, video_url=%s, create_time=%s WHERE id=%s",
                (
                    payload["title"],
                    payload["type"],
                    payload["description"],
                    payload["content"],
                    payload["cover"],
                    payload["video_url"],
                    payload["create_time"],
                    article_id,
                ),
            )
            cur.execute(
                "INSERT IGNORE INTO article_config (article_id, status, is_draft, is_del) VALUES (%s, 'default', 0, 0)",
                (article_id,),
            )
            cur.execute(
                "UPDATE article_config SET status=%s, is_draft=%s WHERE article_id=%s",
                (payload["status"], payload["is_draft"], article_id),
            )
    replace_relations(article_id, payload["cate_ids"], payload["tag_ids"])
    return result("更新しました")


@app.delete("/api/article/{article_id}")
def delete_article(article_id: int, _: dict[str, Any] = Depends(current_user)) -> dict[str, Any]:
    ensure_article_config(article_id)
    execute("UPDATE article_config SET is_del=1 WHERE article_id=%s", (article_id,))
    return result("削除しました")


@app.post("/api/article/batch-delete")
def batch_delete(body: dict[str, Any], _: dict[str, Any] = Depends(current_user)) -> dict[str, Any]:
    ids = body.get("ids") or []
    for article_id in ids:
        ensure_article_config(int(article_id))
        execute("UPDATE article_config SET is_del=1 WHERE article_id=%s", (int(article_id),))
    return result("一括削除しました")


@app.patch("/api/article/{article_id}/pinned")
def set_pinned(article_id: int, body: dict[str, Any], _: dict[str, Any] = Depends(current_user)) -> dict[str, Any]:
    ensure_article_config(article_id)
    pinned = body.get("pinned") in (True, 1, "1", "true", "True")
    if pinned:
        execute("UPDATE article_config SET pinned=1, pinned_at=%s WHERE article_id=%s", (now_ms(), article_id))
    else:
        execute("UPDATE article_config SET pinned=0, pinned_at=NULL WHERE article_id=%s", (article_id,))
    return result("ok")


@app.get("/api/cate")
def cate_list(pattern: str = "list", type: str | None = None) -> dict[str, Any]:
    params: list[Any] = []
    sql = "SELECT * FROM cate"
    if type:
        sql += " WHERE type=%s"
        params.append(type)
    sql += " ORDER BY `order` ASC, id ASC"
    rows = [normalize_cate(row) for row in many(sql, tuple(params))]
    if pattern == "tree":
        roots = [row for row in rows if int(row.get("level") or 1) <= 1]
        children = [row for row in rows if int(row.get("level") or 1) > 1]
        for root in roots:
            root["children"] = children
        return result({"result": roots})
    return result({"result": rows})


@app.get("/api/cate/article/count")
def cate_article_count() -> dict[str, Any]:
    rows = many(
        "SELECT c.id, c.name, c.type, COUNT(ac.article_id) AS count, COUNT(ac.article_id) AS articleCount "
        "FROM cate c LEFT JOIN article_cate ac ON c.id=ac.cate_id WHERE c.type='cate' GROUP BY c.id, c.name, c.type"
    )
    return result(rows)


@app.get("/api/cate/{cate_id}")
def cate_get(cate_id: int) -> dict[str, Any]:
    row = one("SELECT * FROM cate WHERE id=%s", (cate_id,))
    return result(normalize_cate(row) if row else None, "取得しました", 200 if row else 404)


@app.post("/api/cate")
def cate_create(body: dict[str, Any], _: dict[str, Any] = Depends(current_user)) -> dict[str, Any]:
    execute(
        "INSERT INTO cate (name, icon, url, mark, level, type, enabled, pinned, `order`) VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s)",
        (
            body.get("name"),
            body.get("icon"),
            body.get("url"),
            body.get("mark"),
            body.get("level") or 1,
            body.get("type") or "cate",
            body.get("enabled", 1),
            body.get("pinned", 0),
            body.get("order", 0),
        ),
    )
    return result("作成しました")


@app.patch("/api/cate")
def cate_update(body: dict[str, Any], _: dict[str, Any] = Depends(current_user)) -> dict[str, Any]:
    if not body.get("id"):
        return result(None, "IDを入力してください", 400)
    execute(
        "UPDATE cate SET name=COALESCE(%s,name), icon=COALESCE(%s,icon), url=COALESCE(%s,url), mark=COALESCE(%s,mark), "
        "level=COALESCE(%s,level), type=COALESCE(%s,type), enabled=COALESCE(%s,enabled), pinned=COALESCE(%s,pinned), `order`=COALESCE(%s,`order`) WHERE id=%s",
        (
            body.get("name"),
            body.get("icon"),
            body.get("url"),
            body.get("mark"),
            body.get("level"),
            body.get("type"),
            body.get("enabled"),
            body.get("pinned"),
            body.get("order"),
            body.get("id"),
        ),
    )
    return result("更新しました")


@app.delete("/api/cate/{cate_id}")
def cate_delete(cate_id: int, _: dict[str, Any] = Depends(current_user)) -> dict[str, Any]:
    execute("DELETE FROM cate WHERE id=%s", (cate_id,))
    return result("削除しました")


@app.post("/api/tag/list")
def tag_list() -> dict[str, Any]:
    return result(many("SELECT * FROM tag ORDER BY name"))


@app.get("/api/tag/article/count")
def tag_article_count() -> dict[str, Any]:
    rows = many(
        "SELECT t.*, COUNT(at.article_id) AS count FROM tag t LEFT JOIN article_tag at ON t.id=at.tag_id GROUP BY t.id, t.name ORDER BY count DESC"
    )
    return result(rows)


@app.post("/api/tag")
def tag_create(body: dict[str, Any], _: dict[str, Any] = Depends(current_user)) -> dict[str, Any]:
    execute("INSERT IGNORE INTO tag (name) VALUES (%s)", (body.get("name"),))
    return result("作成しました")


@app.delete("/api/tag/{tag_id}")
def tag_delete(tag_id: int, _: dict[str, Any] = Depends(current_user)) -> dict[str, Any]:
    with db() as conn:
        with conn.cursor() as cur:
            cur.execute("DELETE FROM article_tag WHERE tag_id=%s", (tag_id,))
            cur.execute("DELETE FROM tag WHERE id=%s", (tag_id,))
    return result("削除しました")


@app.get("/api/banner")
def banner_list() -> dict[str, Any]:
    return result(many("SELECT * FROM banner ORDER BY `order` ASC"))


@app.post("/api/banner")
def banner_create(body: dict[str, Any], _: dict[str, Any] = Depends(current_user)) -> dict[str, Any]:
    execute("INSERT INTO banner (text, link, `order`) VALUES (%s,%s,%s)", (body.get("text"), body.get("link"), body.get("order", 0)))
    return result("作成しました")


@app.patch("/api/banner")
def banner_update(body: dict[str, Any], _: dict[str, Any] = Depends(current_user)) -> dict[str, Any]:
    execute(
        "UPDATE banner SET text=%s, link=%s, enabled=%s, `order`=%s WHERE id=%s",
        (body.get("text"), body.get("link"), body.get("enabled", 1), body.get("order", 0), body.get("id")),
    )
    return result("更新しました")


@app.delete("/api/banner/{banner_id}")
def banner_delete(banner_id: int, _: dict[str, Any] = Depends(current_user)) -> dict[str, Any]:
    execute("DELETE FROM banner WHERE id=%s", (banner_id,))
    return result("削除しました")


@app.get("/api/web_config/name/{name}")
def get_config(name: str) -> dict[str, Any]:
    row = one("SELECT * FROM web_config WHERE name=%s", (name,))
    if row:
        row["value"] = parse_json(row.get("value"), None)
    return result(row, "取得しました")


@app.patch("/api/web_config/json/name/{name}")
def update_config(name: str, body: dict[str, Any], _: dict[str, Any] = Depends(current_user)) -> dict[str, Any]:
    payload = json.dumps(body.get("data"), ensure_ascii=False)
    affected = execute("UPDATE web_config SET value=%s WHERE name=%s", (payload, name))
    if affected == 0:
        execute("INSERT INTO web_config (name, value, notes) VALUES (%s,%s,%s)", (name, payload, name))
    return result("ok")


@app.get("/api/file/dirs")
def file_dirs(_: dict[str, Any] = Depends(current_user)) -> dict[str, Any]:
    return result(many("SELECT dir AS name, COUNT(*) AS count FROM file_store GROUP BY dir ORDER BY dir"))


@app.get("/api/file/list")
def file_list(dir: str = "image", _: dict[str, Any] = Depends(current_user)) -> dict[str, Any]:
    ref_map = collect_file_references()
    rows = many(
        "SELECT id, filename, stored_name, mime_type, file_size, dir, create_time FROM file_store WHERE dir=%s ORDER BY id DESC",
        (dir.strip("/") or "image",),
    )
    data = []
    for row in rows:
        url = build_upload_url(row.get("dir"), row.get("stored_name"))
        data.append(
            {
                "id": row["id"],
                "name": row["filename"],
                "storedName": row["stored_name"],
                "mimeType": row["mime_type"],
                "size": row["file_size"],
                "dir": row["dir"],
                "url": url,
                "refCount": ref_map.get(row["stored_name"], 0),
                "createTime": row["create_time"],
                "create_time": row["create_time"],
            }
        )
    return result(data)


@app.get("/api/file/all")
def file_all(_: dict[str, Any] = Depends(current_user)) -> dict[str, Any]:
    rows = many("SELECT id, stored_name, filename, mime_type, dir FROM file_store ORDER BY id DESC")
    return result([{"id": row["id"], "url": build_upload_url(row["dir"], row["stored_name"]), "name": row["filename"], "dir": row["dir"]} for row in rows])


@app.get("/api/file/content")
def file_content(filePath: str, _: dict[str, Any] = Depends(current_user)) -> Response:
    stored = extract_stored_name(filePath)
    row = one("SELECT file_data, mime_type FROM file_store WHERE stored_name=%s", (stored,)) if stored else None
    if not row:
        raise HTTPException(status_code=404, detail=result(None, "File not found", 404))
    return Response(
        content=row["file_data"],
        media_type=row.get("mime_type") or "application/octet-stream",
        headers={"Cache-Control": "private, max-age=60", "X-Content-Type-Options": "nosniff"},
    )


@app.post("/api/file")
async def upload_file(files: list[UploadFile] = File(...), dir: str = Form("image"), _: dict[str, Any] = Depends(current_user)) -> dict[str, Any]:
    target_dir = (dir or "image").replace("\\", "/").strip("/") or "image"
    if any(not segment or not all(char.isalnum() or char in "-_" for char in segment) for segment in target_dir.split("/")):
        raise HTTPException(status_code=400, detail=result(None, "ファイルディレクトリが無効です", 400))
    if len(files) > MAX_FILES_PER_UPLOAD:
        raise HTTPException(status_code=400, detail=result(None, f"一度にアップロードできるファイルは{MAX_FILES_PER_UPLOAD}件までです", 400))
    urls: list[str] = []
    with db() as conn:
        with conn.cursor() as cur:
            for item in files:
                original = Path(item.filename or "upload.png").name
                mime = (item.content_type or "").lower().strip()
                if mime not in ALLOWED_UPLOAD_MIME_TYPES:
                    raise HTTPException(status_code=400, detail=result(None, "ファイル形式が許可されていません", 400))
                ext = "." + original.rsplit(".", 1)[1] if "." in original else ""
                stored = f"{int(time.time() * 1000)}_{uuid.uuid4().hex[:6]}{ext}"
                data = await item.read(MAX_UPLOAD_BYTES + 1)
                if len(data) > MAX_UPLOAD_BYTES:
                    raise HTTPException(status_code=413, detail=result(None, "文件大小超过限制", 413))
                cur.execute(
                    "INSERT INTO file_store (filename, stored_name, mime_type, file_size, file_data, dir, create_time) VALUES (%s,%s,%s,%s,%s,%s,%s)",
                    (original, stored, mime, len(data), data, target_dir, now_ms()),
                )
                urls.append(build_upload_url(target_dir, stored))
    return result({"url": urls[0] if urls else "", "urls": urls})


@app.delete("/api/file")
def delete_file(filePath: str, _: dict[str, Any] = Depends(current_user)) -> dict[str, Any]:
    stored = extract_stored_name(filePath)
    if not stored:
        return result(None, "ファイルパスが無効です", 400)
    row = one("SELECT id FROM file_store WHERE stored_name=%s", (stored,))
    if not row:
        return result(None, "ファイルが見つかりません", 400)
    if collect_file_references().get(stored, 0) > 0:
        return result(None, "このファイルは使用中のため削除できません", 400)
    execute("DELETE FROM file_store WHERE stored_name=%s", (stored,))
    return result("削除しました")


@app.get("/uploads/{dir_name}/{stored_name}")
def serve_upload(dir_name: str, stored_name: str) -> Response:
    row = one("SELECT file_data, mime_type FROM file_store WHERE stored_name=%s", (stored_name,))
    if not row:
        raise HTTPException(status_code=404)
    data = row["file_data"]
    return Response(
        content=data,
        media_type=row.get("mime_type") or "image/png",
        headers={
            "Cache-Control": "public, max-age=86400",
            "X-Content-Type-Options": "nosniff",
            "Content-Security-Policy": "default-src 'none'; sandbox",
        },
    )


@app.get("/uploads/{stored_name}")
def serve_upload_flat(stored_name: str) -> Response:
    return serve_upload("image", stored_name)


@app.get("/api/api-token")
def api_token_list(_: dict[str, Any] = Depends(current_user)) -> dict[str, Any]:
    rows = many("SELECT id, name, token, permissions, enabled, create_time FROM api_token ORDER BY id DESC")
    for row in rows:
        token = str(row.get("token") or "")
        row["token"] = f"{token[:8]}...{token[-4:]}" if len(token) > 12 else "********"
    return result(rows)


@app.post("/api/api-token")
def api_token_create(body: dict[str, Any], _: dict[str, Any] = Depends(current_user)) -> dict[str, Any]:
    name = str(body.get("name") or "").strip()
    if not name:
        return result(None, "Token name is required", 400)
    token = uuid.uuid4().hex
    execute(
        "INSERT INTO api_token (name, token, permissions, create_time) VALUES (%s,%s,%s,%s)",
        (name, token, body.get("permissions") or "all", now_ms()),
    )
    return result({"token": token}, "created")


@app.delete("/api/api-token/{token_id}")
def api_token_delete(token_id: int, _: dict[str, Any] = Depends(current_user)) -> dict[str, Any]:
    execute("DELETE FROM api_token WHERE id=%s", (token_id,))
    return result("削除しました")


def has_external_permission(request: Request, target: str) -> bool:
    token = request.headers.get("x-api-token") or ""
    auth = request.headers.get("authorization") or ""
    if not token and auth.startswith("Bearer "):
        token = auth[7:].strip()
    if not token:
        return False
    row = one("SELECT permissions FROM api_token WHERE token=%s AND enabled=1", (token,))
    if not row:
        return False
    permissions = {item.strip() for item in str(row.get("permissions") or "").lower().split(",") if item.strip()}
    target = target.lower()
    return "all" in permissions or target in permissions or (target == "post" and "article" in permissions)


@app.post("/api/external/article")
def external_article(body: dict[str, Any], request: Request) -> dict[str, Any]:
    if not has_external_permission(request, "post"):
        return result(None, "Invalid API token or missing article permission", 401)
    body["type"] = "post"
    body.setdefault("status", "default")
    body.setdefault("isDraft", 0)
    payload = extract_article_payload(body)
    with db() as conn:
        with conn.cursor() as cur:
            cur.execute(
                "INSERT INTO article (title, type, description, content, cover, video_url, create_time) VALUES (%s,%s,%s,%s,%s,%s,%s)",
                (payload["title"], "post", payload["description"], payload["content"], payload["cover"], payload["video_url"], payload["create_time"]),
            )
            article_id = int(cur.lastrowid)
            cur.execute("INSERT INTO article_config (article_id, status, is_draft, is_del) VALUES (%s,%s,%s,0)", (article_id, payload["status"], payload["is_draft"]))
    replace_relations(article_id, payload["cate_ids"], payload["tag_ids"])
    return result({"id": article_id, "type": "post"}, "Article created")


@app.post("/api/external/quick")
def external_quick(body: dict[str, Any], request: Request) -> dict[str, Any]:
    if not has_external_permission(request, "quick"):
        return result(None, "Invalid API token or missing quick permission", 401)
    body["type"] = "quick"
    body.setdefault("status", "default")
    body.setdefault("isDraft", 0)
    payload = extract_article_payload(body)
    with db() as conn:
        with conn.cursor() as cur:
            cur.execute(
                "INSERT INTO article (title, type, description, content, cover, video_url, create_time) VALUES (%s,%s,%s,%s,%s,%s,%s)",
                (payload["title"], "quick", payload["description"], payload["content"], payload["cover"], payload["video_url"], payload["create_time"]),
            )
            article_id = int(cur.lastrowid)
            cur.execute("INSERT INTO article_config (article_id, status, is_draft, is_del) VALUES (%s,%s,%s,0)", (article_id, payload["status"], payload["is_draft"]))
    replace_relations(article_id, payload["cate_ids"], payload["tag_ids"])
    return result({"id": article_id, "type": "quick"}, "Quick note created")


@app.get("/api/comment/article/{article_id}")
def comment_list(article_id: int) -> dict[str, Any]:
    rows = many(
        "SELECT id, article_id, nickname, content, create_time FROM comment WHERE article_id=%s AND status='approved' ORDER BY id DESC",
        (article_id,),
    )
    return result(rows)


@app.post("/api/comment/article/{article_id}")
def comment_create(article_id: int, body: dict[str, Any]) -> dict[str, Any]:
    nickname = str(body.get("nickname") or "").strip()
    email = str(body.get("email") or "").strip()
    content = str(body.get("content") or "").strip()
    if not nickname:
        return result(None, "名前を入力してください", 400)
    if not content:
        return result(None, "コメントを入力してください", 400)
    if len(content) > 1000:
        return result(None, "コメントは1000文字以内で入力してください", 400)
    with db() as conn:
        with conn.cursor() as cur:
            cur.execute(
                "INSERT INTO comment (article_id, nickname, email, content, create_time) VALUES (%s,%s,%s,%s,%s)",
                (article_id, nickname, email, content, now_ms()),
            )
            cur.execute("UPDATE article SET comment = COALESCE(comment, 0) + 1 WHERE id=%s", (article_id,))
    return result("コメントを投稿しました")
