-- ==============================================================================
-- CivicConnect – Normalized Relational Database Schema (PostgreSQL)
-- Version: 1.0.0
-- Tables: users, categories, departments, complaints, complaint_images,
--         complaint_assignments, complaint_status_history, businesses,
--         products, feedback
-- ==============================================================================

CREATE TABLE IF NOT EXISTS users (
  user_id        SERIAL PRIMARY KEY,
  full_name      VARCHAR(120) NOT NULL,
  email          VARCHAR(160) NOT NULL UNIQUE,
  password_hash  VARCHAR(255) NOT NULL,
  phone          VARCHAR(30),
  role           VARCHAR(20) NOT NULL DEFAULT 'citizen'
                   CHECK (role IN ('citizen', 'admin', 'business_owner')),
  is_active      BOOLEAN NOT NULL DEFAULT TRUE,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS categories (
  category_id    SERIAL PRIMARY KEY,
  category_name  VARCHAR(100) NOT NULL UNIQUE,
  description    TEXT,
  sla_hours      INTEGER NOT NULL DEFAULT 72 CHECK (sla_hours > 0)
);

CREATE TABLE IF NOT EXISTS departments (
  department_id   SERIAL PRIMARY KEY,
  department_name VARCHAR(120) NOT NULL UNIQUE,
  description     TEXT,
  contact_email   VARCHAR(160),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS complaints (
  complaint_id     SERIAL PRIMARY KEY,
  tracking_id      VARCHAR(32) NOT NULL UNIQUE,
  user_id          INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  title            VARCHAR(200) NOT NULL,
  description      TEXT NOT NULL,
  category_id      INTEGER NOT NULL REFERENCES categories(category_id) ON DELETE RESTRICT,
  priority         VARCHAR(16) NOT NULL DEFAULT 'Medium'
                     CHECK (priority IN ('Low', 'Medium', 'High', 'Critical')),
  status           VARCHAR(24) NOT NULL DEFAULT 'Submitted'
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
  latitude         NUMERIC(10, 7),
  longitude        NUMERIC(10, 7),
  address          VARCHAR(255) NOT NULL,
  submitted_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved_at      TIMESTAMPTZ,
  sla_deadline     TIMESTAMPTZ NOT NULL,
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS complaint_images (
  image_id      SERIAL PRIMARY KEY,
  complaint_id  INTEGER NOT NULL REFERENCES complaints(complaint_id) ON DELETE CASCADE,
  image_url     VARCHAR(500) NOT NULL,
  uploaded_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS complaint_assignments (
  assignment_id SERIAL PRIMARY KEY,
  complaint_id  INTEGER NOT NULL REFERENCES complaints(complaint_id) ON DELETE CASCADE,
  department_id INTEGER NOT NULL REFERENCES departments(department_id) ON DELETE RESTRICT,
  assigned_to   INTEGER REFERENCES users(user_id) ON DELETE SET NULL,
  assigned_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS complaint_status_history (
  history_id      SERIAL PRIMARY KEY,
  complaint_id    INTEGER NOT NULL REFERENCES complaints(complaint_id) ON DELETE CASCADE,
  previous_status VARCHAR(24),
  new_status      VARCHAR(24) NOT NULL,
  remarks         TEXT,
  updated_by      INTEGER REFERENCES users(user_id) ON DELETE SET NULL,
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS businesses (
  business_id     SERIAL PRIMARY KEY,
  owner_id        INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  business_name   VARCHAR(160) NOT NULL,
  category        VARCHAR(80) NOT NULL,
  description     TEXT,
  address         VARCHAR(255) NOT NULL,
  latitude        NUMERIC(10, 7),
  longitude       NUMERIC(10, 7),
  phone           VARCHAR(30),
  email           VARCHAR(160),
  operating_hours VARCHAR(160),
  image_url       VARCHAR(500),
  status          VARCHAR(20) NOT NULL DEFAULT 'Active'
                    CHECK (status IN ('Active', 'Pending', 'Suspended')),
  views_count     INTEGER NOT NULL DEFAULT 0 CHECK (views_count >= 0),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS products (
  product_id    SERIAL PRIMARY KEY,
  business_id   INTEGER NOT NULL REFERENCES businesses(business_id) ON DELETE CASCADE,
  product_name  VARCHAR(160) NOT NULL,
  description   TEXT,
  price         NUMERIC(12, 2) NOT NULL DEFAULT 0.00 CHECK (price >= 0),
  availability  VARCHAR(24) NOT NULL DEFAULT 'In Stock'
                  CHECK (availability IN ('In Stock', 'Out of Stock', 'Available', 'Unavailable', 'On Order')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS feedback (
  feedback_id   SERIAL PRIMARY KEY,
  complaint_id  INTEGER NOT NULL UNIQUE REFERENCES complaints(complaint_id) ON DELETE CASCADE,
  user_id       INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  rating        INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comments      TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==============================================================================
-- Indexes for query, filtering, reporting, and geolocation performance
-- ==============================================================================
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
