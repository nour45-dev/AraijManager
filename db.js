const fs = require('fs');
const path = require('path');

let Pool = null;
try {
  Pool = require('pg').Pool;
} catch (e) {
  console.warn('[DB] pg package not available.');
}

let DatabaseSync = null;
try {
  DatabaseSync = require('node:sqlite').DatabaseSync;
} catch (e) {
  console.warn('[DB] Native node:sqlite not available in this Node runtime.');
}

function formatStudentsFromRows(studentsRows, enrollmentsRows, attendanceRows, activeMonth = 'شهر 12 (ديسمبر)', paymentsRows = []) {
  const enrollmentsByCode = new Map();
  enrollmentsRows.forEach(e => {
    const sc = String(e.studentCode || e.student_code || '').trim();
    if (!sc) return;
    if (!enrollmentsByCode.has(sc)) enrollmentsByCode.set(sc, []);
    enrollmentsByCode.get(sc).push(e);
  });

  // Group all months dynamically per (studentCode|subject) -> Map<monthName, Array(8)>
  const attByStudentSub = new Map();
  attendanceRows.forEach(a => {
    const sc = String(a.studentCode || a.student_code || '').trim();
    const sNum = a.sessionNum !== undefined ? a.sessionNum : a.session_num;
    const sub = String(a.subject || '').trim();
    const monthName = String(a.month || '').trim();
    if (!sc || !sub || !monthName) return;
    const subKey = `${sc}|${sub}`;
    if (!attByStudentSub.has(subKey)) attByStudentSub.set(subKey, new Map());
    const monthMap = attByStudentSub.get(subKey);
    if (!monthMap.has(monthName)) monthMap.set(monthName, Array(8).fill(''));
    const arr = monthMap.get(monthName);
    const idx = Number(sNum) - 1;
    if (idx >= 0 && idx < 8) arr[idx] = a.mark || '';
  });

  const payMap = new Map();
  (paymentsRows || []).forEach(p => {
    const sc = String(p.studentCode || p.student_code || '').trim();
    const k = `${sc}|${p.subject}`;
    if (!payMap.has(k)) payMap.set(k, {});
    if (p.month && p.status) {
      payMap.get(k)[p.month] = p.status;
    }
  });

  return studentsRows.map(st => {
    const code = String(st.code || '').trim();
    const enrolled = enrollmentsByCode.get(code) || [];
    const academicSubjects = {};
    const subNames = [];
    const teacherParts = [];

    enrolled.forEach(e => {
      const subName = e.subject;
      const teacher = e.teacher;
      subNames.push(subName);

      const dynamicMonthMap = attByStudentSub.get(`${code}|${subName}`) || new Map();
      const months = {
        'شهر 10 (أكتوبر)': Array(8).fill(''),
        'شهر 11 (نوفمبر)': Array(8).fill('')
      };
      for (const [mKey, mArr] of dynamicMonthMap.entries()) {
        months[mKey] = [...mArr];
      }

      const activeSess = months[activeMonth]
        ? [...months[activeMonth]]
        : (months['شهر 12 (ديسمبر)'] && months['شهر 12 (ديسمبر)'].some(Boolean)
            ? [...months['شهر 12 (ديسمبر)']]
            : [...(months['شهر 11 (نوفمبر)'] || Array(8).fill(''))]);

      const paidMonths = payMap.get(`${code}|${subName}`) || {};

      academicSubjects[subName] = {
        teacher,
        sessions: activeSess,
        months,
        paidMonths
      };

      const sessTags = activeSess.map(x => x || '_').join(', ');
      let summaryPart = `${subName}/${teacher}`;
      if (activeSess.some(Boolean)) {
        summaryPart += ` [حصص: ${sessTags}]`;
      }
      for (const [mName, mArr] of Object.entries(months)) {
        if (mName === 'شهر 1' || mName === 'شهر 9 (سبتمبر)') continue;
        if (Array.isArray(mArr) && mArr.some(Boolean)) {
          summaryPart += ` [${mName}: ${mArr.map(x => x || '_').join(', ')}]`;
        }
      }
      teacherParts.push(summaryPart);
    });

    return {
      code: st.code,
      name: st.name,
      area: st.area || '',
      phone: st.phone || '',
      parentPhone: st.parentPhone !== undefined ? st.parentPhone : (st.parent_phone || ''),
      grade: st.grade || '',
      specialization: st.specialization || '',
      subjectsSummary: subNames.join('، '),
      teachersSummary: teacherParts.join(' | '),
      regDate: st.regDate !== undefined ? st.regDate : (st.reg_date || ''),
      academicSubjects
    };
  });
}

class AraijDatabase {
  constructor(dbPath) {
    this.dbPath = dbPath || path.join(__dirname, 'araij.db');
    this.jsonFile = path.join(__dirname, 'students_db.json');
    this.engine = 'json';
    this.pool = null;
    this.sqlite = null;
    this.hasSqlite = false;
    this.hasPostgres = false;

    let dbUrl = (process.env.DATABASE_URL || process.env.DATABASE_PRIVATE_URL || process.env.POSTGRES_URL || process.env.DATABASE_PUBLIC_URL || '').trim();
    if (!dbUrl && process.env.PGHOST && process.env.PGUSER) {
      dbUrl = `postgresql://${encodeURIComponent(process.env.PGUSER)}:${encodeURIComponent(process.env.PGPASSWORD || '')}@${process.env.PGHOST}:${process.env.PGPORT || 5432}/${process.env.PGDATABASE || 'railway'}`;
    }
    this.dbUrl = dbUrl;
    this.pgDiagnostics = {
      hasPgModule: Boolean(Pool),
      hasDbUrl: Boolean(dbUrl),
      envKeys: Object.keys(process.env).filter(k => /^(PG|POSTGRES|DATABASE)/i.test(k)),
      attempts: []
    };
    if (dbUrl && Pool) {
      const useSsl = !(dbUrl.includes('.railway.internal') || dbUrl.includes('localhost') || dbUrl.includes('127.0.0.1') || process.env.PGSSL === 'false');
      this.pool = this.makePool(useSsl);
    }

    if (DatabaseSync) {
      try {
        const dir = path.dirname(this.dbPath);
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
        this.sqlite = new DatabaseSync(this.dbPath);
        this.initSqliteSchema();
        this.hasSqlite = true;
        this.engine = 'sqlite';
      } catch (err) {
        console.error('[DB/SQLite] Init failed:', err.message);
      }
    }
  }

