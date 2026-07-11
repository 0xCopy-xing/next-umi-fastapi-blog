-- HZJ Blog v2 database schema
-- Database: hzj_blog_v2

CREATE TABLE IF NOT EXISTS user (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  username     VARCHAR(50) NOT NULL UNIQUE,
  password     VARCHAR(255) NOT NULL,
  name         VARCHAR(50),
  email        VARCHAR(100),
  avatar       VARCHAR(255),
  info         VARCHAR(255),
  extra_config JSON,
  create_time  VARCHAR(255)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS article (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  title        VARCHAR(255) NOT NULL,
  type         ENUM('post','quick') DEFAULT 'post',
  description  VARCHAR(500),
  content      LONGTEXT,
  cover        VARCHAR(300),
  video_url    VARCHAR(500),
  view         INT DEFAULT 0,
  comment      INT DEFAULT 0,
  extra_config JSON,
  create_time  VARCHAR(255),
  INDEX idx_article_type_time (type, create_time)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS article_config (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  article_id  INT NOT NULL UNIQUE,
  status      ENUM('default','no_home','hide') DEFAULT 'default',
  password    VARCHAR(100),
  is_encrypt  TINYINT DEFAULT 0,
  is_draft    TINYINT DEFAULT 0,
  is_del      TINYINT DEFAULT 0,
  pinned      TINYINT DEFAULT 0,
  pinned_at   VARCHAR(255),
  FOREIGN KEY (article_id) REFERENCES article(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS cate (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  name         VARCHAR(100) NOT NULL UNIQUE,
  icon         VARCHAR(100),
  url          VARCHAR(255),
  mark         VARCHAR(100) UNIQUE,
  level        INT DEFAULT 1,
  type         ENUM('cate','nav') DEFAULT 'cate',
  enabled      TINYINT DEFAULT 1,
  pinned       TINYINT DEFAULT 0,
  `order`      INT DEFAULT 0,
  extra_config JSON,
  create_time  VARCHAR(255)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS article_cate (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  article_id  INT NOT NULL,
  cate_id     INT NOT NULL,
  UNIQUE KEY uk_article_cate (article_id, cate_id),
  FOREIGN KEY (article_id) REFERENCES article(id) ON DELETE CASCADE,
  FOREIGN KEY (cate_id) REFERENCES cate(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS tag (
  id    INT AUTO_INCREMENT PRIMARY KEY,
  name  VARCHAR(100) NOT NULL UNIQUE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS article_tag (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  article_id  INT NOT NULL,
  tag_id      INT NOT NULL,
  UNIQUE KEY uk_article_tag (article_id, tag_id),
  FOREIGN KEY (article_id) REFERENCES article(id) ON DELETE CASCADE,
  FOREIGN KEY (tag_id) REFERENCES tag(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS api_token (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  name         VARCHAR(100) NOT NULL,
  token        VARCHAR(255) NOT NULL UNIQUE,
  permissions  VARCHAR(100) DEFAULT 'all',
  enabled      TINYINT DEFAULT 1,
  create_time  VARCHAR(255)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS banner (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  text         VARCHAR(500) NOT NULL,
  link         VARCHAR(500),
  enabled      TINYINT DEFAULT 1,
  `order`      INT DEFAULT 0,
  create_time  VARCHAR(255)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS file_store (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  filename     VARCHAR(255) NOT NULL,
  stored_name  VARCHAR(255) NOT NULL UNIQUE,
  mime_type    VARCHAR(100) DEFAULT 'image/png',
  file_size    BIGINT DEFAULT 0,
  file_data    LONGBLOB NOT NULL,
  dir          VARCHAR(100) DEFAULT 'image',
  ref_count    INT DEFAULT 0,
  create_time  VARCHAR(255),
  INDEX idx_file_store_dir (dir)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS web_config (
  id     INT AUTO_INCREMENT PRIMARY KEY,
  name   VARCHAR(255) NOT NULL UNIQUE,
  value  JSON,
  notes  VARCHAR(255)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS comment (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  article_id   INT NOT NULL,
  nickname     VARCHAR(80) NOT NULL,
  email        VARCHAR(120),
  content      VARCHAR(1000) NOT NULL,
  status       ENUM('pending','approved') DEFAULT 'approved',
  create_time  VARCHAR(255),
  INDEX idx_comment_article (article_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS article_view_log (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  article_id  INT NOT NULL,
  ip          VARCHAR(64),
  view_at     DATETIME NOT NULL,
  INDEX idx_article_view_article (article_id),
  INDEX idx_article_view_at (view_at),
  INDEX idx_article_view_ip (ip)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO user (username, password, name, info, create_time)
VALUES ('admin', 'e10adc3949ba59abbe56e057f20f883e', '管理员', '博客管理员', '1720000000000')
ON DUPLICATE KEY UPDATE username = VALUES(username);

INSERT INTO cate (name, mark, type, enabled, `order`) VALUES
('技术', 'tech', 'cate', 1, 1),
('生活', 'life', 'cate', 1, 2)
ON DUPLICATE KEY UPDATE name = VALUES(name), type = VALUES(type), enabled = VALUES(enabled), `order` = VALUES(`order`);

INSERT INTO web_config (name, value, notes) VALUES
('web', JSON_OBJECT('title', 'My Blog', 'subhead', '个人博客', 'url', 'http://localhost:9002', 'footer', '© 2026 My Blog'), '网站配置'),
('theme', JSON_OBJECT('covers', JSON_ARRAY(), 'right_sidebar', JSON_ARRAY('author'), 'is_article_layout', 'card'), '主题配置'),
('user', JSON_OBJECT('name', 'Cosine', 'avatar', '', 'info', 'soft daily log'), '个人资料')
ON DUPLICATE KEY UPDATE value = VALUES(value), notes = VALUES(notes);
