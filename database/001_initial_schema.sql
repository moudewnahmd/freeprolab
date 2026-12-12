-- ==========================================
-- FreeProLab Initial Database Schema
-- Security Focused Version
-- ==========================================


-- Categories
CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,

    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,

    description TEXT,

    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);



-- Software database
CREATE TABLE IF NOT EXISTS software (
    id INTEGER PRIMARY KEY AUTOINCREMENT,

    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,

    logo_url TEXT,
    cover_image_url TEXT,

    official_url TEXT,
    affiliate_url TEXT,

    short_description TEXT,
    description TEXT,

    category_id INTEGER,

    pricing TEXT,
    rating REAL,

    is_featured INTEGER DEFAULT 0,
    is_published INTEGER DEFAULT 0,

    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY(category_id)
    REFERENCES categories(id)
);



-- Articles
CREATE TABLE IF NOT EXISTS articles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,

    type TEXT NOT NULL,

    software_id INTEGER,

    title TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,

    excerpt TEXT,
    content TEXT,

    cover_image_url TEXT,

    seo_title TEXT,
    meta_description TEXT,

    is_published INTEGER DEFAULT 0,

    published_at DATETIME,

    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY(software_id)
    REFERENCES software(id)
);



-- Media
CREATE TABLE IF NOT EXISTS media (
    id INTEGER PRIMARY KEY AUTOINCREMENT,

    url TEXT NOT NULL,
    alt TEXT,

    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);



-- Global website settings
CREATE TABLE IF NOT EXISTS settings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,

    site_name TEXT,
    logo_url TEXT,

    description TEXT,

    adsense_id TEXT,
    analytics_id TEXT,

    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);



-- Secure admin sessions
CREATE TABLE IF NOT EXISTS sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,

    token_hash TEXT NOT NULL UNIQUE,

    expires_at DATETIME NOT NULL,

    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);



-- Admin activity logs
CREATE TABLE IF NOT EXISTS audit_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,

    action TEXT NOT NULL,

    ip_address TEXT,

    user_agent TEXT,

    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);



-- Performance indexes

CREATE INDEX IF NOT EXISTS idx_articles_slug
ON articles(slug);


CREATE INDEX IF NOT EXISTS idx_articles_type
ON articles(type);


CREATE INDEX IF NOT EXISTS idx_software_slug
ON software(slug);


CREATE INDEX IF NOT EXISTS idx_sessions_token
ON sessions(token_hash);