  makePool(useSsl, extraOpts = {}) {
    const p = new Pool({
      connectionString: this.dbUrl,
      ssl: useSsl ? { rejectUnauthorized: false } : false,
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 15000,
      ...extraOpts
    });
    p._araijSsl = useSsl;
    p.on('error', (err) => {
      console.error('[DB/PG] Unexpected pool error:', err.message);
    });
    return p;
  }

  async tryConnectPostgres(maxAttempts = 6, delayMs = 2500) {
    if (!this.dbUrl || !Pool) return false;
    const dns = require('dns').promises;
    let host = '';
    try { host = new URL(this.dbUrl).hostname; } catch (e) {}
    this.pgDiagnostics.host = host;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      let resolvedIp = null;
      if (host && host.includes('.railway.internal')) {
        try {
          const v6 = await dns.resolve6(host);
          if (v6 && v6.length) resolvedIp = v6[0];
          this.pgDiagnostics.dns6 = v6;
        } catch (de) {
          this.pgDiagnostics.dns6Error = de.message;
        }
        try {
          const all = await dns.lookup(host, { all: true });
          this.pgDiagnostics.dnsLookup = all;
          if (!resolvedIp && all && all.length) resolvedIp = all[0].address;
        } catch (le) {
          this.pgDiagnostics.dnsLookupError = le.message;
        }
      }

      const useSsl = attempt % 2 === 0;
      const extraOpts = {};
      if (resolvedIp) {
        try {
          const u = new URL(this.dbUrl);
          extraOpts.host = resolvedIp;
          extraOpts.port = Number(u.port || 5432);
          extraOpts.user = decodeURIComponent(u.username || 'postgres');
          extraOpts.password = decodeURIComponent(u.password || '');
          extraOpts.database = (u.pathname || '/railway').replace(/^\//, '') || 'railway';
          delete extraOpts.connectionString;
        } catch (e) {}
      }

      try {
        if (this.pool) { try { await this.pool.end(); } catch (e) {} }
        if (extraOpts.host) {
          this.pool = new Pool({ ...extraOpts, ssl: useSsl ? { rejectUnauthorized: false } : false, max: 10, idleTimeoutMillis: 30000, connectionTimeoutMillis: 15000 });
          this.pool._araijSsl = useSsl;
          this.pool.on('error', (err) => console.error('[DB/PG] Unexpected pool error:', err.message));
        } else {
          this.pool = this.makePool(useSsl);
        }
        await this.pool.query('SELECT 1');
        await this.initPostgresSchema();
        this.hasPostgres = true;
        this.engine = 'postgres';
        console.log(`[DB] Connected to PostgreSQL database successfully (attempt ${attempt}, ssl=${useSsl}, ip=${resolvedIp || 'default'}).`);
        return true;
      } catch (err) {
        console.error(`[DB/PG] Connection/schema init attempt ${attempt}/${maxAttempts} failed:`, err.message);
        this.pgDiagnostics.attempts.push({ attempt, ssl: useSsl, resolvedIp, error: String(err.message || err).slice(0, 300) });
        this.hasPostgres = false;
        if (attempt < maxAttempts) {
          await new Promise(r => setTimeout(r, delayMs));
        }
      }
    }
    return false;
  }

  async init() {
    if (this.dbUrl && Pool) {
      // Railway private network (*.railway.internal) can take ~3s after container boot
      if (this.dbUrl.includes('.railway.internal')) {
        await new Promise(r => setTimeout(r, 3500));
      }
      const ok = await this.tryConnectPostgres(6, 2500);
      if (ok) return 'postgres';
      console.warn('[DB/PG] All PostgreSQL connection attempts failed, falling back to SQLite.');
    }
    if (this.hasSqlite) {
      console.log(`[DB] Using SQLite database at: ${this.dbPath}`);
      return 'sqlite';
    }
    console.log('[DB] Using JSON file fallback.');
    return 'json';
  }

