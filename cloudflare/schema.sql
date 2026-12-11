-- Araij Manager Pro — Cloudflare D1 (Cloud SQLite) Schema (100% Free Tier Compatible)

CREATE TABLE IF NOT EXISTS students (
  code TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  grade TEXT DEFAULT 'ث1',
  data_json TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_students_grade ON students(grade);

CREATE TABLE IF NOT EXISTS users (
  phone TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  password TEXT NOT NULL,
  role TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS meta_kv (
  k TEXT PRIMARY KEY,
  v TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS financial_ledger (
  id TEXT PRIMARY KEY,
  receipt_no TEXT NOT NULL,
  tx_type TEXT NOT NULL,
  payment_mode TEXT NOT NULL,
  student_code TEXT DEFAULT '',
  student_name TEXT DEFAULT '',
  grade TEXT DEFAULT '',
  subject TEXT DEFAULT '',
  teacher TEXT DEFAULT '',
  month TEXT DEFAULT '',
  session_num INTEGER DEFAULT 0,
  gross_amount REAL DEFAULT 0,
  center_pct REAL DEFAULT 25,
  center_share REAL DEFAULT 0,
  teacher_share REAL DEFAULT 0,
  collected_by TEXT DEFAULT '',
  notes TEXT DEFAULT '',
  date_str TEXT DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_ledger_month_created ON financial_ledger(month, created_at DESC);

CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  log_json TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_logs(created_at DESC);

CREATE TABLE IF NOT EXISTS pdf_reports (
  id TEXT PRIMARY KEY,
  student_code TEXT DEFAULT '',
  filename TEXT DEFAULT '',
  pdf_base64 TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_pdf_created ON pdf_reports(created_at);
