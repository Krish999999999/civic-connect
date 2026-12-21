-- ==============================================================================
-- CivicConnect – Normalized Relational Database Schema (SQLite Fallback)
-- Mirrors database/schema.sql 1:1 with strict FOREIGN KEY and CHECK constraints
-- ==============================================================================

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS schema_migrations (
  version    TEXT PRIMARY KEY,
  applied_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS users (
  user_id       INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name     TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  phone         TEXT,
  role          TEXT NOT NULL DEFAULT 'citizen'
                  CHECK (role IN ('citizen', 'admin', 'business_owner')),
  is_active     INTEGER NOT NULL DEFAULT 1,
  created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE TABLE IF NOT EXISTS categories (
  category_id   INTEGER PRIMARY KEY AUTOINCREMENT,
  category_name TEXT NOT NULL UNIQUE,
  description   TEXT,
  sla_hours     INTEGER NOT NULL DEFAULT 72 CHECK (sla_hours > 0)
);

CREATE TABLE IF NOT EXISTS departments (
  department_id   INTEGER PRIMARY KEY AUTOINCREMENT,
  department_name TEXT NOT NULL UNIQUE,
  description     TEXT,
  contact_email   TEXT,
  created_at      TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE TABLE IF NOT EXISTS complaints (
  complaint_id     INTEGER PRIMARY KEY AUTOINCREMENT,
  tracking_id      TEXT NOT NULL UNIQUE,
  user_id          INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  title            TEXT NOT NULL,
  description      TEXT NOT NULL,
  category_id      INTEGER NOT NULL REFERENCES categories(category_id) ON DELETE RESTRICT,
  priority         TEXT NOT NULL DEFAULT 'Medium'
                     CHECK (priority IN ('Low', 'Medium', 'High', 'Critical')),
  status           TEXT NOT NULL DEFAULT 'Submitted'
                     CHECK (status IN (
                       'Submitted',
                       'Under Review',
                       'Assigned',
                       'In Progress',
                       'Resolved',
                       'Closed',
                       'Rejected'
                     )),
  rejection_reason TEXT,
  latitude         REAL,
  longitude        REAL,
  address          TEXT NOT NULL,
  submitted_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  resolved_at      TEXT,
  sla_deadline     TEXT NOT NULL,
  updated_at       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE TABLE IF NOT EXISTS complaint_images (
  image_id     INTEGER PRIMARY KEY AUTOINCREMENT,
  complaint_id INTEGER NOT NULL REFERENCES complaints(complaint_id) ON DELETE CASCADE,
  image_url    TEXT NOT NULL,
  uploaded_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE TABLE IF NOT EXISTS complaint_assignments (
  assignment_id INTEGER PRIMARY KEY AUTOINCREMENT,
  complaint_id  INTEGER NOT NULL REFERENCES complaints(complaint_id) ON DELETE CASCADE,
  department_id INTEGER NOT NULL REFERENCES departments(department_id) ON DELETE RESTRICT,
  assigned_to   INTEGER REFERENCES users(user_id) ON DELETE SET NULL,
  assigned_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE TABLE IF NOT EXISTS complaint_status_history (
  history_id      INTEGER PRIMARY KEY AUTOINCREMENT,
  complaint_id    INTEGER NOT NULL REFERENCES complaints(complaint_id) ON DELETE CASCADE,
  previous_status TEXT,
  new_status      TEXT NOT NULL,
  remarks         TEXT,
  updated_by      INTEGER REFERENCES users(user_id) ON DELETE SET NULL,
  updated_at      TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE TABLE IF NOT EXISTS businesses (
  business_id     INTEGER PRIMARY KEY AUTOINCREMENT,
  owner_id        INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  business_name   TEXT NOT NULL,
  category        TEXT NOT NULL,
  description     TEXT,
  address         TEXT NOT NULL,
  latitude        REAL,
  longitude       REAL,
  phone           TEXT,
  email           TEXT,
  operating_hours TEXT,
  image_url       TEXT,
  status          TEXT NOT NULL DEFAULT 'Active'
                    CHECK (status IN ('Active', 'Pending', 'Suspended')),
  views_count     INTEGER NOT NULL DEFAULT 0 CHECK (views_count >= 0),
  created_at      TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  updated_at      TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE TABLE IF NOT EXISTS products (
  product_id   INTEGER PRIMARY KEY AUTOINCREMENT,
  business_id  INTEGER NOT NULL REFERENCES businesses(business_id) ON DELETE CASCADE,
  product_name TEXT NOT NULL,
  description  TEXT,
  price        REAL NOT NULL DEFAULT 0.0 CHECK (price >= 0),
  availability TEXT NOT NULL DEFAULT 'In Stock'
                 CHECK (availability IN ('In Stock', 'Out of Stock', 'Available', 'Unavailable', 'On Order')),
  created_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE TABLE IF NOT EXISTS feedback (
  feedback_id  INTEGER PRIMARY KEY AUTOINCREMENT,
  complaint_id INTEGER NOT NULL UNIQUE REFERENCES complaints(complaint_id) ON DELETE CASCADE,
  user_id      INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  rating       INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comments     TEXT,
  created_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

CREATE INDEX IF NOT EXISTS idx_complaints_user ON complaints(user_id);
CREATE INDEX IF NOT EXISTS idx_complaints_category ON complaints(category_id);
CREATE INDEX IF NOT EXISTS idx_complaints_status ON complaints(status);
CREATE INDEX IF NOT EXISTS idx_complaints_priority ON complaints(priority);
CREATE INDEX IF NOT EXISTS idx_complaints_submitted_at ON complaints(submitted_at DESC);
CREATE INDEX IF NOT EXISTS idx_complaints_sla_deadline ON complaints(sla_deadline);
CREATE INDEX IF NOT EXISTS idx_complaints_geo ON complaints(latitude, longitude);

CREATE INDEX IF NOT EXISTS idx_complaint_images_complaint ON complaint_images(complaint_id);
CREATE INDEX IF NOT EXISTS idx_complaint_assignments_complaint ON complaint_assignments(complaint_id);
CREATE INDEX IF NOT EXISTS idx_complaint_assignments_dept ON complaint_assignments(department_id);
CREATE INDEX IF NOT EXISTS idx_status_history_complaint ON complaint_status_history(complaint_id, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_businesses_owner ON businesses(owner_id);
CREATE INDEX IF NOT EXISTS idx_businesses_category ON businesses(category);
CREATE INDEX IF NOT EXISTS idx_businesses_status ON businesses(status);
CREATE INDEX IF NOT EXISTS idx_products_business ON products(business_id);
CREATE INDEX IF NOT EXISTS idx_feedback_complaint ON feedback(complaint_id);