  async initPostgresSchema() {
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS students (
        code TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        area TEXT DEFAULT '',
        phone TEXT DEFAULT '',
        parent_phone TEXT DEFAULT '',
        grade TEXT DEFAULT 'ث1',
        specialization TEXT DEFAULT 'عام',
        reg_date TEXT DEFAULT '',
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS enrollments (
        student_code TEXT NOT NULL REFERENCES students(code) ON DELETE CASCADE,
        subject TEXT NOT NULL,
        teacher TEXT NOT NULL,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        PRIMARY KEY (student_code, subject)
      );

      CREATE TABLE IF NOT EXISTS attendance (
        student_code TEXT NOT NULL REFERENCES students(code) ON DELETE CASCADE,
        subject TEXT NOT NULL,
        month TEXT NOT NULL,
        session_num INTEGER NOT NULL,
        mark TEXT NOT NULL,
        updated_at TIMESTAMPTZ DEFAULT NOW(),
        PRIMARY KEY (student_code, subject, month, session_num)
      );

      CREATE TABLE IF NOT EXISTS audit_logs (
        id TEXT PRIMARY KEY,
        user_name TEXT,
        action_type TEXT,
        details TEXT,
        student_code TEXT,
        student_name TEXT,
        date_str TEXT,
        time_str TEXT,
        full_time TEXT,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS deleted_codes (
        code TEXT PRIMARY KEY,
        deleted_at TIMESTAMPTZ DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS payments (
        student_code TEXT NOT NULL,
        subject TEXT NOT NULL,
        month TEXT NOT NULL,
        status TEXT NOT NULL,
        updated_at TIMESTAMPTZ DEFAULT NOW(),
        PRIMARY KEY (student_code, subject, month)
      );

      CREATE TABLE IF NOT EXISTS app_users (
        phone TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        password TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'مشرف',
        created_at TIMESTAMPTZ DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS center_settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL,
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS shared_reports (
        id TEXT PRIMARY KEY,
        student_code TEXT NOT NULL,
        filename TEXT NOT NULL,
        pdf_base64 TEXT NOT NULL,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS financial_ledger (
        id TEXT PRIMARY KEY,
        receipt_no TEXT NOT NULL,
        tx_type TEXT NOT NULL,
        payment_mode TEXT DEFAULT '',
        student_code TEXT DEFAULT '',
        student_name TEXT DEFAULT '',
        grade TEXT DEFAULT '',
        subject TEXT DEFAULT '',
        teacher TEXT DEFAULT '',
        month TEXT DEFAULT '',
        session_num INTEGER DEFAULT 0,
        gross_amount NUMERIC(12,2) DEFAULT 0,
        center_pct NUMERIC(5,2) DEFAULT 0,
        center_share NUMERIC(12,2) DEFAULT 0,
        teacher_share NUMERIC(12,2) DEFAULT 0,
        collected_by TEXT DEFAULT '',
        notes TEXT DEFAULT '',
        date_str TEXT DEFAULT '',
        created_at TIMESTAMPTZ DEFAULT NOW()
      );

      CREATE INDEX IF NOT EXISTS idx_pg_enrollments_teacher ON enrollments(teacher);
      CREATE INDEX IF NOT EXISTS idx_pg_enrollments_subject ON enrollments(subject);
      CREATE INDEX IF NOT EXISTS idx_pg_attendance_lookup ON attendance(student_code, subject, month);
      CREATE INDEX IF NOT EXISTS idx_pg_ledger_month ON financial_ledger(month);
      CREATE INDEX IF NOT EXISTS idx_pg_ledger_teacher ON financial_ledger(teacher);
    `);
  }

  initSqliteSchema() {
    if (!this.sqlite) return;
    this.sqlite.exec(`
      PRAGMA journal_mode = WAL;
      PRAGMA synchronous = NORMAL;

      CREATE TABLE IF NOT EXISTS students (
        code TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        area TEXT,
        phone TEXT,
        parentPhone TEXT,
        grade TEXT,
        specialization TEXT,
        regDate TEXT,
        createdAt TEXT,
        updatedAt TEXT
      );

      CREATE TABLE IF NOT EXISTS enrollments (
        studentCode TEXT NOT NULL,
        subject TEXT NOT NULL,
        teacher TEXT NOT NULL,
        createdAt TEXT,
        PRIMARY KEY (studentCode, subject),
        FOREIGN KEY (studentCode) REFERENCES students(code) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS attendance (
        studentCode TEXT NOT NULL,
        subject TEXT NOT NULL,
        month TEXT NOT NULL,
        sessionNum INTEGER NOT NULL,
        mark TEXT NOT NULL,
        updatedAt TEXT,
        PRIMARY KEY (studentCode, subject, month, sessionNum),
        FOREIGN KEY (studentCode) REFERENCES students(code) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS audit_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        timestamp INTEGER NOT NULL,
        action TEXT NOT NULL,
        studentCode TEXT,
        studentName TEXT,
        details TEXT,
        author TEXT,
        createdAt TEXT
      );

      CREATE TABLE IF NOT EXISTS payments (
        studentCode TEXT NOT NULL,
        subject TEXT NOT NULL,
        month TEXT NOT NULL,
        status TEXT NOT NULL,
        updatedAt TEXT,
        PRIMARY KEY (studentCode, subject, month)
      );

      CREATE TABLE IF NOT EXISTS app_users (
        phone TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        password TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'مشرف',
        createdAt TEXT
      );

      CREATE TABLE IF NOT EXISTS center_settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL,
        updatedAt TEXT
      );

      CREATE TABLE IF NOT EXISTS shared_reports (
        id TEXT PRIMARY KEY,
        studentCode TEXT NOT NULL,
        filename TEXT NOT NULL,
        pdfBase64 TEXT NOT NULL,
        createdAt TEXT
      );

      CREATE TABLE IF NOT EXISTS financial_ledger (
        id TEXT PRIMARY KEY,
        receiptNo TEXT NOT NULL,
        txType TEXT NOT NULL,
        paymentMode TEXT DEFAULT '',
        studentCode TEXT DEFAULT '',
        studentName TEXT DEFAULT '',
        grade TEXT DEFAULT '',
        subject TEXT DEFAULT '',
        teacher TEXT DEFAULT '',
        month TEXT DEFAULT '',
        sessionNum INTEGER DEFAULT 0,
        grossAmount REAL DEFAULT 0,
        centerPct REAL DEFAULT 0,
        centerShare REAL DEFAULT 0,
        teacherShare REAL DEFAULT 0,
        collectedBy TEXT DEFAULT '',
        notes TEXT DEFAULT '',
        dateStr TEXT DEFAULT '',
        createdAt TEXT
      );

      CREATE INDEX IF NOT EXISTS idx_enrollments_teacher ON enrollments(teacher);
      CREATE INDEX IF NOT EXISTS idx_enrollments_subject ON enrollments(subject);
      CREATE INDEX IF NOT EXISTS idx_attendance_lookup ON attendance(studentCode, subject, month);
    `);
  }

  // ---- SQLite sync helpers (used by local migration & fallback) ----
  upsertStudent(s) {
    if (!s || !s.code || !this.hasSqlite) return;
    const now = new Date().toISOString();
    this.sqlite.prepare(`
      INSERT INTO students (code, name, area, phone, parentPhone, grade, specialization, regDate, createdAt, updatedAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(code) DO UPDATE SET
        name = excluded.name, area = excluded.area, phone = excluded.phone,
        parentPhone = excluded.parentPhone, grade = excluded.grade,
        specialization = excluded.specialization, regDate = excluded.regDate, updatedAt = excluded.updatedAt
    `).run(
      String(s.code).trim(), (s.name || '').trim(), (s.area || '').trim(),
      (s.phone || '').trim(), (s.parentPhone || '').trim(), (s.grade || 'ث1').trim(),
      (s.specialization || 'عام').trim(), (s.regDate || '').trim(), s.createdAt || now, now
    );
  }

  setEnrollment(studentCode, subject, teacher) {
    if (!studentCode || !subject || !teacher || !this.hasSqlite) return;
    const now = new Date().toISOString();
    this.sqlite.prepare(`
      INSERT INTO enrollments (studentCode, subject, teacher, createdAt)
      VALUES (?, ?, ?, ?)
      ON CONFLICT(studentCode, subject) DO UPDATE SET teacher = excluded.teacher
    `).run(String(studentCode).trim(), subject.trim(), teacher.trim(), now);
  }

  recordAttendance(studentCode, subject, month, sessionNum, mark) {
    if (!studentCode || !subject || !month || !sessionNum || !this.hasSqlite) return;
    const now = new Date().toISOString();
    if (!mark || !mark.trim() || mark.trim() === '_' || mark.trim() === '-') {
      this.sqlite.prepare(`DELETE FROM attendance WHERE studentCode = ? AND subject = ? AND month = ? AND sessionNum = ?`)
        .run(String(studentCode).trim(), subject.trim(), month.trim(), Number(sessionNum));
      return;
    }
    this.sqlite.prepare(`
      INSERT INTO attendance (studentCode, subject, month, sessionNum, mark, updatedAt)
      VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT(studentCode, subject, month, sessionNum) DO UPDATE SET mark = excluded.mark, updatedAt = excluded.updatedAt
    `).run(String(studentCode).trim(), subject.trim(), month.trim(), Number(sessionNum), mark.trim(), now);
  }

  recordPaymentSqlite(studentCode, subject, month, status) {
    if (!studentCode || !subject || !month || !this.hasSqlite) return;
    const now = new Date().toISOString();
    if (!status || status === 'unpaid') {
      this.sqlite.prepare(`DELETE FROM payments WHERE studentCode = ? AND subject = ? AND month = ?`)
        .run(String(studentCode).trim(), subject.trim(), month.trim());
      return;
    }
    this.sqlite.prepare(`
      INSERT INTO payments (studentCode, subject, month, status, updatedAt)
      VALUES (?, ?, ?, ?, ?)
      ON CONFLICT(studentCode, subject, month) DO UPDATE SET status = excluded.status, updatedAt = excluded.updatedAt
    `).run(String(studentCode).trim(), subject.trim(), month.trim(), String(status).trim(), now);
  }

  syncFullStudent(st) {
    if (!st || !st.code) return;
    if (this.hasSqlite) {
      this.upsertStudent(st);
      if (st.academicSubjects && typeof st.academicSubjects === 'object') {
        for (const [subName, subData] of Object.entries(st.academicSubjects)) {
          if (!subData || !subData.teacher) continue;
          this.setEnrollment(st.code, subName, subData.teacher);
          if (subData.months && typeof subData.months === 'object') {
            for (const [mName, mSessions] of Object.entries(subData.months)) {
              if (Array.isArray(mSessions)) {
                mSessions.forEach((val, idx) => {
                  this.recordAttendance(st.code, subName, mName, idx + 1, val ? String(val).trim() : '');
                });
              }
            }
          }
          if (subData.paidMonths && typeof subData.paidMonths === 'object') {
            for (const [mName, pStatus] of Object.entries(subData.paidMonths)) {
              this.recordPaymentSqlite(st.code, subName, mName, pStatus);
            }
          }
        }
      }
    }
  }

  syncStudentsSqliteBatch(list) {
    if (!this.hasSqlite || !Array.isArray(list) || list.length === 0) return;
    try {
      this.sqlite.exec('BEGIN');
      for (const st of list) {
        this.syncFullStudent(st);
      }
      this.sqlite.exec('COMMIT');
    } catch (err) {
      try { this.sqlite.exec('ROLLBACK'); } catch (e) {}
      console.error('[DB/SQLite] Batch sync error:', err.message);
    }
  }

  deleteStudent(code) {
    if (!code) return;
    const c = String(code).trim();
    if (this.hasSqlite) {
      try {
        this.sqlite.prepare(`DELETE FROM students WHERE code = ?`).run(c);
        this.sqlite.prepare(`DELETE FROM enrollments WHERE studentCode = ?`).run(c);
        this.sqlite.prepare(`DELETE FROM attendance WHERE studentCode = ?`).run(c);
        this.sqlite.prepare(`DELETE FROM payments WHERE studentCode = ?`).run(c);
      } catch (err) { console.error('[DB/SQLite] deleteStudent error:', err.message); }
    }
    if (this.hasPostgres) {
      this.pgDeleteStudent(c).catch(e => console.error('[DB/PG] deleteStudent error:', e.message));
    }
  }

  getAllStudents(activeMonth = 'شهر 11 (نوفمبر)') {
    if (this.hasSqlite) {
      try {
        const studentsRows = this.sqlite.prepare(`SELECT * FROM students ORDER BY code ASC`).all();
        if (studentsRows && studentsRows.length > 0) {
          const enrollmentsRows = this.sqlite.prepare(`SELECT * FROM enrollments`).all();
          const attendanceRows = this.sqlite.prepare(`SELECT * FROM attendance`).all();
          let paymentsRows = [];
          try { paymentsRows = this.sqlite.prepare(`SELECT * FROM payments`).all(); } catch (e) {}
          return formatStudentsFromRows(studentsRows, enrollmentsRows, attendanceRows, activeMonth, paymentsRows);
        }
      } catch (err) { console.error('[DB/SQLite] getAllStudents error:', err.message); }
    }
    try {
      if (fs.existsSync(this.jsonFile)) return JSON.parse(fs.readFileSync(this.jsonFile, 'utf8'));
    } catch (err) { console.error('[DB] JSON fallback error:', err.message); }
    return [];
  }

  // ---- PostgreSQL async methods ----
  async pgGetAllStudents(activeMonth = 'شهر 11 (نوفمبر)') {
    if (!this.hasPostgres) return null;
    const [sRes, eRes, aRes, pRes] = await Promise.all([
      this.pool.query('SELECT * FROM students ORDER BY code ASC'),
      this.pool.query('SELECT * FROM enrollments'),
      this.pool.query('SELECT * FROM attendance'),
      this.pool.query('SELECT * FROM payments')
    ]);
    return formatStudentsFromRows(sRes.rows, eRes.rows, aRes.rows, activeMonth, pRes.rows);
  }

  async pgGetDeletedCodes() {
    if (!this.hasPostgres) return [];
    const res = await this.pool.query('SELECT code FROM deleted_codes');
    return res.rows.map(r => r.code);
  }

  async pgGetAuditLogs(limit = 500) {
    if (!this.hasPostgres) return [];
    const res = await this.pool.query('SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT $1', [limit]);
    return res.rows.map(r => ({
      id: r.id,
      userName: r.user_name,
      actionType: r.action_type,
      details: r.details,
      studentCode: r.student_code,
      studentName: r.student_name,
      dateStr: r.date_str,
      timeStr: r.time_str,
      fullTime: r.full_time
    }));
  }

  async pgAddAuditLog(log) {
    if (!this.hasPostgres || !log) return;
    await this.pool.query(
      `INSERT INTO audit_logs (id, user_name, action_type, details, student_code, student_name, date_str, time_str, full_time)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       ON CONFLICT (id) DO NOTHING`,
      [String(log.id || ('log_' + Date.now())), log.userName || 'مشرف', log.actionType || '', log.details || '', log.studentCode || '', log.studentName || '', log.dateStr || '', log.timeStr || '', log.fullTime || '']
    );
  }

  async pgDeleteStudent(code) {
    if (!this.hasPostgres || !code) return;
    const c = String(code).trim();
    await this.pool.query('INSERT INTO deleted_codes (code) VALUES ($1) ON CONFLICT (code) DO NOTHING', [c]);
    await this.pool.query('DELETE FROM payments WHERE student_code = $1', [c]);
    await this.pool.query('DELETE FROM students WHERE code = $1', [c]);
  }

  async pgUpsertStudentInClient(client, st) {
    const code = String(st.code || '').trim();
    if (!code) return;
    await client.query(
      `INSERT INTO students (code, name, area, phone, parent_phone, grade, specialization, reg_date, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())
       ON CONFLICT (code) DO UPDATE SET
         name = EXCLUDED.name, area = EXCLUDED.area, phone = EXCLUDED.phone,
         parent_phone = EXCLUDED.parent_phone, grade = EXCLUDED.grade,
         specialization = EXCLUDED.specialization, reg_date = EXCLUDED.reg_date, updated_at = NOW()`,
      [code, (st.name || '').trim(), (st.area || '').trim(), (st.phone || '').trim(), (st.parentPhone || '').trim(), (st.grade || 'ث1').trim(), (st.specialization || 'عام').trim(), (st.regDate || '').trim()]
    );

    const subjEntries = Object.entries(st.academicSubjects || {}).filter(([, v]) => v && v.teacher);
    const keepSubs = subjEntries.map(([k]) => k);
    if (keepSubs.length > 0) {
      await client.query('DELETE FROM enrollments WHERE student_code = $1 AND NOT (subject = ANY($2::text[]))', [code, keepSubs]);
      await client.query('DELETE FROM attendance WHERE student_code = $1 AND NOT (subject = ANY($2::text[]))', [code, keepSubs]);
      await client.query('DELETE FROM payments WHERE student_code = $1 AND NOT (subject = ANY($2::text[]))', [code, keepSubs]);
    } else {
      await client.query('DELETE FROM enrollments WHERE student_code = $1', [code]);
      await client.query('DELETE FROM attendance WHERE student_code = $1', [code]);
      await client.query('DELETE FROM payments WHERE student_code = $1', [code]);
    }

    for (const [subName, subData] of subjEntries) {
      await client.query(
        `INSERT INTO enrollments (student_code, subject, teacher)
         VALUES ($1, $2, $3)
         ON CONFLICT (student_code, subject) DO UPDATE SET teacher = EXCLUDED.teacher`,
        [code, subName, String(subData.teacher).trim()]
      );

      if (subData.months && typeof subData.months === 'object') {
        for (const [mName, mSessions] of Object.entries(subData.months)) {
          if (!Array.isArray(mSessions)) continue;
          for (let i = 0; i < Math.min(8, mSessions.length); i++) {
            const val = mSessions[i] ? String(mSessions[i]).trim() : '';
            if (!val || val === '_' || val === '-') {
              await client.query(
                'DELETE FROM attendance WHERE student_code = $1 AND subject = $2 AND month = $3 AND session_num = $4',
                [code, subName, mName, i + 1]
              );
            } else {
              await client.query(
                `INSERT INTO attendance (student_code, subject, month, session_num, mark, updated_at)
                 VALUES ($1, $2, $3, $4, $5, NOW())
                 ON CONFLICT (student_code, subject, month, session_num) DO UPDATE SET mark = EXCLUDED.mark, updated_at = NOW()`,
                [code, subName, mName, i + 1, val]
              );
            }
          }
        }
      }

      if (subData.paidMonths && typeof subData.paidMonths === 'object') {
        for (const [mName, pStatus] of Object.entries(subData.paidMonths)) {
          if (!pStatus || pStatus === 'unpaid') {
            await client.query(
              'DELETE FROM payments WHERE student_code = $1 AND subject = $2 AND month = $3',
              [code, subName, mName]
            );
          } else {
            await client.query(
              `INSERT INTO payments (student_code, subject, month, status, updated_at)
               VALUES ($1, $2, $3, $4, NOW())
               ON CONFLICT (student_code, subject, month) DO UPDATE SET status = EXCLUDED.status, updated_at = NOW()`,
              [code, subName, mName, String(pStatus).trim()]
            );
          }
        }
      }
    }
  }

  async pgSyncStudents(studentList) {
    if (!this.hasPostgres || !Array.isArray(studentList) || studentList.length === 0) return;
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      for (const st of studentList) {
        await this.pgUpsertStudentInClient(client, st);
      }
      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      console.error('[DB/PG] pgSyncStudents transaction error:', err.message);
      throw err;
    } finally {
      client.release();
    }
  }

  async pgSeedInitial(studentList, logsList = [], deletedList = []) {
    if (!this.hasPostgres) return;
    console.log(`[DB/PG] Seeding PostgreSQL with ${studentList.length} students...`);
    await this.pgSyncStudents(studentList);
    for (const c of deletedList) {
      await this.pool.query('INSERT INTO deleted_codes (code) VALUES ($1) ON CONFLICT (code) DO NOTHING', [String(c).trim()]);
    }
    for (const log of logsList.slice(0, 500)) {
      await this.pgAddAuditLog(log);
    }
    console.log('[DB/PG] Initial PostgreSQL seed complete!');
  }

  async getRawAttendanceDump() {
    if (!this.hasPostgres && this.dbUrl && Pool) {
      await this.tryConnectPostgres(2, 1000).catch(() => {});
    }
    const out = { engine: this.engine, pgDiagnostics: this.pgDiagnostics, sqliteAttendance: [], postgresAttendance: [] };
    if (this.hasPostgres) {
      for (const [key, sql] of [
        ['postgresStudents', 'SELECT * FROM students ORDER BY code ASC'],
        ['postgresEnrollments', 'SELECT * FROM enrollments'],
        ['postgresPayments', 'SELECT * FROM payments'],
        ['postgresDeletedCodes', 'SELECT * FROM deleted_codes'],
        ['postgresAuditLogs', 'SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 5000'],
        ['postgresLedger', 'SELECT * FROM financial_ledger ORDER BY created_at DESC']
      ]) {
        try { out[key] = (await this.pool.query(sql)).rows; } catch (e) { out[key + 'Error'] = e.message; }
      }
    }
    if (this.hasSqlite) {
      try {
        out.sqliteAttendance = this.sqlite.prepare('SELECT studentCode, subject, month, sessionNum, mark, updatedAt FROM attendance').all();
      } catch (e) { out.sqliteError = e.message; }
    }
    if (this.hasPostgres) {
      try {
        const r = await this.pool.query('SELECT student_code, subject, month, session_num, mark, updated_at FROM attendance');
        out.postgresAttendance = r.rows;
      } catch (e) { out.postgresError = e.message; }
    }
    return out;
  }

  async replaceAllStudentsClean(studentList) {
    if (!Array.isArray(studentList) || studentList.length === 0) return;
    if (this.hasSqlite) {
      try {
        this.sqlite.exec('BEGIN');
        this.sqlite.exec('DELETE FROM attendance');
        this.sqlite.exec('DELETE FROM enrollments');
        this.sqlite.exec('DELETE FROM payments');
        this.sqlite.exec('DELETE FROM students');
        for (const st of studentList) {
          this.syncFullStudent(st);
        }
        this.sqlite.exec('COMMIT');
      } catch (err) {
        try { this.sqlite.exec('ROLLBACK'); } catch (e) {}
        console.error('[DB/SQLite] replaceAllStudentsClean error:', err.message);
      }
    }
    if (this.hasPostgres) {
      const client = await this.pool.connect();
      try {
        await client.query('BEGIN');
        await client.query('DELETE FROM attendance');
        await client.query('DELETE FROM enrollments');
        await client.query('DELETE FROM payments');
        await client.query('DELETE FROM students');
        for (const st of studentList) {
          await this.pgUpsertStudentInClient(client, st);
        }
        await client.query('COMMIT');
      } catch (err) {
        await client.query('ROLLBACK');
        console.error('[DB/PG] replaceAllStudentsClean error:', err.message);
        throw err;
      } finally {
        client.release();
      }
    }
  }

  // ---- Users, Center Settings & Direct Payment Persistence (PG + SQLite) ----
  async seedDefaultUsers(defaultUsers = []) {
    if (!Array.isArray(defaultUsers) || defaultUsers.length === 0) return;
    const now = new Date().toISOString();
    if (this.hasSqlite) {
      try {
        const stmt = this.sqlite.prepare(`
          INSERT INTO app_users (phone, name, password, role, createdAt)
          VALUES (?, ?, ?, ?, ?)
          ON CONFLICT(phone) DO NOTHING
        `);
        for (const u of defaultUsers) {
          if (u && u.phone && u.password) {
            stmt.run(String(u.phone).trim(), String(u.name || '').trim(), String(u.password).trim(), String(u.role || 'مشرف').trim(), now);
          }
        }
      } catch (e) { console.error('[DB/SQLite] seedDefaultUsers error:', e.message); }
    }
    if (this.hasPostgres) {
      try {
        for (const u of defaultUsers) {
          if (u && u.phone && u.password) {
            await this.pool.query(
              `INSERT INTO app_users (phone, name, password, role)
               VALUES ($1, $2, $3, $4)
               ON CONFLICT (phone) DO NOTHING`,
              [String(u.phone).trim(), String(u.name || '').trim(), String(u.password).trim(), String(u.role || 'مشرف').trim()]
            );
          }
        }
      } catch (e) { console.error('[DB/PG] seedDefaultUsers error:', e.message); }
    }
  }

  async getUsers() {
    if (this.hasPostgres) {
      try {
        const res = await this.pool.query('SELECT phone, name, password, role FROM app_users ORDER BY created_at ASC');
        return res.rows;
      } catch (e) { console.error('[DB/PG] getUsers error:', e.message); }
    }
    if (this.hasSqlite) {
      try {
        return this.sqlite.prepare('SELECT phone, name, password, role FROM app_users ORDER BY rowid ASC').all();
      } catch (e) { console.error('[DB/SQLite] getUsers error:', e.message); }
    }
    return [];
  }

  async upsertUser(u) {
    if (!u || !u.phone || !u.name || !u.password) return;
    const phone = String(u.phone).trim();
    const name = String(u.name).trim();
    const password = String(u.password).trim();
    const role = String(u.role || 'مشرف').trim();
    const now = new Date().toISOString();
    if (this.hasSqlite) {
      try {
        this.sqlite.prepare(`
          INSERT INTO app_users (phone, name, password, role, createdAt)
          VALUES (?, ?, ?, ?, ?)
          ON CONFLICT(phone) DO UPDATE SET name = excluded.name, password = excluded.password, role = excluded.role
        `).run(phone, name, password, role, now);
      } catch (e) { console.error('[DB/SQLite] upsertUser error:', e.message); }
    }
    if (this.hasPostgres) {
      await this.pool.query(
        `INSERT INTO app_users (phone, name, password, role)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (phone) DO UPDATE SET name = EXCLUDED.name, password = EXCLUDED.password, role = EXCLUDED.role`,
        [phone, name, password, role]
      );
    }
  }

  async deleteUserByPhone(phone) {
    const p = String(phone || '').trim();
    if (!p) return;
    if (this.hasSqlite) {
      try {
        this.sqlite.prepare('DELETE FROM app_users WHERE phone = ?').run(p);
      } catch (e) { console.error('[DB/SQLite] deleteUser error:', e.message); }
    }
    if (this.hasPostgres) {
      await this.pool.query('DELETE FROM app_users WHERE phone = $1', [p]);
    }
  }

  async getSettings() {
    const out = {};
    if (this.hasPostgres) {
      try {
        const res = await this.pool.query('SELECT key, value FROM center_settings');
        for (const r of res.rows) {
          try { out[r.key] = JSON.parse(r.value); } catch (e) { out[r.key] = r.value; }
        }
        return out;
      } catch (e) { console.error('[DB/PG] getSettings error:', e.message); }
    }
    if (this.hasSqlite) {
      try {
        const rows = this.sqlite.prepare('SELECT key, value FROM center_settings').all();
        for (const r of rows) {
          try { out[r.key] = JSON.parse(r.value); } catch (e) { out[r.key] = r.value; }
        }
      } catch (e) { console.error('[DB/SQLite] getSettings error:', e.message); }
    }
    return out;
  }

  async setSetting(key, val) {
    if (!key) return;
    const raw = typeof val === 'string' ? val : JSON.stringify(val);
    const now = new Date().toISOString();
    if (this.hasSqlite) {
      try {
        this.sqlite.prepare(`
          INSERT INTO center_settings (key, value, updatedAt)
          VALUES (?, ?, ?)
          ON CONFLICT(key) DO UPDATE SET value = excluded.value, updatedAt = excluded.updatedAt
        `).run(String(key), raw, now);
      } catch (e) { console.error('[DB/SQLite] setSetting error:', e.message); }
    }
    if (this.hasPostgres) {
      await this.pool.query(
        `INSERT INTO center_settings (key, value, updated_at)
         VALUES ($1, $2, NOW())
         ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
        [String(key), raw]
      );
    }
  }

  async setPaymentStatus(studentCode, subject, month, status) {
    const sc = String(studentCode || '').trim();
    const sub = String(subject || '').trim();
    const m = String(month || '').trim();
    if (!sc || !sub || !m) return;
    if (this.hasSqlite) {
      try { this.recordPaymentSqlite(sc, sub, m, status); } catch (e) { console.error('[DB/SQLite] setPaymentStatus error:', e.message); }
    }
    if (this.hasPostgres) {
      if (!status || status === 'unpaid') {
        await this.pool.query('DELETE FROM payments WHERE student_code = $1 AND subject = $2 AND month = $3', [sc, sub, m]);
      } else {
        await this.pool.query(
          `INSERT INTO payments (student_code, subject, month, status, updated_at)
           VALUES ($1, $2, $3, $4, NOW())
           ON CONFLICT (student_code, subject, month) DO UPDATE SET status = EXCLUDED.status, updated_at = NOW()`,
          [sc, sub, m, String(status).trim()]
        );
      }
    }
  }

  async saveSharedReport(id, studentCode, filename, pdfBase64) {
    if (!id || !pdfBase64) return;
    const now = new Date().toISOString();
    if (this.hasSqlite) {
      try {
        this.sqlite.prepare(`
          INSERT INTO shared_reports (id, studentCode, filename, pdfBase64, createdAt)
          VALUES (?, ?, ?, ?, ?)
          ON CONFLICT(id) DO UPDATE SET pdfBase64 = excluded.pdfBase64, filename = excluded.filename, createdAt = excluded.createdAt
        `).run(String(id), String(studentCode || ''), String(filename || 'report.pdf'), String(pdfBase64), now);
      } catch (e) { console.error('[DB/SQLite] saveSharedReport error:', e.message); }
    }
    if (this.hasPostgres) {
      await this.pool.query(
        `INSERT INTO shared_reports (id, student_code, filename, pdf_base64, created_at)
         VALUES ($1, $2, $3, $4, NOW())
         ON CONFLICT (id) DO UPDATE SET pdf_base64 = EXCLUDED.pdf_base64, filename = EXCLUDED.filename, created_at = NOW()`,
        [String(id), String(studentCode || ''), String(filename || 'report.pdf'), String(pdfBase64)]
      );
    }
  }

  async getSharedReportById(id) {
    const cleanId = String(id || '').replace(/\.pdf$/i, '').trim();
    if (!cleanId) return null;
    if (this.hasPostgres) {
      try {
        const res = await this.pool.query('SELECT id, student_code, filename, pdf_base64 FROM shared_reports WHERE id = $1 LIMIT 1', [cleanId]);
        if (res.rows && res.rows[0]) {
          return {
            id: res.rows[0].id,
            studentCode: res.rows[0].student_code,
            filename: res.rows[0].filename,
            pdfBase64: res.rows[0].pdf_base64
          };
        }
      } catch (e) { console.error('[DB/PG] getSharedReportById error:', e.message); }
    }
    if (this.hasSqlite) {
      try {
        const row = this.sqlite.prepare('SELECT id, studentCode, filename, pdfBase64 FROM shared_reports WHERE id = ? LIMIT 1').get(cleanId);
        if (row) return row;
      } catch (e) { console.error('[DB/SQLite] getSharedReportById error:', e.message); }
    }
    return null;
  }

  // ---- Financial Ledger Persistence (PostgreSQL + SQLite) ----
  async addLedgerEntry(entry) {
    if (!entry || !entry.id) return;
    const nowIso = entry.createdAt || new Date().toISOString();
    if (this.hasSqlite) {
      try {
        this.sqlite.prepare(`
          INSERT INTO financial_ledger (
            id, receiptNo, txType, paymentMode, studentCode, studentName, grade,
            subject, teacher, month, sessionNum, grossAmount, centerPct,
            centerShare, teacherShare, collectedBy, notes, dateStr, createdAt
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(id) DO NOTHING
        `).run(
          String(entry.id),
          String(entry.receiptNo || ''),
          String(entry.txType || 'income'),
          String(entry.paymentMode || ''),
          String(entry.studentCode || ''),
          String(entry.studentName || ''),
          String(entry.grade || ''),
          String(entry.subject || ''),
          String(entry.teacher || ''),
          String(entry.month || ''),
          Number(entry.sessionNum || 0),
          Number(entry.grossAmount || 0),
          Number(entry.centerPct || 0),
          Number(entry.centerShare || 0),
          Number(entry.teacherShare || 0),
          String(entry.collectedBy || ''),
          String(entry.notes || ''),
          String(entry.dateStr || ''),
          nowIso
        );
      } catch (e) { console.error('[DB/SQLite] addLedgerEntry error:', e.message); }
    }
    if (this.hasPostgres) {
      try {
        await this.pool.query(
          `INSERT INTO financial_ledger (
            id, receipt_no, tx_type, payment_mode, student_code, student_name, grade,
            subject, teacher, month, session_num, gross_amount, center_pct,
            center_share, teacher_share, collected_by, notes, date_str, created_at
          ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,NOW())
          ON CONFLICT (id) DO NOTHING`,
          [
            String(entry.id),
            String(entry.receiptNo || ''),
            String(entry.txType || 'income'),
            String(entry.paymentMode || ''),
            String(entry.studentCode || ''),
            String(entry.studentName || ''),
            String(entry.grade || ''),
            String(entry.subject || ''),
            String(entry.teacher || ''),
            String(entry.month || ''),
            Number(entry.sessionNum || 0),
            Number(entry.grossAmount || 0),
            Number(entry.centerPct || 0),
            Number(entry.centerShare || 0),
            Number(entry.teacherShare || 0),
            String(entry.collectedBy || ''),
            String(entry.notes || ''),
            String(entry.dateStr || '')
          ]
        );
      } catch (e) { console.error('[DB/PG] addLedgerEntry error:', e.message); }
    }
  }

  async getLedgerEntries(limit = 2000) {
    const cap = Math.min(Math.max(Number(limit) || 2000, 50), 10000);
    if (this.hasPostgres) {
      try {
        const res = await this.pool.query(
          `SELECT id, receipt_no AS "receiptNo", tx_type AS "txType", payment_mode AS "paymentMode",
                  student_code AS "studentCode", student_name AS "studentName", grade, subject, teacher,
                  month, session_num AS "sessionNum", gross_amount AS "grossAmount", center_pct AS "centerPct",
                  center_share AS "centerShare", teacher_share AS "teacherShare", collected_by AS "collectedBy",
                  notes, date_str AS "dateStr", created_at AS "createdAt"
           FROM financial_ledger
           ORDER BY created_at DESC
           LIMIT $1`,
          [cap]
        );
        return res.rows.map(r => ({
          ...r,
          sessionNum: Number(r.sessionNum || 0),
          grossAmount: Number(r.grossAmount || 0),
          centerPct: Number(r.centerPct || 0),
          centerShare: Number(r.centerShare || 0),
          teacherShare: Number(r.teacherShare || 0)
        }));
      } catch (e) { console.error('[DB/PG] getLedgerEntries error:', e.message); }
    }
    if (this.hasSqlite) {
      try {
        const rows = this.sqlite.prepare(`
          SELECT id, receiptNo, txType, paymentMode, studentCode, studentName, grade,
                 subject, teacher, month, sessionNum, grossAmount, centerPct,
                 centerShare, teacherShare, collectedBy, notes, dateStr, createdAt
          FROM financial_ledger
          ORDER BY rowid DESC
          LIMIT ?
        `).all(cap);
        return rows.map(r => ({
          ...r,
          sessionNum: Number(r.sessionNum || 0),
          grossAmount: Number(r.grossAmount || 0),
          centerPct: Number(r.centerPct || 0),
          centerShare: Number(r.centerShare || 0),
          teacherShare: Number(r.teacherShare || 0)
        }));
      } catch (e) { console.error('[DB/SQLite] getLedgerEntries error:', e.message); }
    }
    return [];
  }

  async deleteLedgerEntry(id) {
    const cleanId = String(id || '').trim();
    if (!cleanId) return;
    if (this.hasSqlite) {
      try { this.sqlite.prepare('DELETE FROM financial_ledger WHERE id = ?').run(cleanId); } catch (e) {}
    }
    if (this.hasPostgres) {
      try { await this.pool.query('DELETE FROM financial_ledger WHERE id = $1', [cleanId]); } catch (e) {}
    }
  }
}

module.exports = { AraijDatabase };
