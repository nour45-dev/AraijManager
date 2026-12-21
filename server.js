const http = require('http');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const zlib = require('zlib');
const express = require('express');
const cors = require('cors');
const WebSocket = require('ws');

const app = express();
const server = http.createServer(app);

const { AraijDatabase } = require('./db.js');
const dbInstance = new AraijDatabase();

// ✅ FIX 1: تحديد مسار /ws بشكل صريح لضمان عمل الـ reverse proxy على Railway
const wss = new WebSocket.Server({ server, path: '/ws' });

const PORT = process.env.PORT || 3000;
const GOOGLE_APPS_SCRIPT_URL = process.env.SHEETS_URL || 'https://script.google.com/macros/s/AKfycbymmlVQKxkdXpLlsE0Z7DuhizyHHGlEKHesCAj0FJ4lfKlSBJRLThN0GFfISbi5CabmAg/exec';

const DB_FILE = path.join(__dirname, 'students_db.json');
const AUDIT_FILE = path.join(__dirname, 'audit_log.json');
const DELETED_FILE = path.join(__dirname, 'deleted_codes.json');

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Built-in Gzip Compression for JSON API payloads (> 1KB) — cuts 1.5MB student sync to ~90KB (94% mobile data savings!)
app.use('/api', (req, res, next) => {
  const acceptEnc = String(req.headers['accept-encoding'] || '');
  if (!acceptEnc.includes('gzip')) return next();
  const origJson = res.json.bind(res);
  res.json = (body) => {
    try {
      const jsonStr = JSON.stringify(body);
      if (!jsonStr || jsonStr.length < 1024) return origJson(body);
      const gz = zlib.gzipSync(Buffer.from(jsonStr, 'utf8'), { level: 6 });
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Content-Encoding', 'gzip');
      res.setHeader('Vary', 'Accept-Encoding');
      res.setHeader('Content-Length', gz.length);
      return res.send(gz);
    } catch (e) {
      return origJson(body);
    }
  };
  next();
});

// In-Memory State
let students = [];
let auditLogs = [];
let deletedCodes = [];
let serverDataVersion = Date.now();
const processedOfflineTxIds = new Set();

function bumpServerDataVersion() {
  const next = Date.now();
  serverDataVersion = next > serverDataVersion ? next : (serverDataVersion + 1);
  return serverDataVersion;
}

const AUTH_SECRET = process.env.AUTH_SECRET || 'araij-manager-pro-saas-secret-2026';

const DEFAULT_USERS = [
  { name: 'م. وفاء ناصر', phone: '01040581954', password: '0123', role: 'المدير العام (أدمن)' },
  { name: 'م. وفاء ناصر', phone: '01002169889', password: '0123', role: 'المدير العام (أدمن)' },
  { name: 'منار ناصر',    phone: '01006825206', password: '010068', role: 'مشرف' },
  { name: 'Asmaa Hamed',  phone: '01205726935', password: '01205', role: 'مشرف' },
  { name: 'كريمة',        phone: '01096029369', password: '01096', role: 'مشرف' },
  { name: 'نادية',        phone: '01275820862', password: '01275', role: 'مشرف' }
];

const DEFAULT_CENTER_SETTINGS = {
  centerName: 'سنتر الأرائج التعليمي',
  centerSubtitle: 'منظومة الإدارة الذكية المتكاملة',
  teachersMap: {
    "عربي":        ["ا/ احمد عبد القادر", "ا/ سيد عبد العاطي"],
    "كيمياء":      ["ا/ احمد سعيد", "ا/ محمد صلاح"],
    "فزياء":       ["ا/ محمد الجوهري", "ا/ عمر عبد الفضيل", "ا/ محمد مختار"],
    "احياء":       ["ا/ محمد نور", "ا/ محمد علام", "ا/ علي نور"],
    "علوم":        ["ا/ علي نور"],
    "انجليزي":     ["ا/ حماده يوسف"],
    "تاريخ":       ["ا/ رضا صلاح"],
    "جغرافيا":     ["ا/ رضا صلاح"],
    "رياضة":       ["ا/ مصطفي صابر", "ا/ ناصر سعد"],
    "احصاء":       ["ا/ مصطفي صابر"],
    "فرنساوي":     ["ا/ محمد رجب", "ا/ محمود سليمان"],
    "برمجة":       ["م/ محمد ابراهيم"],
    "فلسفة":       ["ا/ احمد الليثي", "ا/ سارة مجدي"],
    "محاسبة":      [],
    "علم نفس":     [],
    "ادارة اعمال": []
  }
};

const DEFAULT_PRICING_RULES = {
  defaultSessionPrice: 50,
  defaultMonthPrice: 300,
  defaultCenterPct: 25,
  autoAbsentEnabled: false,
  autoAbsentMinutes: 120,
  gradePrices: {
    'ث1': { sessionPrice: 50, monthPrice: 300 },
    'ث2': { sessionPrice: 55, monthPrice: 320 },
    'ث3': { sessionPrice: 65, monthPrice: 400 }
  },
  teacherRules: {}
};

const SESSION_ORDINALS_AR = ['الأولى', 'الثانية', 'الثالثة', 'الرابعة', 'الخامسة', 'السادسة', 'السابعة', 'الثامنة'];

let centerSettingsCache = JSON.parse(JSON.stringify(DEFAULT_CENTER_SETTINGS));
let pricingRules = JSON.parse(JSON.stringify(DEFAULT_PRICING_RULES));
let activeSessionTimers = {};
let serverRepairEpoch = 'v8.3.0_clean_20261214';
let waGatewayConfig = { provider: 'none', instanceId: '', token: '' };
const demoSharedReports = new Map();
const customTeachersSet = new Set();

function parsePaidSessionsServer(statusStr) {
  const s = String(statusStr || '').trim();
  if (s === 'paid') {
    return { isMonthPaid: true, isExempt: false, paidSessions: [1, 2, 3, 4, 5, 6, 7, 8] };
  }
  if (s === 'exempt') {
    return { isMonthPaid: true, isExempt: true, paidSessions: [1, 2, 3, 4, 5, 6, 7, 8] };
  }
  if (s.startsWith('sessions:')) {
    const nums = s.slice(9).split(',')
      .map(n => parseInt(n.trim(), 10))
      .filter(n => !isNaN(n) && n >= 1 && n <= 8);
    const uniq = [...new Set(nums)].sort((a, b) => a - b);
    if (uniq.length >= 8) {
      return { isMonthPaid: true, isExempt: false, paidSessions: [1, 2, 3, 4, 5, 6, 7, 8] };
    }
    return { isMonthPaid: false, isExempt: false, paidSessions: uniq };
  }
  return { isMonthPaid: false, isExempt: false, paidSessions: [] };
}

function serializePaidSessionsServer(numsArr) {
  const uniq = [...new Set((numsArr || []).map(n => parseInt(n, 10)).filter(n => !isNaN(n) && n >= 1 && n <= 8))].sort((a, b) => a - b);
  if (uniq.length === 0) return 'unpaid';
  if (uniq.length >= 8) return 'paid';
  return 'sessions:' + uniq.join(',');
}

function resolveSubjectPricingServer(grade, teacher) {
  const gNorm = normalizeGrade(grade || 'ث1');
  const tClean = cleanTeacher(teacher || '') || String(teacher || '').trim();
  const gRule = (pricingRules.gradePrices && pricingRules.gradePrices[gNorm]) || {};
  const tRule = (pricingRules.teacherRules && tClean && pricingRules.teacherRules[tClean]) || {};

  const sessionPrice = Number(tRule.sessionPrice > 0 ? tRule.sessionPrice : (gRule.sessionPrice > 0 ? gRule.sessionPrice : pricingRules.defaultSessionPrice)) || 50;
  const monthPrice = Number(tRule.monthPrice > 0 ? tRule.monthPrice : (gRule.monthPrice > 0 ? gRule.monthPrice : pricingRules.defaultMonthPrice)) || 300;
  const rawPct = tRule.centerPct !== undefined && tRule.centerPct !== '' && !isNaN(Number(tRule.centerPct))
    ? Number(tRule.centerPct)
    : Number(pricingRules.defaultCenterPct ?? 25);
  const centerPct = Math.min(100, Math.max(0, rawPct));
  const teacherPct = Math.round((100 - centerPct) * 100) / 100;
  return { sessionPrice, monthPrice, centerPct, teacherPct };
}

function getActiveTimersListServer() {
  const now = Date.now();
  const cutoff = now - 24 * 60 * 60 * 1000;
  return Object.values(activeSessionTimers || {})
    .filter(t => t && t.startedAt >= cutoff)
    .sort((a, b) => b.startedAt - a.startedAt);
}

function getPublicSettings() {
  return {
    ...centerSettingsCache,
    pricingRules,
    activeSessionTimers: getActiveTimersListServer(),
    waGatewayEnabled: Boolean(waGatewayConfig.provider && waGatewayConfig.provider !== 'none' && waGatewayConfig.instanceId && waGatewayConfig.token),
    waGatewayProvider: waGatewayConfig.provider || 'none',
    waInstanceId: waGatewayConfig.instanceId || ''
  };
}

function rebuildCustomTeachersSet() {
  customTeachersSet.clear();
  const map = (centerSettingsCache && centerSettingsCache.teachersMap) || {};
  Object.values(map).forEach(list => {
    if (Array.isArray(list)) {
      list.forEach(t => {
        if (t && String(t).trim()) customTeachersSet.add(String(t).trim());
      });
    }
  });
}
rebuildCustomTeachersSet();

function normalizeDigitsServer(str) {
  return String(str || '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
}

function signAuthToken(user) {
  const payload = Buffer.from(JSON.stringify({
    phone: user.phone,
    name: user.name,
    role: user.role,
    iat: Date.now()
  })).toString('base64url');
  const sig = crypto.createHmac('sha256', AUTH_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyAuthToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  const expected = crypto.createHmac('sha256', AUTH_SECRET).update(payload).digest('base64url');
  if (sig !== expected) return null;
  try {
    return JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
  } catch (e) {
    return null;
  }
}

try {
  if (fs.existsSync(DELETED_FILE)) {
    deletedCodes = JSON.parse(fs.readFileSync(DELETED_FILE, 'utf8'));
    if (!Array.isArray(deletedCodes)) deletedCodes = [];
    console.log(`[DB] Loaded ${deletedCodes.length} deleted student codes`);
  }
} catch (e) {
  deletedCodes = [];
}

function saveDeletedCodes() {
  try {
    fs.writeFileSync(DELETED_FILE, JSON.stringify(deletedCodes, null, 2), 'utf8');
  } catch (err) {
    console.error('[DB] Error saving deleted_codes.json:', err);
  }
}

// 1. Initialize Students Database
function initDatabase() {
  try {
    const fromDb = dbInstance.getAllStudents('شهر 12 (ديسمبر)');
    if (fromDb && fromDb.length >= 500) {
      students = fromDb.filter(s => s && s.name && !deletedCodes.includes(String(s.code || '').trim()));
      console.log(`[DB] Loaded ${students.length} valid students from SQLite database`);
    } else if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, 'utf8');
      const loaded = JSON.parse(raw);
      const arr = Array.isArray(loaded) ? loaded : Object.values(loaded);
      students = arr.filter(s => s && s.name && s.name.trim() && s.name.trim().length >= 2 && !s.name.includes('غير مسمى') && !deletedCodes.includes(String(s.code || '').trim()));
      console.log(`[DB] Loaded ${students.length} valid students from students_db.json`);
      dbInstance.syncStudentsSqliteBatch(students);
    }

    // Fail-safe: If DB had fewer than 500 students, seed/restore from data.js
    if (!students || students.length < 500) {
      console.warn(`[DB] Warning: DB has only ${students ? students.length : 0} students. Re-seeding master database from data.js...`);
      const dataJsPath = path.join(__dirname, 'data.js');
      if (fs.existsSync(dataJsPath)) {
        const content = fs.readFileSync(dataJsPath, 'utf8');
        const match = content.match(/window\.STUDENTS_DATA\s*=\s*(\[[\s\S]*?\]);/);
        if (match) {
          const rawParsed = JSON.parse(match[1]);
          const parsedArr = Array.isArray(rawParsed) ? rawParsed : Object.values(rawParsed);
          students = parsedArr.filter(s => s && s.name && s.name.trim() && s.name.trim().length >= 2 && !s.name.includes('غير مسمى'));
          saveDatabase();
          dbInstance.syncStudentsSqliteBatch(students);
          console.log(`[DB] Seeded ${students.length} valid students from data.js`);
        }
      }
    }
  } catch (err) {
    console.error('[DB] Error initializing database:', err);
    students = [];
  }

  try {
    if (fs.existsSync(AUDIT_FILE)) {
      auditLogs = JSON.parse(fs.readFileSync(AUDIT_FILE, 'utf8'));
    }
  } catch (e) {
    auditLogs = [];
  }
}

function saveDatabase(changedStudents = null, syncSqliteAll = false) {
  try {
    if (!Array.isArray(students) || students.length === 0) {
      console.warn('[DB] Refusing to overwrite students_db.json with empty or invalid array');
      return;
    }
    bumpServerDataVersion();
    fs.writeFileSync(DB_FILE, JSON.stringify(students, null, 2), 'utf8');
    const dataJsPath = path.join(__dirname, 'data.js');
    fs.writeFileSync(dataJsPath, `window.STUDENTS_DATA = ${JSON.stringify(students, null, 2)};\n`, 'utf8');
    if (Array.isArray(changedStudents) && changedStudents.length > 0) {
      dbInstance.syncStudentsSqliteBatch(changedStudents);
      if (dbInstance.hasPostgres) {
        dbInstance.pgSyncStudents(changedStudents).catch(err => console.error('[DB/PG] Async sync error:', err.message));
      }
    } else if (syncSqliteAll) {
      dbInstance.syncStudentsSqliteBatch(students);
    }
  } catch (err) {
    console.error('[DB] Error saving students_db.json / data.js:', err);
  }
}

function saveAuditLogs() {
  try {
    if (auditLogs.length > 1000) auditLogs = auditLogs.slice(0, 1000);
    fs.writeFileSync(AUDIT_FILE, JSON.stringify(auditLogs, null, 2), 'utf8');
  } catch (err) {
    console.error('[DB] Error saving audit_log.json:', err);
  }
}

initDatabase();

// ====================================================
// 🧹 تنضيف الحروف التالفة (U+FFFD) في قاعدة البيانات — بيشتغل عند كل تشغيل ومبيعملش حاجة لو القاعدة نضيفة
// ====================================================
const BAD_RE = /\uFFFD/;
const TOKEN_RE = /[\u0600-\u06FF\uFFFD0-9A-Za-z]+/g;
const FORCE_FIX = { 'عل?م': 'علوم' };              // "?" = الحرف الضايع (كلمات فيها أكتر من احتمال)
const REMOVE_PLACEHOLDER = process.env.CLEANUP_REMOVE_PLACEHOLDER === '1';  // شيل مواد "مدرس المادة" الفاضية (اختياري)
const hasBad = v => typeof v === 'string' && BAD_RE.test(v);

function mergeSlots(target, extra) {                 // بيملا الخانات الفاضية بس (دمج غير إتلافي)
  if (!Array.isArray(extra)) return target;
  const t = Array.isArray(target) ? target : [];
  while (t.length < 8) t.push('');
  extra.forEach((v, i) => { if (v && String(v).trim() && !String(t[i] || '').trim()) t[i] = v; });
  return t;
}

function isEmptySub(sub) {
  const empty = a => !Array.isArray(a) || !a.some(v => v && String(v).trim());
  return empty(sub && sub.sessions) && Object.values((sub && sub.months) || {}).every(empty);
}

function cleanCorruptedData() {
  const dict = {};
  const addTokens = str => (String(str).match(TOKEN_RE) || []).forEach(t => { if (!BAD_RE.test(t)) dict[t] = (dict[t] || 0) + 1; });
  students.forEach(s => {
    ['name', 'area', 'specialization', 'subjectsSummary', 'teachersSummary'].forEach(k => { if (typeof s[k] === 'string') addTokens(s[k]); });
    Object.keys(s.academicSubjects || {}).forEach(k => { addTokens(k); addTokens((s.academicSubjects[k] || {}).teacher || ''); });
  });
  const dictWords = Object.keys(dict);
  const guess = tok => {
    const key = tok.replace(/\uFFFD+/g, '?');
    if (FORCE_FIX[key]) return FORCE_FIX[key];
    const re = new RegExp('^' + tok.replace(/\uFFFD+/g, '.') + '$');
    const c = dictWords.filter(w => re.test(w)).sort((a, b) => dict[b] - dict[a]);
    if (c.length === 1) return c[0];
    if (c.length > 1 && dict[c[0]] >= 3 * dict[c[1]]) return c[0];
    return null;
  };
  const fix = str => String(str).replace(TOKEN_RE, t => BAD_RE.test(t) ? (guess(t) || t) : t);

  let fixedStudents = 0, mergedDupes = 0, renamed = 0, removedPlaceholders = 0, unresolved = 0;
  const fixedList = [];
  students.forEach(s => {
    let touched = false;
    ['name', 'area', 'specialization'].forEach(k => {
      if (hasBad(s[k])) { const f = fix(s[k]); if (f !== s[k]) { s[k] = f; touched = true; } if (hasBad(f)) unresolved++; }
    });
    const subs = s.academicSubjects;
    if (subs) {
      Object.keys(subs).forEach(key => {
        if (!hasBad(key)) return;
        const f = fix(key);
        if (hasBad(f)) { unresolved++; return; }
        if (subs[f]) {                                   // نسخة زيادة: ادمج الحصص الفاضية في الأصلية واحذف التالفة
          const good = subs[f], bad = subs[key] || {};
          good.sessions = mergeSlots(good.sessions, bad.sessions);
          good.months = good.months || {};
          Object.keys(bad.months || {}).forEach(m => { good.months[m] = mergeSlots(good.months[m], bad.months[m]); });
          delete subs[key]; mergedDupes++;
        } else { subs[f] = subs[key]; delete subs[key]; renamed++; }   // مفيش أصلية: صلّح الاسم بس
        touched = true;
      });
      Object.keys(subs).forEach(key => {
        const sub = subs[key] || {};
        if (hasBad(sub.teacher)) { sub.teacher = fix(sub.teacher); touched = true; }
        if (REMOVE_PLACEHOLDER && sub.teacher === 'مدرس المادة' && isEmptySub(sub)) { delete subs[key]; removedPlaceholders++; touched = true; }
      });
    }
    if (touched || hasBad(s.subjectsSummary) || hasBad(s.teachersSummary) || hasBad(s._searchString)) {
      if (subs) { rebuildStudentSummary(s); s._metrics = computeStudentMetrics(subs); }
      else {
        if (hasBad(s.subjectsSummary)) s.subjectsSummary = fix(s.subjectsSummary);
        if (hasBad(s.teachersSummary)) s.teachersSummary = fix(s.teachersSummary);
      }
      s._searchString = `${s.code} ${s.name} ${s.phone || ''} ${s.parentPhone || ''} ${s.area || ''} ${s.grade || ''} ${s.specialization || ''}`.toLowerCase();
      fixedStudents++;
      fixedList.push(s);
    }
  });
  if (fixedStudents) saveDatabase(fixedList);
  console.log(`[Cleanup] students fixed: ${fixedStudents}, duplicate subjects merged: ${mergedDupes}, subjects renamed: ${renamed}, placeholders removed: ${removedPlaceholders}, unresolved: ${unresolved}`);
}

cleanCorruptedData();

// ✅ FIX 2: WebSocket Real-time Broadcast مع sound flag
function broadcast(data, excludeWs = null) {
  const payload = JSON.stringify(data);
  wss.clients.forEach(client => {
    if (client !== excludeWs && client.readyState === WebSocket.OPEN) {
      try {
        client.send(payload);
      } catch (e) {
        console.warn('[WS] Failed to send to client:', e.message);
      }
    }
  });
}

// ✅ FIX 3: Server-side Heartbeat — يمنع Railway من قفل الـ connections بعد 30 ثانية
const HEARTBEAT_INTERVAL = 20000; // كل 20 ثانية

function heartbeat() {
  this.isAlive = true;
}

const heartbeatTimer = setInterval(() => {
  wss.clients.forEach(ws => {
    if (ws.isAlive === false) {
      console.log('[WS] Terminating dead connection');
      return ws.terminate();
    }
    ws.isAlive = false;
    try {
      ws.ping();
    } catch (e) {}
  });
}, HEARTBEAT_INTERVAL);

wss.on('close', () => {
  clearInterval(heartbeatTimer);
});

wss.on('connection', (ws, req) => {
  const ip = req.socket.remoteAddress;
  console.log(`[WS] Client connected from ${ip}. Total connected: ${wss.clients.size}`);

  // Mark as alive for heartbeat
  ws.isAlive = true;
  ws.on('pong', heartbeat.bind(ws));

  // Send initial welcome & count
  ws.send(JSON.stringify({
    type: 'CONNECTED',
    message: 'Connected to Araij Manager Live Sync Server',
    studentsCount: students.length,
    timestamp: Date.now()
  }));

  ws.on('message', message => {
    try {
      const msg = JSON.parse(message);
      if (msg.type === 'PING') {
        ws.send(JSON.stringify({ type: 'PONG', timestamp: Date.now() }));
        ws.isAlive = true; // Reset heartbeat on client ping too
      } else if (msg.type === 'SYNC_ACTION' || msg.type === 'DATA_UPDATE') {
        const action = msg.action;
        const payload = msg.payload || msg.data || msg;
        const byUser = msg.byUser || msg.sender || 'مشرف';
        const clientId = msg.clientId || '';
        handleSyncAction(action, payload, byUser, ws, clientId);
      }
    } catch (e) {
      console.warn('[WS] Error processing message:', e);
    }
  });

  ws.on('close', () => {
    console.log(`[WS] Client disconnected. Remaining: ${wss.clients.size}`);
  });

  ws.on('error', (err) => {
    console.warn('[WS] Socket error:', err.message);
  });
});

function cleanPhone(raw) {
  if (!raw) return '';
  let str = String(raw).trim();
  if (/[0-9]E[0-9]/i.test(str)) {
    try {
      const num = Math.round(Number(str));
      str = String(num);
    } catch(e) {}
  }
  str = str.replace(/\.0+$/, '');
  if (str.length === 10 && (str.startsWith('10') || str.startsWith('11') || str.startsWith('12') || str.startsWith('15'))) {
    str = '0' + str;
  }
  if (str.length === 9 && (str.startsWith('10') || str.startsWith('11') || str.startsWith('12') || str.startsWith('15'))) {
    str = '0' + str;
  }
  return str;
}

function normalizeMonthKeyServer(name) {
  if (!name || typeof name !== 'string') return '';
  const s = name.trim();
  if (s.includes('10') || s.includes('أكتوبر') || s.includes('اكتوبر')) return 'شهر 10 (أكتوبر)';
  if (s.includes('11') || s.includes('نوفمبر')) return 'شهر 11 (نوفمبر)';
  if (s.includes('12') || s.includes('ديسمبر')) return 'شهر 12 (ديسمبر)';
  if (s.includes('9') || s.includes('سبتمبر')) return 'شهر 9 (سبتمبر)';
  if (s.includes('2') || s.includes('فبراير')) return 'شهر 2 (فبراير)';
  if (s.includes('3') || s.includes('مارس')) return 'شهر 3 (مارس)';
  if (s.includes('4') || s.includes('أبريل') || s.includes('ابريل')) return 'شهر 4 (أبريل)';
  if (s.includes('5') || s.includes('مايو')) return 'شهر 5 (مايو)';
  if (s.includes('يناير')) return 'شهر 1 (يناير)';
  if (s === 'شهر 1' || s === '1') return 'شهر 1';
  return s;
}

function isAbsentMarkServer(val) {
  const s = String(val || '').trim();
  return s === 'غ' || s === 'غائب' || s === 'غايب' || s === 'غياب';
}

// Deep non-destructive merge of student records to preserve multi-month attendance while honoring subject removals
function mergeStudentDeep(existingSt, incomingSt, bulkTarget = null) {
  if (!existingSt) return incomingSt;
  if (!incomingSt) return existingSt;

  // Fast path: When saving Bulk Attendance for one specific (subject, month, sessionIdx), ONLY mutate that exact cell!
  if (bulkTarget && bulkTarget.subject && bulkTarget.month && bulkTarget.sessionIdx !== undefined) {
    const tSubCanon = canonicalSubject(bulkTarget.subject) || bulkTarget.subject;
    const tMonthNorm = normalizeMonthKeyServer(bulkTarget.month) || bulkTarget.month;
    const tIdx = Number(bulkTarget.sessionIdx);
    if (tIdx >= 0 && tIdx < 8) {
      const cloned = JSON.parse(JSON.stringify(existingSt));
      if (incomingSt.lastModifiedBy) cloned.lastModifiedBy = incomingSt.lastModifiedBy;
      if (incomingSt.lastAction) cloned.lastAction = incomingSt.lastAction;
      if (incomingSt.lastActionTime) cloned.lastActionTime = incomingSt.lastActionTime;
      if (!cloned.academicSubjects) cloned.academicSubjects = {};
      const inSubs = incomingSt.academicSubjects || {};
      const inSubObj = inSubs[tSubCanon] || inSubs[bulkTarget.subject];
      if (!cloned.academicSubjects[tSubCanon] && inSubObj && inSubObj.teacher) {
        cloned.academicSubjects[tSubCanon] = {
          teacher: cleanTeacher(inSubObj.teacher) || inSubObj.teacher,
          sessions: Array(8).fill(''),
          months: {},
          paidMonths: {}
        };
      }
      const targetSubObj = cloned.academicSubjects[tSubCanon];
      if (targetSubObj && inSubObj && inSubObj.months) {
        const inM = inSubObj.months[tMonthNorm] || inSubObj.months[bulkTarget.month];
        if (Array.isArray(inM)) {
          if (!targetSubObj.months) targetSubObj.months = {};
          if (!Array.isArray(targetSubObj.months[tMonthNorm])) targetSubObj.months[tMonthNorm] = Array(8).fill('');
          while (targetSubObj.months[tMonthNorm].length < 8) targetSubObj.months[tMonthNorm].push('');
          const nextCellVal = inM[tIdx] !== undefined && inM[tIdx] !== null ? String(inM[tIdx]).trim() : '';
          targetSubObj.months[tMonthNorm][tIdx] = (nextCellVal === '_' ? '' : nextCellVal);
          if (tMonthNorm.includes('12') || (!targetSubObj.months['شهر 12 (ديسمبر)'] && tMonthNorm.includes('11'))) {
            targetSubObj.sessions = [...targetSubObj.months[tMonthNorm]];
          }
        }
      }
      cloned._metrics = computeStudentMetrics(cloned.academicSubjects);
      rebuildStudentSummary(cloned);
      return cloned;
    }
  }

  const merged = { ...existingSt, ...incomingSt };
  if (merged.phone) merged.phone = cleanPhone(merged.phone);
  if (merged.parentPhone) merged.parentPhone = cleanPhone(merged.parentPhone);
  
  // Deep merge academicSubjects
  const exSubs = existingSt.academicSubjects || {};
  const inSubs = incomingSt.academicSubjects;
  
  if (inSubs && typeof inSubs === 'object') {
    const mergedSubs = {};

    Object.keys(inSubs).forEach(subKey => {
      const canon = canonicalSubject(subKey) || subKey;
      const inSub = inSubs[subKey];
      if (!inSub) return;

      const exSub = exSubs[canon] || exSubs[subKey];
      if (!exSub) {
        const months = {};
        if (inSub.months && typeof inSub.months === 'object') {
          Object.keys(inSub.months).forEach(mk => {
            const normM = normalizeMonthKeyServer(mk);
            months[normM] = Array.isArray(inSub.months[mk]) ? [...inSub.months[mk]] : ['', '', '', '', '', '', '', ''];
          });
        }
        mergedSubs[canon] = {
          ...inSub,
          teacher: cleanTeacher(inSub.teacher) || inSub.teacher,
          months
        };
      } else {
        const finalTeacher = (inSub.teacher && !inSub.teacher.includes('مدرس المادة')) ? cleanTeacher(inSub.teacher, canon) : (exSub.teacher || '');

        // Merge months non-destructively while protecting human-recorded Present/Exam marks from stale Absent snapshots
        const months = {};
        Object.keys(exSub.months || {}).forEach(mName => {
          const normM = normalizeMonthKeyServer(mName);
          months[normM] = Array.isArray(exSub.months[mName]) ? [...exSub.months[mName]] : ['', '', '', '', '', '', '', ''];
          while (months[normM].length < 8) months[normM].push('');
        });
        if (inSub.months) {
          Object.keys(inSub.months).forEach(mName => {
            const normM = normalizeMonthKeyServer(mName);
            if (!months[normM] || !Array.isArray(months[normM])) {
              months[normM] = ['', '', '', '', '', '', '', ''];
            } else {
              months[normM] = [...months[normM]];
            }
            while (months[normM].length < 8) months[normM].push('');
            
            if (Array.isArray(inSub.months[mName])) {
              for (let i = 0; i < 8; i++) {
                const rawVal = inSub.months[mName][i];
                const val = (rawVal !== undefined && rawVal !== null) ? String(rawVal).trim() : '';
                if (val !== '' && val !== '_') {
                  const curExisting = String(months[normM][i] || '').trim();
                  // CRITICAL PROTECTION: In full-student background/offline merges, NEVER overwrite a Present mark or Exam Score with 'غ'!
                  if (isAttendancePresentMarkServer(curExisting) && isAbsentMarkServer(val)) {
                    continue;
                  }
                  months[normM][i] = val;
                }
              }
            }
          });
        }

        // Derive primary sessions cleanly from active month (never blindly mix sessions across months)
        const decArr = months['شهر 12 (ديسمبر)'];
        const novArr = months['شهر 11 (نوفمبر)'];
        const octArr = months['شهر 10 (أكتوبر)'];
        const sessions = (Array.isArray(decArr) && decArr.some(Boolean))
          ? [...decArr]
          : ((Array.isArray(novArr) && novArr.some(Boolean))
              ? [...novArr]
              : ((Array.isArray(octArr) && octArr.some(Boolean)) ? [...octArr] : Array(8).fill('')));

        const paidMonths = { ...(exSub.paidMonths || {}) };
        if (inSub.paidMonths && typeof inSub.paidMonths === 'object') {
          Object.keys(inSub.paidMonths).forEach(mName => {
            const normM = normalizeMonthKeyServer(mName) || mName;
            const stVal = inSub.paidMonths[mName];
            if (!stVal || stVal === 'unpaid') {
              delete paidMonths[normM];
            } else {
              paidMonths[normM] = String(stVal).trim();
            }
          });
        }

        mergedSubs[canon] = {
          teacher: finalTeacher,
          sessions,
          months,
          paidMonths
        };
      }
    });

    // CRITICAL OFFLINE SAFETY: Never drop subjects added by Admin/other supervisors while a device was offline,
    // unless incomingSt._explicitSubjectEdit === true (deliberate edit from Edit Student Modal)
    if (!incomingSt._explicitSubjectEdit) {
      Object.keys(exSubs).forEach(exKey => {
        const canonEx = canonicalSubject(exKey) || exKey;
        if (!mergedSubs[canonEx] && exSubs[exKey]) {
          mergedSubs[canonEx] = exSubs[exKey];
        }
      });
    }

    merged.academicSubjects = mergedSubs;
  } else {
    merged.academicSubjects = exSubs;
  }

  rebuildStudentSummary(merged);
  return merged;
}

// Track recent Google Sheets forwards to prevent duplicate row appends
const _recentSheetForwards = new Map();

function isAttendancePresentMarkServer(val) {
  if (!val) return false;
  const s = String(val).trim();
  if (!s || s === '_' || s === '-' || s === 'غ' || s === 'غائب' || s === 'غايب' || s === 'غياب' || s === '0') return false;
  return true;
}

function detectAndStartSessionTimers(existingSt, incomingSt, byUser = 'مشرف') {
  if (!incomingSt || !incomingSt.academicSubjects || !(pricingRules && pricingRules.autoAbsentEnabled !== false)) return;
  const grade = normalizeGrade(incomingSt.grade || (existingSt && existingSt.grade) || 'ث1');
  let touchedTimer = false;

  for (const [rawSub, inSub] of Object.entries(incomingSt.academicSubjects)) {
    if (!inSub || typeof inSub !== 'object') continue;
    const canonSub = canonicalSubject(rawSub) || rawSub;
    const exSub = (existingSt && existingSt.academicSubjects && (existingSt.academicSubjects[canonSub] || existingSt.academicSubjects[rawSub])) || {};
    const teacher = cleanTeacher(inSub.teacher || exSub.teacher || '') || String(inSub.teacher || exSub.teacher || '').trim();
    if (!teacher || teacher.includes('مدرس المادة')) continue;

    const inMonths = inSub.months || {};
    for (const [mKey, mArr] of Object.entries(inMonths)) {
      if (mKey === 'شهر 1' || mKey === 'شهر 9 (سبتمبر)' || !Array.isArray(mArr)) continue;
      const normM = normalizeMonthKeyServer(mKey) || mKey;
      const oldArr = (exSub.months && exSub.months[normM]) || [];
      for (let sIdx = 0; sIdx < Math.min(8, mArr.length); sIdx++) {
        const newVal = String(mArr[sIdx] || '').trim();
        const oldVal = String(oldArr[sIdx] || '').trim();
        if (isAttendancePresentMarkServer(newVal) && !isAttendancePresentMarkServer(oldVal)) {
          const timerKey = `${grade}||${canonSub}||${teacher}||${normM}||${sIdx}`;
          const existingTimer = activeSessionTimers[timerKey];
          if (!existingTimer) {
            activeSessionTimers[timerKey] = {
              key: timerKey,
              grade,
              subject: canonSub,
              teacher,
              month: normM,
              sessionIdx: sIdx,
              startedAt: Date.now(),
              startedBy: byUser,
              finalizedAt: null,
              autoAbsentCount: 0
            };
            touchedTimer = true;
          }
        }
      }
    }
  }

  if (touchedTimer) {
    // Prune timers older than 48h to keep settings compact
    const minTs = Date.now() - 48 * 60 * 60 * 1000;
    for (const [k, v] of Object.entries(activeSessionTimers)) {
      if (!v || v.startedAt < minTs) delete activeSessionTimers[k];
    }
    dbInstance.setSetting('activeSessionTimers', activeSessionTimers).catch(() => {});
    broadcast({
      type: 'SESSION_TIMERS_UPDATE',
      timers: getActiveTimersListServer(),
      autoAbsentMinutes: Number(pricingRules.autoAbsentMinutes) || 120,
      timestamp: Date.now()
    });
  }
}

async function runAutoAbsentSweep(forceKey = null, triggeredBy = 'النظام التلقائي (بعد ساعتين)') {
  if (!forceKey && pricingRules && pricingRules.autoAbsentEnabled === false) return { finalized: 0, markedStudents: 0 };
  const windowMs = (Math.max(5, Number(pricingRules.autoAbsentMinutes) || 120)) * 60 * 1000;
  const now = Date.now();
  let finalizedSessions = 0;
  let totalMarked = 0;
  const allChangedStudents = [];

  for (const [tKey, timer] of Object.entries(activeSessionTimers || {})) {
    if (!timer || timer.finalizedAt) continue;
    const isDue = forceKey ? (tKey === forceKey) : ((now - timer.startedAt) >= windowMs);
    if (!isDue) continue;

    const sessionMarked = [];
    const sIdx = Number(timer.sessionIdx);
    students.forEach(st => {
      if (!st || !st.academicSubjects) return;
      if (normalizeGrade(st.grade) !== timer.grade) return;
      const subObj = st.academicSubjects[timer.subject];
      if (!subObj) return;
      const stTeacher = cleanTeacher(subObj.teacher || '') || String(subObj.teacher || '').trim();
      if (timer.teacher && stTeacher !== timer.teacher) return;

      if (!subObj.months) subObj.months = {};
      if (!Array.isArray(subObj.months[timer.month])) {
        subObj.months[timer.month] = ['', '', '', '', '', '', '', ''];
      }
      while (subObj.months[timer.month].length < 8) subObj.months[timer.month].push('');

      const curVal = String(subObj.months[timer.month][sIdx] || '').trim();
      if (!curVal || curVal === '_' || curVal === '-') {
        subObj.months[timer.month][sIdx] = 'غ';
        if (timer.month.includes('11') && Array.isArray(subObj.sessions)) {
          while (subObj.sessions.length < 8) subObj.sessions.push('');
          subObj.sessions[sIdx] = 'غ';
        }
        st._metrics = computeStudentMetrics(st.academicSubjects);
        rebuildStudentSummary(st);
        sessionMarked.push(st);
        allChangedStudents.push(st);
      }
    });

    timer.finalizedAt = now;
    timer.autoAbsentCount = sessionMarked.length;
    finalizedSessions++;
    totalMarked += sessionMarked.length;

    const dObj = new Date(now);
    const dateStr = dObj.toLocaleDateString('ar-EG');
    const timeStr = dObj.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const logItem = {
      id: 'log_autoabs_' + now + '_' + finalizedSessions,
      userName: triggeredBy,
      actionType: 'رصد غياب تلقائي ذكي',
      details: `تسجيل غياب تلقائي لـ (${sessionMarked.length}) طالب متأخر بعد إغلاق حصة (${timer.sessionIdx + 1}) لمادة ${timer.subject} (${timer.teacher} - ${timer.grade} - ${timer.month})`,
      studentCode: '',
      studentName: '',
      dateStr,
      timeStr,
      fullTime: `${dateStr} - ${timeStr}`
    };
    auditLogs.unshift(logItem);
    if (dbInstance.hasPostgres) {
      dbInstance.pgAddAuditLog(logItem).catch(() => {});
    }
  }

  if (finalizedSessions > 0) {
    if (allChangedStudents.length > 0) saveDatabase(allChangedStudents);
    saveAuditLogs();
    await dbInstance.setSetting('activeSessionTimers', activeSessionTimers).catch(() => {});
    broadcast({
      type: 'DATA_UPDATE',
      action: 'auto_absent_sweep',
      payload: { students: allChangedStudents, timers: getActiveTimersListServer() },
      data: { students: allChangedStudents },
      byUser: triggeredBy,
      timestamp: Date.now(),
      studentsCount: students.length,
      sound: totalMarked > 0
    });
    broadcast({
      type: 'SESSION_TIMERS_UPDATE',
      timers: getActiveTimersListServer(),
      autoAbsentMinutes: Number(pricingRules.autoAbsentMinutes) || 120,
      timestamp: Date.now()
    });
  }

  return { finalized: finalizedSessions, markedStudents: totalMarked, timers: getActiveTimersListServer() };
}

// Central Handler for Sync Actions (both REST & WS)
function handleSyncAction(action, payload, byUser = 'مشرف', sourceWs = null, clientId = '') {
  let updatedCount = 0;
  const changedStudents = [];
  let addedAuditLog = false;
  const now = new Date();
  const dateStr = now.toLocaleDateString('ar-EG');
  const timeStr = now.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

  if (action === 'add_student') {
    const newSt = payload.student || payload;
    const code = String(newSt.code || '').trim();
    const existingIdx = students.findIndex(s => String(s.code).trim() === code);
    if (existingIdx >= 0) {
      students[existingIdx] = mergeStudentDeep(students[existingIdx], newSt);
      changedStudents.push(students[existingIdx]);
    } else {
      rebuildStudentSummary(newSt);
      students.unshift(newSt);
      changedStudents.push(newSt);
    }
    updatedCount = 1;

    auditLogs.unshift({
      id: 'log_' + Date.now(),
      userName: byUser,
      actionType: 'تسجيل طالب جديد',
      details: `تسجيل الطالب "${newSt.name}" بالكود #${code}`,
      studentCode: code,
      studentName: newSt.name,
      dateStr,
      timeStr,
      fullTime: `${dateStr} - ${timeStr}`
    });
    addedAuditLog = true;

  } else if (action === 'update_session_cell') {
    // Ultra-compact atomic cell delta (~140 bytes) — zero risk of overwriting other subjects or stale offline snapshots!
    const code = String(payload.code || '').trim();
    const rawSub = String(payload.subject || '').trim();
    const canonSub = canonicalSubject(rawSub) || rawSub;
    const rawMonth = String(payload.month || 'شهر 11 (نوفمبر)').trim();
    const normM = normalizeMonthKeyServer(rawMonth) || rawMonth;
    const sIdx = parseInt(payload.sessionIdx ?? '0', 10);
    const val = payload.value !== undefined && payload.value !== null ? String(payload.value).trim() : '';

    const idx = students.findIndex(s => String(s.code).trim() === code);
    if (idx >= 0 && sIdx >= 0 && sIdx < 8 && canonSub) {
      const targetSt = students[idx];
      if (!targetSt.academicSubjects) targetSt.academicSubjects = {};
      const subKey = targetSt.academicSubjects[canonSub] ? canonSub : (targetSt.academicSubjects[rawSub] ? rawSub : canonSub);
      if (!targetSt.academicSubjects[subKey]) {
        const tClean = cleanTeacher(payload.teacher || '') || String(payload.teacher || '').trim();
        if (tClean) {
          targetSt.academicSubjects[subKey] = { teacher: tClean, sessions: Array(8).fill(''), months: {}, paidMonths: {} };
        }
      }
      const subObj = targetSt.academicSubjects[subKey];
      if (subObj) {
        if (!subObj.months) subObj.months = {};
        if (!Array.isArray(subObj.months[normM])) subObj.months[normM] = Array(8).fill('');
        while (subObj.months[normM].length < 8) subObj.months[normM].push('');
        const oldVal = String(subObj.months[normM][sIdx] || '').trim();

        // Trigger live QR session timer ONLY when explicitly scanned via live QR gate (never on historical/table edits)
        if (payload.fromQrScanner === true && isAttendancePresentMarkServer(val) && !isAttendancePresentMarkServer(oldVal)) {
          const fakeIncoming = {
            grade: targetSt.grade,
            academicSubjects: {
              [subKey]: {
                teacher: subObj.teacher,
                months: { [normM]: Object.assign(Array(8).fill(''), { [sIdx]: val }) }
              }
            }
          };
          detectAndStartSessionTimers(targetSt, fakeIncoming, byUser);
        }

        subObj.months[normM][sIdx] = val;
        if (normM.includes('12') || (!subObj.months['شهر 12 (ديسمبر)'] && normM.includes('11'))) {
          if (!Array.isArray(subObj.sessions)) subObj.sessions = Array(8).fill('');
          while (subObj.sessions.length < 8) subObj.sessions.push('');
          subObj.sessions[sIdx] = val;
        }
        targetSt._metrics = computeStudentMetrics(targetSt.academicSubjects);
        rebuildStudentSummary(targetSt);
        changedStudents.push(targetSt);
        updatedCount = 1;
        payload.student = targetSt;

        auditLogs.unshift({
          id: 'log_' + Date.now(),
          userName: byUser,
          actionType: 'رصد حضور طالب',
          details: `رصد (${val || 'تفريغ'}) للحصة ${sIdx + 1} (${normM}) لمادة ${subKey} للطالب "${targetSt.name}" (#${code})`,
          studentCode: code,
          studentName: targetSt.name,
          dateStr,
          timeStr,
          fullTime: `${dateStr} - ${timeStr}`
        });
        addedAuditLog = true;
      }
    }

  } else if (action === 'update_student') {
    const updated = payload.student || payload;
    const code = String(updated.code || '').trim();
    const idx = students.findIndex(s => String(s.code).trim() === code);
    if (idx >= 0) {
      students[idx] = mergeStudentDeep(students[idx], updated);
      changedStudents.push(students[idx]);
    } else {
      rebuildStudentSummary(updated);
      students.unshift(updated);
      changedStudents.push(updated);
    }
    updatedCount = 1;

    auditLogs.unshift({
      id: 'log_' + Date.now(),
      userName: byUser,
      actionType: 'تعديل بيانات طالب',
      details: `تعديل بيانات/حصص الطالب "${updated.name}" (#${code})`,
      studentCode: code,
      studentName: updated.name,
      dateStr,
      timeStr,
      fullTime: `${dateStr} - ${timeStr}`
    });
    addedAuditLog = true;

  } else if (action === 'delete_student') {
    const code = String(payload.code || '').trim();
    if (code && !deletedCodes.includes(code)) {
      deletedCodes.push(code);
      saveDeletedCodes();
    }
    const target = students.find(s => String(s.code).trim() === code);
    const targetName = target ? target.name : '';
    students = students.filter(s => String(s.code).trim() !== code);
    dbInstance.deleteStudent(code);
    updatedCount = 1;

    auditLogs.unshift({
      id: 'log_' + Date.now(),
      userName: byUser,
      actionType: 'حذف طالب',
      details: `حذف الطالب "${targetName}" (#${code}) نهائياً`,
      studentCode: code,
      studentName: targetName,
      dateStr,
      timeStr,
      fullTime: `${dateStr} - ${timeStr}`
    });
    addedAuditLog = true;

  } else if (action === 'batch_update_students' || action === 'bulk_session') {
    const batchList = payload.students || [];
    const bulkTarget = payload.bulkTarget || null;
    batchList.forEach(st => {
      const code = String(st.code || '').trim();
      const idx = students.findIndex(s => String(s.code).trim() === code);
      if (idx >= 0) {
        students[idx] = mergeStudentDeep(students[idx], st, bulkTarget);
        changedStudents.push(students[idx]);
      } else {
        rebuildStudentSummary(st);
        students.unshift(st);
        changedStudents.push(st);
      }
    });
    updatedCount = batchList.length;

    auditLogs.unshift({
      id: 'log_' + Date.now(),
      userName: byUser,
      actionType: 'رصد جماعي للحضور',
      details: `رصد وتحديث حضور ${batchList.length} طالب دفعة واحدة`,
      studentCode: '',
      studentName: '',
      dateStr,
      timeStr,
      fullTime: `${dateStr} - ${timeStr}`
    });
    addedAuditLog = true;

  } else if (action === 'log_activity') {
    const log = payload.log || payload;
    auditLogs.unshift(log);
    addedAuditLog = true;
  }

  saveDatabase(changedStudents);
  saveAuditLogs();
  if (addedAuditLog && auditLogs[0] && dbInstance.hasPostgres) {
    dbInstance.pgAddAuditLog(auditLogs[0]).catch(err => console.error('[DB/PG] audit log error:', err.message));
  }

  // ✅ FIX 4: Broadcast مع sound: true لتشغيل الصوت عند كل المشرفين
  broadcast({
    type: 'DATA_UPDATE',
    action,
    payload,
    data: payload,
    byUser,
    sender: byUser,
    clientId,
    timestamp: Date.now(),
    studentsCount: students.length,
    sound: true   // 🔔 علامة تشغيل الصوت عند المستلمين
  }, sourceWs);

  // Forward to Google Sheets Webhook asynchronously in background (with deduplication)
  if (GOOGLE_APPS_SCRIPT_URL) {
    const stObj = payload && (payload.student || payload);
    const stCode = stObj && stObj.code ? String(stObj.code).trim() : '';
    const dedupKey = stCode ? `${stCode}_${stObj.teachersSummary || ''}` : '';
    const lastSent = dedupKey ? (_recentSheetForwards.get(dedupKey) || 0) : 0;
    if (!dedupKey || (Date.now() - lastSent > 4000) || action === 'delete_student') {
      if (dedupKey) _recentSheetForwards.set(dedupKey, Date.now());
      forwardToGoogleSheets(action, payload, byUser);
    }
  }

  return { status: 'success', action, updatedCount, totalStudents: students.length };
}

// Background forwarding to Google Sheets
function forwardToGoogleSheets(action, payload, byUser) {
  try {
    const https = require('https');
    const httpLib = GOOGLE_APPS_SCRIPT_URL.startsWith('https') ? https : http;
    const bodyStr = JSON.stringify({ action, ...payload, byUser });
    const urlObj = new URL(GOOGLE_APPS_SCRIPT_URL);

    const req = httpLib.request(urlObj, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(bodyStr)
      }
    });

    req.on('error', (err) => {
      console.warn('[Google Sheets Relay] Relay error (non-fatal):', err.message);
    });

    req.write(bodyStr);
    req.end();
  } catch (e) {
    // Non-fatal background forward
  }
}

// Canonical helpers for server-side sheet parsing
const GOOGLE_SHEET_CSV_URL = 'https://docs.google.com/spreadsheets/d/13J9pKu0dnL4rcyhYDTh3lQY2upe2yCc7jaV16AhTCpI/export?format=csv&gid=0';

function canonicalSubject(name) {
  if (!name) return '';
  const n = String(name).trim();
  // CRITICAL: احصاء MUST precede رياضة so Statistics is completely isolated from Math
  if (n === 'إحصاء' || n === 'احصاء' || n.includes('احص') || n.includes('إحص')) return 'احصاء';
  if (n === 'فيزياء' || n === 'فزياء' || n.includes('فيز') || n.includes('فزي')) return 'فزياء';
  if (n === 'أحياء' || n === 'احياء' || n.includes('أحي') || n.includes('احي')) return 'احياء';
  if (n === 'كيمياء' || n.includes('كيم')) return 'كيمياء';
  if (n === 'رياضيات' || n === 'رياضة' || n.includes('رياض')) return 'رياضة';
  if (n === 'لغة عربية' || n === 'عربى' || n === 'عربي' || n.includes('عرب')) return 'عربي';
  if (n === 'لغة انجليزية' || n === 'إنجليزي' || n === 'انجليزي' || n.includes('انجل') || n.includes('إنجل')) return 'انجليزي';
  if (n === 'لغة فرنسية' || n === 'فرنساوى' || n === 'فرنساوي' || n.includes('فرنس')) return 'فرنساوي';
  if (n.includes('تار')) return 'تاريخ';
  if (n.includes('جغراف')) return 'جغرافيا';
  if (n.includes('فلسف')) return 'فلسفة';
  if (n.includes('برمج')) return 'برمجة';
  return n;
}

function cleanTeacher(raw) {
  if (!raw) return '';
  let t = String(raw).trim();
  // Strip all bracket expressions like [شهر 10 (أكتوبر): _, _, ...] or [حصص: ...]
  t = t.replace(/\[[^\]]*\]/g, ' ').replace(/\[.*$/, ' ').trim();
  t = t.replace(/(شهر\s*\d+|أكتوبر|سبتمبر|نوفمبر|ديسمبر|يناير|فبراير|مارس|أبريل|مايو|يونيو|يوليو|أغسطس|حصص)[\s\S]*/i, '').trim();

  // Normalize prefixes
  t = t.replace(/^(أستاذ|الاستاذ|الأستاذ|استاذ|أ\.|ا\.)\s*/i, 'ا/ ');
  t = t.replace(/^(م\.|مهندس|المهندس)\s*/i, 'م/ ');
  t = t.replace(/^(د\.|دكتور|الدكتور)\s*/i, 'د/ ');
  t = t.replace(/^ا\s*[\/.-]\s*/, 'ا/ ');
  t = t.replace(/^م\s*[\/.-]\s*/, 'م/ ');
  t = t.replace(/^د\s*[\/.-]\s*/, 'د/ ');
  t = t.replace(/\s+/g, ' ').trim();

  // Respect exact teacher names configured in dynamic Center Settings
  if (customTeachersSet.has(t)) return t;

  // Canonical mapping for known teachers
  if (/مص[طت]?ف[يى].*صابر|مص[طت]?ف[يى]|صابر/i.test(t)) return 'ا/ مصطفي صابر';
  if (/احمد.*(عبد|قادر)|عبد.*قادر/i.test(t)) return 'ا/ احمد عبد القادر';
  if (/محمد.*الجو|الجوهري/i.test(t)) return 'ا/ محمد الجوهري';
  if (/حماد[هة]/i.test(t)) return 'ا/ حماده يوسف';
  if (/احمد.*الليث|الليثي/i.test(t)) return 'ا/ احمد الليثي';
  if (/احمد.*سعيد/i.test(t)) return 'ا/ احمد سعيد';
  if (/رضا/i.test(t)) return 'ا/ رضا صلاح';
  if (/سار[هة]/i.test(t)) return 'ا/ سارة مجدي';
  if (/سمي[هة]/i.test(t)) return 'ا/ سمية محمود';
  if (/سيد.*عبد.*العاط/i.test(t)) return 'ا/ سيد عبد العاطي';
  if (/علي.*نور/i.test(t)) return 'ا/ علي نور';
  if (/عمر.*عبد.*الفضيل/i.test(t)) return 'ا/ عمر عبد الفضيل';
  if (/محمد.*رجب|رجب/i.test(t)) return 'ا/ محمد رجب';
  if (/محمد.*صبحي|صبحي/i.test(t)) return 'ا/ محمد صبحي';
  if (/محمد.*صلاح/i.test(t)) return 'ا/ محمد صلاح';
  if (/محمد.*علام|علام/i.test(t)) return 'ا/ محمد علام';
  if (/محمد.*مختار|مختار/i.test(t)) return 'ا/ محمد مختار';
  if (/محمد.*نور/i.test(t) && !/نور\s*الدين/.test(t)) return 'ا/ محمد نور';
  if (/ناصر.*سعد/i.test(t)) return 'ا/ ناصر سعد';
  if (/محمد.*ابراهيم/i.test(t)) return 'م/ محمد ابراهيم';
  if (/نور\s*الدين/i.test(t)) return 'م/ نور الدين';
  if (/ايمن.*شعبان/i.test(t)) return 'ا/ ايمن شعبان';
  if (/محمود.*سليمان/i.test(t)) return 'ا/ محمود سليمان';

  // Check invalid or dummy
  if (!t || t === '.' || t === 'علوم' || t.includes('مدرس المادة') || t.includes('مدرس ماده') || t === 'ا' || t === 'م' || t === 'ا/' || t === 'جديد' || t === 'مدرس آخر' || t.length <= 2) {
    return '';
  }
  return t;
}

function normalizeGrade(g) {
  if (!g) return 'ث1';
  const str = String(g).trim();
  if (str.includes('1') || str.includes('١') || str.includes('أولى')) return 'ث1';
  if (str.includes('2') || str.includes('٢') || str.includes('ثانية')) return 'ث2';
  if (str.includes('3') || str.includes('٣') || str.includes('ثالثة')) return 'ث3';
  return 'ث1';
}

function parseAcademicSubjectsFromSummary(subjectsSummary, teachersSummary) {
  const result = {};
  if (teachersSummary && typeof teachersSummary === 'string') {
    const parts = teachersSummary.split(/[|\n;]/).map(p => p.trim()).filter(Boolean);
    parts.forEach(p => {
      const slash = p.indexOf('/');
      if (slash > -1) {
        const rawSub = p.substring(0, slash).trim();
        const canon = canonicalSubject(rawSub);
        if (!canon || hasBad(canon)) return;
        let tPart = p.substring(slash + 1).trim();
        let primarySessions = null;
        const months = {};

        const sessRegex = /\[(شهر\s*[^:]+|حصص):\s*([^\]]*)\]/g;
        let sessMatch;
        let hasExplicitMonthTags = false;
        while ((sessMatch = sessRegex.exec(tPart)) !== null) {
          const tag = sessMatch[1].trim();
          const rawSess = sessMatch[2].split(',').map(s => s.trim());
          const parsed = [];
          for (let i = 0; i < 8; i++) {
            parsed[i] = (i < rawSess.length && rawSess[i] !== '_' && rawSess[i] !== '-') ? rawSess[i] : '';
          }
          if (tag === 'حصص') {
            primarySessions = [...parsed];
          } else if (tag === 'شهر 1' || tag === 'شهر 9 (سبتمبر)' || tag === 'شهر 9') {
            hasExplicitMonthTags = true;
            if (!months['شهر 9 (سبتمبر)']) months['شهر 9 (سبتمبر)'] = [...parsed];
          } else {
            hasExplicitMonthTags = true;
            const normTag = normalizeMonthKeyServer(tag);
            if (!months[normTag]) months[normTag] = ['', '', '', '', '', '', '', ''];
            for (let i = 0; i < 8; i++) {
              if (parsed[i]) months[normTag][i] = parsed[i];
            }
          }
        }
        tPart = tPart.replace(/\[(شهر\s*[^:]+|حصص):\s*([^\]]*)\]/g, '').replace(/\[.*$/, '').trim();

        const cleanT = cleanTeacher(tPart);
        // Only keep if cleanT is a real non-dummy teacher
        if (cleanT && !cleanT.includes('مدرس المادة')) {
          if (!hasExplicitMonthTags && primarySessions && primarySessions.some(Boolean)) {
            if (!months['شهر 11 (نوفمبر)']) months['شهر 11 (نوفمبر)'] = ['', '', '', '', '', '', '', ''];
            for (let i = 0; i < 8; i++) {
              if (primarySessions[i] && !months['شهر 11 (نوفمبر)'][i]) {
                months['شهر 11 (نوفمبر)'][i] = primarySessions[i];
              }
            }
          }
          const octFinal = months['شهر 10 (أكتوبر)'] || ['', '', '', '', '', '', '', ''];
          const novFinal = months['شهر 11 (نوفمبر)'] || ['', '', '', '', '', '', '', ''];
          const decFinal = months['شهر 12 (ديسمبر)'];
          months['شهر 10 (أكتوبر)'] = octFinal;
          months['شهر 11 (نوفمبر)'] = novFinal;

          const sessions = (Array.isArray(decFinal) && decFinal.some(Boolean))
            ? [...decFinal]
            : (novFinal.some(Boolean) ? [...novFinal] : (octFinal.some(Boolean) ? [...octFinal] : (primarySessions || ['', '', '', '', '', '', '', ''])));

          if (!result[canon]) {
            result[canon] = {
              teacher: cleanT,
              sessions: sessions,
              months: months
            };
          } else {
            result[canon].teacher = cleanT || result[canon].teacher;
            Object.keys(months).forEach(mk => {
              if (!result[canon].months[mk]) result[canon].months[mk] = ['', '', '', '', '', '', '', ''];
              for (let i = 0; i < 8; i++) {
                if (months[mk][i] && !result[canon].months[mk][i]) {
                  result[canon].months[mk][i] = months[mk][i];
                }
              }
            });
          }
        }
      }
    });
  }

  // NOTE: do NOT populate dummy slots with teacher: 'مدرس المادة' from subjectsSummary
  return result;
}

function computeStudentMetrics(academicSubjects) {
  let totalScore = 0;
  let totalMax = 0;
  let totalPresent = 0;
  let totalAbsent = 0;
  let totalRecorded = 0;

  const subjects = academicSubjects || {};
  Object.keys(subjects).forEach(subKey => {
    const sessions = subjects[subKey].sessions || [];
    sessions.forEach(val => {
      if (!val || !val.trim()) return;
      const cleanVal = val.trim();
      totalRecorded++;
      if (cleanVal === 'غ' || cleanVal === 'غايب' || cleanVal === 'غياب') {
        totalAbsent++;
      } else if (cleanVal === '✓' || cleanVal === 'حاضر' || cleanVal === 'حضر') {
        totalPresent++;
      } else if (cleanVal.includes('/')) {
        totalPresent++;
        const parts = cleanVal.split('/');
        const earned = parseFloat(parts[0]);
        const max = parseFloat(parts[1]);
        if (!isNaN(earned) && !isNaN(max) && max > 0) {
          totalScore += earned;
          totalMax += max;
        }
      } else {
        const num = parseFloat(cleanVal);
        if (!isNaN(num)) {
          totalPresent++;
          totalScore += num;
          totalMax += 20;
        } else {
          totalPresent++;
        }
      }
    });
  });

  const attendanceRate = totalRecorded > 0 ? Math.round((totalPresent / totalRecorded) * 100) : 100;
  const averageScore = totalMax > 0 ? Math.round((totalScore / totalMax) * 100 * 10) / 10 : 0;

  return { totalScore, totalMax, totalPresent, totalAbsent, totalRecordedSessions: totalRecorded, attendanceRate, averageScore };
}

function rebuildStudentSummary(st) {
  if (!st || !st.academicSubjects) return;
  // Prune any dummy slots where teacher is empty or 'مدرس المادة'
  Object.keys(st.academicSubjects).forEach(k => {
    const subObj = st.academicSubjects[k] || {};
    const t = cleanTeacher(subObj.teacher);
    if (!t || t.includes('مدرس المادة') || t.includes('مدرس ماده')) {
      delete st.academicSubjects[k];
    } else {
      subObj.teacher = t;
    }
  });

  const subs = Object.keys(st.academicSubjects);
  st.subjectsSummary = subs.join(', ');
  st.teachersSummary = subs.map(k => {
    const subObj = st.academicSubjects[k] || {};
    const tName = cleanTeacher(subObj.teacher);
    if (!tName) return null;
    let p = `${k}/${tName}`;
    if (subObj.sessions && Array.isArray(subObj.sessions) && subObj.sessions.some(s => s && String(s).trim())) {
      const sessStr = subObj.sessions.map(s => (s && String(s).trim()) ? String(s).trim() : '_').join(', ');
      p += ` [حصص: ${sessStr}]`;
    }
    if (subObj.months && typeof subObj.months === 'object') {
      Object.keys(subObj.months).forEach(mName => {
        if (mName !== 'شهر 1' && mName !== 'شهر 9 (سبتمبر)') {
          const mSess = subObj.months[mName];
          if (Array.isArray(mSess) && mSess.some(s => s && String(s).trim())) {
            const mStr = mSess.map(s => (s && String(s).trim()) ? String(s).trim() : '_').join(', ');
            p += ` [${mName}: ${mStr}]`;
          }
        }
      });
    }
    return p;
  }).filter(Boolean).join(' | ');
}

// Automatic Live Pull from Google Sheets
let _isSyncingSheets = false;
async function syncFromGoogleSheets() {
  if (_isSyncingSheets) return;
  _isSyncingSheets = true;
  try {
    const https = require('https');
    let fetchedStudents = [];

    // Helper to fetch via HTTPS with redirects
    const fetchUrl = (targetUrl) => new Promise((resolve, reject) => {
      const get = (url, depth = 0) => {
        if (depth > 5) return reject(new Error('Too many redirects'));
        https.get(url, (res) => {
          if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
            res.resume();
            return get(res.headers.location, depth + 1);
          }
          // ✅ FIX: بدون setEncoding كل chunk بيتفك لوحده، وأي حرف عربي (بايتين) بيتقطع بين chunk وchunk بيتحول لـ ��
          res.setEncoding('utf8');
          let data = '';
          res.on('data', chunk => data += chunk);
          res.on('end', () => resolve(data));
        }).on('error', reject);
      };
      get(targetUrl);
    });

    // 1. Try Google Apps Script API first
    try {
      const jsonRaw = await fetchUrl(`${GOOGLE_APPS_SCRIPT_URL}?action=get_all&_t=${Date.now()}`);
      const parsed = JSON.parse(jsonRaw);
      if (parsed && parsed.status === 'success' && Array.isArray(parsed.students) && parsed.students.length > 500) {
        fetchedStudents = parsed.students;
        console.log(`[Google Sheets Sync] Successfully fetched ${fetchedStudents.length} students from Apps Script API`);
      }
    } catch (apiErr) {
      console.warn('[Google Sheets Sync] Apps Script API failed, trying CSV:', apiErr.message);
    }

    // 2. Fallback to direct Google Sheets CSV export
    if (fetchedStudents.length === 0) {
      try {
        const csvRaw = await fetchUrl(GOOGLE_SHEET_CSV_URL);
        const lines = csvRaw.split('\n');
        for (let i = 1; i < lines.length; i++) {
          const line = lines[i].trim();
          if (!line) continue;
          const tokens = line.split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/);
          if (tokens.length < 2) continue;
          const code = tokens[0].trim().replace(/^"|"$/g, '');
          const name = tokens[1].trim().replace(/^"|"$/g, '');
          if (!name || name.length < 2 || name.includes('غير مسمى')) continue;
          const area = tokens.length > 2 ? tokens[2].trim().replace(/^"|"$/g, '') : '';
          const phone = tokens.length > 3 ? tokens[3].trim().replace(/^"|"$/g, '') : '';
          const parentPhone = tokens.length > 4 ? tokens[4].trim().replace(/^"|"$/g, '') : '';
          const grade = tokens.length > 5 ? tokens[5].trim().replace(/^"|"$/g, '') : 'ث1';
          const specialization = tokens.length > 6 ? tokens[6].trim().replace(/^"|"$/g, '') : 'عام';
          const subjectsSummary = tokens.length > 7 ? tokens[7].trim().replace(/^"|"$/g, '') : '';
          const teachersSummary = tokens.length > 8 ? tokens[8].trim().replace(/^"|"$/g, '') : '';
          const regDate = tokens.length > 9 ? tokens[9].trim().replace(/^"|"$/g, '') : '';
          fetchedStudents.push({ code, name, area, phone, parentPhone, grade, specialization, subjectsSummary, teachersSummary, regDate });
        }
        console.log(`[Google Sheets Sync] Successfully fetched ${fetchedStudents.length} students from CSV`);
      } catch (csvErr) {
        console.warn('[Google Sheets Sync] CSV export also failed:', csvErr.message);
      }
    }

    if (fetchedStudents.length > 0) {
      if (students.length >= 1000 && fetchedStudents.length < students.length * 0.8) {
        console.warn(`[Google Sheets Sync] Aborted: fetched only ${fetchedStudents.length} students which is less than 80% of master database (${students.length} students). Refusing to shrink database.`);
        return;
      }
      let updatedCount = 0;
      let newCount = 0;

      fetchedStudents.forEach((st, rowIdx) => {
        const code = String(st.code || '').trim();
        if (!st.name) return;
        if (code && deletedCodes.includes(code)) return;
        // Ignore test students
        if (st.name.includes('طالب تجريبي') || st.name.includes('اختبار ربط الشيت') || code.startsWith('TEST-')) return;
        if (hasBad(st.name)) { console.warn('[Google Sheets Sync] Skipped corrupted name for code', code); return; }
        const normG = normalizeGrade(st.grade);
        const academic = parseAcademicSubjectsFromSummary(st.subjectsSummary, st.teachersSummary);
        const metrics = computeStudentMetrics(academic);

        let existingIdx = -1;
        if (code) {
          existingIdx = students.findIndex(s => String(s.code).trim() === code);
        }
        if (existingIdx === -1) {
          const normName = st.name.trim().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
          existingIdx = students.findIndex(s => s.name && s.name.trim().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي') === normName);
        }
        if (existingIdx >= 0) {
          const existing = students[existingIdx];

          if (!hasBad(st.name)) existing.name = st.name;
          existing.grade = normG;
          if (st.phone) existing.phone = st.phone;
          if (st.parentPhone) existing.parentPhone = st.parentPhone;
          if (st.area && !hasBad(st.area)) existing.area = st.area;
          if (st.specialization && !hasBad(st.specialization)) existing.specialization = st.specialization;
          if (st.regDate) existing.regDate = st.regDate;

          // ✅ FIX: دمج غير إتلافي لكل المواد ولكل الشهور (شهر 10 وشهر 11)
          if (academic && Object.keys(academic).length > 0) {
            if (!existing.academicSubjects) existing.academicSubjects = {};
            Object.keys(academic).forEach(subKey => {
              if (!existing.academicSubjects[subKey]) {
                existing.academicSubjects[subKey] = academic[subKey];
              } else {
                const exSub = existing.academicSubjects[subKey];
                const shSub = academic[subKey];
                if (shSub.teacher && (!exSub.teacher || exSub.teacher.includes('مدرس المادة') || exSub.teacher.includes('مدرس ماده'))) {
                  exSub.teacher = shSub.teacher;
                }
                if (!exSub.months) exSub.months = {};
                if (shSub.months && typeof shSub.months === 'object') {
                  Object.keys(shSub.months).forEach(mName => {
                    const normM = normalizeMonthKeyServer(mName);
                    if (!exSub.months[normM] || !Array.isArray(exSub.months[normM])) {
                      exSub.months[normM] = ['', '', '', '', '', '', '', ''];
                    }
                    while (exSub.months[normM].length < 8) exSub.months[normM].push('');
                    if (Array.isArray(shSub.months[mName])) {
                      shSub.months[mName].forEach((val, sIdx) => {
                        if (val && String(val).trim() && val !== '_' && (!exSub.months[normM][sIdx] || !String(exSub.months[normM][sIdx]).trim())) {
                          exSub.months[normM][sIdx] = String(val).trim();
                        }
                      });
                    }
                  });
                }
                if (shSub.sessions && Array.isArray(shSub.sessions)) {
                  if (!exSub.sessions || !Array.isArray(exSub.sessions)) {
                    exSub.sessions = ['', '', '', '', '', '', '', ''];
                  }
                  while (exSub.sessions.length < 8) exSub.sessions.push('');
                  shSub.sessions.forEach((val, sIdx) => {
                    if (val && val.trim() && (!exSub.sessions[sIdx] || !exSub.sessions[sIdx].trim())) {
                      exSub.sessions[sIdx] = val.trim();
                    }
                  });
                }
                const octSessions = exSub.months['شهر 10 (أكتوبر)'] || exSub.sessions || ['', '', '', '', '', '', '', ''];
                exSub.months['شهر 9 (سبتمبر)'] = [...octSessions];
                exSub.months['شهر 1'] = [...octSessions];
              }
            });
            existing._metrics = computeStudentMetrics(existing.academicSubjects);
            rebuildStudentSummary(existing);
          } else if (!existing.academicSubjects) {
            existing.academicSubjects = {};
            existing._metrics = computeStudentMetrics(existing.academicSubjects);
          }
          updatedCount++;
        } else {
          // Add new students from sheet if they have valid teacher/subjects AND (either recorded activity OR recently registered row)
          const hasValidTeacher = academic && Object.keys(academic).length > 0;
          const hasAnyActivity = hasValidTeacher && Object.values(academic).some(sub => {
            return (Array.isArray(sub.sessions) && sub.sessions.some(v => v && String(v).trim() && v !== '_' && v !== '-')) ||
                   (sub.months && Object.values(sub.months).some(m => Array.isArray(m) && m.some(v => v && String(v).trim() && v !== '_' && v !== '-')));
          });
          const isRecentRow = rowIdx >= 1050 || (st.regDate && (String(st.regDate).includes('/11/') || String(st.regDate).includes('/١١/') || String(st.regDate).includes('-11-')));
          if (!hasValidTeacher || (!hasAnyActivity && !isRecentRow)) return;

          const newSt = {
            code,
            name: st.name,
            area: st.area || '',
            phone: st.phone || '',
            parentPhone: st.parentPhone || '',
            grade: normG,
            specialization: st.specialization || 'عام',
            subjectsSummary: st.subjectsSummary || '',
            teachersSummary: st.teachersSummary || '',
            regDate: st.regDate || new Date().toLocaleDateString('ar-EG'),
            academicSubjects: academic,
            _metrics: metrics,
            _searchString: `${code} ${st.name} ${st.phone || ''} ${st.parentPhone || ''} ${st.area || ''} ${normG} ${st.specialization || ''}`.toLowerCase()
          };
          rebuildStudentSummary(newSt);
          students.push(newSt);
          newCount++;
        }
      });

      saveDatabase();
      console.log(`[Google Sheets Sync] Complete: ${students.length} total (${newCount} new, ${updatedCount} updated).`);

      broadcast({
        type: 'DATA_UPDATE',
        action: 'google_sheets_live_sync',
        timestamp: Date.now(),
        studentsCount: students.length,
        sound: false  // لا نشغل صوت عند مزامنة الـ Google Sheets التلقائية
      });
    }
  } catch (err) {
    console.error('[Google Sheets Sync] Error:', err.message);
  } finally {
    _isSyncingSheets = false;
  }
}

// Note: Automatic sheet overwrites disabled to ensure SQLite / JSON database acts as the single source of truth.
// Manual sync remains available via /api/force_sync_sheets


// REST Endpoints
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    app: 'Araij Manager Pro',
    version: '8.3.2',
    repairEpoch: serverRepairEpoch,
    dataVersion: serverDataVersion,
    centerName: centerSettingsCache.centerName,
    dbEngine: dbInstance.engine,
    pgDiagnostics: dbInstance.pgDiagnostics || null,
    clientsCount: wss.clients.size,
    studentsCount: students.length,
    time: new Date().toISOString()
  });
});

// Secure Server-Backed Login Endpoint
app.post('/api/auth/login', async (req, res) => {
  try {
    const rawPhone = normalizeDigitsServer(req.body.phone || '').trim();
    const cleanPhoneDigits = rawPhone.replace(/\D/g, '');
    const cleanPass = normalizeDigitsServer(req.body.password || '').trim();
    if (!cleanPass) {
      return res.status(400).json({ status: 'error', message: 'يرجى كتابة كلمة المرور الخاصة بحسابك!' });
    }

    let dbUsers = await dbInstance.getUsers();
    if (!Array.isArray(dbUsers) || dbUsers.length === 0) {
      dbUsers = DEFAULT_USERS;
    }

    let found = null;
    for (let i = 0; i < dbUsers.length; i++) {
      const acc = dbUsers[i];
      const accPhone = String(acc.phone || '').replace(/\D/g, '');
      const accPass = normalizeDigitsServer(acc.password || '').trim();
      if (accPass !== cleanPass) continue;

      if (cleanPhoneDigits.length === 0) {
        found = acc;
        break;
      }
      const minLen = Math.min(cleanPhoneDigits.length, 8);
      const pMatch = (accPhone === cleanPhoneDigits) ||
        (minLen >= 4 && accPhone.slice(-minLen) === cleanPhoneDigits.slice(-minLen)) ||
        (minLen >= 4 && cleanPhoneDigits.slice(-minLen) === accPhone.slice(-minLen));
      if (pMatch) {
        found = acc;
        break;
      }
    }

    if (!found) {
      const matchingByPass = dbUsers.filter(a => normalizeDigitsServer(a.password || '').trim() === cleanPass);
      if (matchingByPass.length === 1 && cleanPhoneDigits.length === 0) {
        found = matchingByPass[0];
      } else if (matchingByPass.length > 1 && cleanPhoneDigits.length === 0) {
        found = matchingByPass[0];
      }
    }

    if (!found) {
      return res.status(401).json({ status: 'error', message: 'رقم الموبايل أو كلمة المرور غير صحيحة. يرجى التأكد من البيانات.' });
    }

    const safeUser = { name: found.name, phone: found.phone, role: found.role };
    const token = signAuthToken(safeUser);
    return res.json({ status: 'success', user: safeUser, token });
  } catch (err) {
    console.error('[Auth] Login error:', err.message);
    return res.status(500).json({ status: 'error', message: 'حدث خطأ أثناء تسجيل الدخول' });
  }
});

// Users Management Endpoints (Admin)
app.get('/api/users', async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    let list = await dbInstance.getUsers();
    if (!Array.isArray(list) || list.length === 0) list = DEFAULT_USERS;
    const sanitized = list.map(u => ({
      name: u.name,
      phone: u.phone,
      role: u.role,
      passwordMask: '••••••'
    }));
    res.json({ status: 'success', users: sanitized });
  } catch (err) {
    res.status(500).json({ status: 'error', message: err.message });
  }
});

app.post('/api/users', async (req, res) => {
  try {
    const name = String(req.body.name || '').trim();
    const phone = normalizeDigitsServer(req.body.phone || '').replace(/\D/g, '');
    const password = normalizeDigitsServer(req.body.password || '').trim();
    const role = String(req.body.role || 'مشرف').trim();
    if (!name || !phone || !password) {
      return res.status(400).json({ status: 'error', message: 'الاسم ورقم الهاتف وكلمة المرور مطلوبة' });
    }
    await dbInstance.upsertUser({ name, phone, password, role });
    broadcast({ type: 'USERS_UPDATE', timestamp: Date.now() });
    res.json({ status: 'success', user: { name, phone, role } });
  } catch (err) {
    res.status(500).json({ status: 'error', message: err.message });
  }
});

app.delete('/api/users/:phone', async (req, res) => {
  try {
    const phone = normalizeDigitsServer(req.params.phone || '').replace(/\D/g, '');
    if (phone === '01040581954' || phone === '01002169889') {
      return res.status(403).json({ status: 'error', message: 'لا يمكن حذف حساب المدير العام الأساسي' });
    }
    await dbInstance.deleteUserByPhone(phone);
    broadcast({ type: 'USERS_UPDATE', timestamp: Date.now() });
    res.json({ status: 'success', deletedPhone: phone });
  } catch (err) {
    res.status(500).json({ status: 'error', message: err.message });
  }
});

// Dynamic Center Branding & Teachers Map Settings
app.get('/api/settings', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.json({
    status: 'success',
    settings: getPublicSettings()
  });
});

app.post('/api/settings', async (req, res) => {
  try {
    const incoming = req.body.settings || req.body || {};
    if (typeof incoming.centerName === 'string' && incoming.centerName.trim()) {
      centerSettingsCache.centerName = incoming.centerName.trim();
      await dbInstance.setSetting('centerName', centerSettingsCache.centerName);
    }
    if (typeof incoming.centerSubtitle === 'string' && incoming.centerSubtitle.trim()) {
      centerSettingsCache.centerSubtitle = incoming.centerSubtitle.trim();
      await dbInstance.setSetting('centerSubtitle', centerSettingsCache.centerSubtitle);
    }
    if (incoming.teachersMap && typeof incoming.teachersMap === 'object') {
      const cleanedMap = {};
      for (const [sub, arr] of Object.entries(incoming.teachersMap)) {
        const sKey = String(sub).trim();
        if (!sKey) continue;
        cleanedMap[sKey] = Array.isArray(arr)
          ? [...new Set(arr.map(x => String(x || '').trim()).filter(Boolean))]
          : [];
      }
      centerSettingsCache.teachersMap = cleanedMap;
      rebuildCustomTeachersSet();
      await dbInstance.setSetting('teachersMap', centerSettingsCache.teachersMap);
    }
    if (incoming.waGateway && typeof incoming.waGateway === 'object') {
      const prov = String(incoming.waGateway.provider || 'none').trim();
      const inst = String(incoming.waGateway.instanceId || '').trim();
      const tok = String(incoming.waGateway.token || '').trim();
      waGatewayConfig.provider = prov;
      if (inst || prov === 'none') waGatewayConfig.instanceId = inst;
      if (tok || prov === 'none') waGatewayConfig.token = tok;
      await dbInstance.setSetting('waGateway', waGatewayConfig);
    }
    if (incoming.pricingRules && typeof incoming.pricingRules === 'object') {
      const pr = incoming.pricingRules;
      if (pr.defaultSessionPrice !== undefined) pricingRules.defaultSessionPrice = Math.max(0, Number(pr.defaultSessionPrice) || 0);
      if (pr.defaultMonthPrice !== undefined) pricingRules.defaultMonthPrice = Math.max(0, Number(pr.defaultMonthPrice) || 0);
      if (pr.defaultCenterPct !== undefined) pricingRules.defaultCenterPct = Math.min(100, Math.max(0, Number(pr.defaultCenterPct) || 0));
      if (pr.autoAbsentEnabled !== undefined) pricingRules.autoAbsentEnabled = Boolean(pr.autoAbsentEnabled);
      if (pr.autoAbsentMinutes !== undefined) pricingRules.autoAbsentMinutes = Math.min(720, Math.max(5, Number(pr.autoAbsentMinutes) || 120));
      if (pr.gradePrices && typeof pr.gradePrices === 'object') {
        pricingRules.gradePrices = pricingRules.gradePrices || {};
        for (const [gKey, gVal] of Object.entries(pr.gradePrices)) {
          if (gVal && typeof gVal === 'object') {
            pricingRules.gradePrices[gKey] = {
              sessionPrice: Math.max(0, Number(gVal.sessionPrice) || pricingRules.defaultSessionPrice),
              monthPrice: Math.max(0, Number(gVal.monthPrice) || pricingRules.defaultMonthPrice)
            };
          }
        }
      }
      if (pr.teacherRules && typeof pr.teacherRules === 'object') {
        const cleanTRules = {};
        for (const [tKey, tVal] of Object.entries(pr.teacherRules)) {
          const cleanT = cleanTeacher(tKey) || String(tKey || '').trim();
          if (!cleanT || !tVal || typeof tVal !== 'object') continue;
          cleanTRules[cleanT] = {
            sessionPrice: Number(tVal.sessionPrice) > 0 ? Number(tVal.sessionPrice) : 0,
            monthPrice: Number(tVal.monthPrice) > 0 ? Number(tVal.monthPrice) : 0,
            centerPct: tVal.centerPct !== undefined && tVal.centerPct !== '' && !isNaN(Number(tVal.centerPct))
              ? Math.min(100, Math.max(0, Number(tVal.centerPct)))
              : undefined
          };
        }
        pricingRules.teacherRules = cleanTRules;
      }
      await dbInstance.setSetting('pricingRules', pricingRules);
    }
    const pubSettings = getPublicSettings();
    broadcast({
      type: 'SETTINGS_UPDATE',
      settings: pubSettings,
      timestamp: Date.now()
    });
    res.json({ status: 'success', settings: pubSettings });
  } catch (err) {
    res.status(500).json({ status: 'error', message: err.message });
  }
});

// Upload Generated Student/Parent PDF to Cloud Server for Instant Zero-Download WhatsApp Delivery
app.post('/api/reports/pdf', async (req, res) => {
  try {
    const code = String(req.body.code || '').trim();
    const filename = String(req.body.filename || `report_${code || 'student'}.pdf`).trim();
    const rawB64 = String(req.body.pdfBase64 || '').replace(/^data:application\/pdf[^,]*,/, '').trim();
    const isDemo = Boolean(req.body.isDemo);

    if (!rawB64 || rawB64.length < 100) {
      return res.status(400).json({ status: 'error', message: 'بيانات ملف PDF غير صالحة' });
    }

    const token = crypto.randomBytes(6).toString('hex');
    const id = `${code ? code.replace(/[^a-zA-Z0-9_-]/g, '') : 'st'}_${token}`;

    if (isDemo) {
      if (demoSharedReports.size > 100) {
        const oldestKey = demoSharedReports.keys().next().value;
        demoSharedReports.delete(oldestKey);
      }
      demoSharedReports.set(id, { id, studentCode: code, filename, pdfBase64: rawB64 });
    } else {
      await dbInstance.saveSharedReport(id, code, filename, rawB64);
    }

    const proto = req.headers['x-forwarded-proto'] || req.protocol || 'https';
    const host = req.get('host');
    const pathUrl = `/pdf-report/${id}.pdf`;
    const fullUrl = host ? `${proto}://${host}${pathUrl}` : pathUrl;
    res.json({ status: 'success', id, url: fullUrl, path: pathUrl });
  } catch (err) {
    console.error('[PDF Host] Upload error:', err.message);
    res.status(500).json({ status: 'error', message: err.message });
  }
});

// Direct WhatsApp Gateway Document Sender (when UltraMsg / Green-API is configured in Settings)
app.post('/api/whatsapp/send-pdf', async (req, res) => {
  try {
    const cfg = waGatewayConfig;
    if (!cfg || !cfg.provider || cfg.provider === 'none' || !cfg.instanceId || !cfg.token) {
      return res.status(400).json({ status: 'error', message: 'بوابة الواتساب التلقائية غير مفعلة' });
    }
    const phone = normalizeDigitsServer(req.body.phone || '').replace(/\D/g, '');
    const pdfUrl = String(req.body.pdfUrl || '').trim();
    const filename = String(req.body.filename || 'student_report.pdf').trim();
    const caption = String(req.body.caption || '').trim();
    if (!phone || !pdfUrl) {
      return res.status(400).json({ status: 'error', message: 'رقم الهاتف ورابط الملف مطلوبان' });
    }

    const intlPhone = phone.startsWith('20') ? phone : (phone.startsWith('0') ? '2' + phone : '20' + phone);
    if (cfg.provider === 'ultramsg') {
      const apiRes = await fetch(`https://api.ultramsg.com/${encodeURIComponent(cfg.instanceId)}/messages/document`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: cfg.token,
          to: intlPhone,
          filename,
          document: pdfUrl,
          caption
        })
      });
      const apiJson = await apiRes.json().catch(() => ({}));
      const errMsg = String(apiJson.error || apiJson.message || '');
      const noWa = /not.?exist|invalid.?number|no.?whatsapp|not.?registered|chat.?not.?found/i.test(errMsg);
      if (!apiRes.ok || apiJson.error || apiJson.sent === 'false') {
        return res.status(noWa ? 422 : 502).json({
          status: 'error',
          reason: noWa ? 'no_whatsapp' : 'gateway_error',
          message: noWa ? 'الرقم غير مسجل على واتساب' : (errMsg || 'فشل الإرسال عبر UltraMsg')
        });
      }
      return res.json({ status: 'success', provider: 'ultramsg', result: apiJson });
    }

    if (cfg.provider === 'greenapi') {
      const idInst = cfg.instanceId;
      const prefix = idInst.slice(0, 4);
      const apiRes = await fetch(`https://${prefix}.api.greenapi.com/waInstance${encodeURIComponent(idInst)}/sendFileByUrl/${encodeURIComponent(cfg.token)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chatId: `${intlPhone}@c.us`,
          urlFile: pdfUrl,
          fileName: filename,
          caption
        })
      });
      const apiJson = await apiRes.json().catch(() => ({}));
      const errMsg = String(apiJson.message || apiJson.description || '');
      const noWa = /not.?exist|no.?whatsapp|invalid|chatid/i.test(errMsg);
      if (!apiRes.ok || !apiJson.idMessage) {
        return res.status(noWa ? 422 : 502).json({
          status: 'error',
          reason: noWa ? 'no_whatsapp' : 'gateway_error',
          message: noWa ? 'الرقم غير مسجل على واتساب' : (errMsg || 'فشل الإرسال عبر Green-API')
        });
      }
      return res.json({ status: 'success', provider: 'greenapi', result: apiJson });
    }

    return res.status(400).json({ status: 'error', message: 'مزود بوابة غير مدعوم' });
  } catch (err) {
    console.error('[WhatsApp Gateway] Error:', err.message);
    res.status(500).json({ status: 'error', message: err.message });
  }
});

// Per-Session & Full-Month Tuition Payment + Accurate Financial Ledger Endpoint
app.post('/api/payment', async (req, res) => {
  try {
    const code = String(req.body.code || '').trim();
    const rawSub = String(req.body.subject || '').trim();
    const subject = canonicalSubject(rawSub) || rawSub;
    const rawMonth = String(req.body.month || 'شهر 11 (نوفمبر)').trim();
    const month = normalizeMonthKeyServer(rawMonth) || rawMonth;
    const mode = String(req.body.mode || 'month').trim(); // 'month' | 'session'
    const sessionNum = parseInt(req.body.sessionNum || '0', 10); // 1..8 when mode === 'session'
    const action = String(req.body.action || '').trim(); // 'pay' | 'unpay'
    const byUser = String(req.body.byUser || 'مشرف').trim();
    const clientId = String(req.body.clientId || '');

    const st = students.find(s => String(s.code).trim() === code);
    if (!st) {
      return res.status(404).json({ status: 'error', message: 'الطالب غير موجود' });
    }
    if (!st.academicSubjects) st.academicSubjects = {};
    const subObj = st.academicSubjects[subject] || st.academicSubjects[rawSub];
    const targetSubKey = st.academicSubjects[subject] ? subject : (st.academicSubjects[rawSub] ? rawSub : subject);
    if (!subObj) {
      return res.status(400).json({ status: 'error', message: 'الطالب غير مسجل في هذه المادة' });
    }
    if (!subObj.paidMonths || typeof subObj.paidMonths !== 'object') subObj.paidMonths = {};

    const clientTxId = String(req.body.txId || '').trim();
    const clientReceiptNo = String(req.body.receiptNo || '').trim();
    const clientCreatedAt = String(req.body.createdAt || '').trim();

    // Idempotency guard for offline queue replay (prevents duplicate charges if network retries)
    if (clientTxId && processedOfflineTxIds.has(clientTxId)) {
      return res.json({
        status: 'success',
        deduplicated: true,
        code,
        subject: targetSubKey,
        month,
        paymentStatus: subObj.paidMonths[month] || 'unpaid',
        parsed: parsePaidSessionsServer(subObj.paidMonths[month] || ''),
        student: st
      });
    }

    const prevRawStatus = subObj.paidMonths[month] || '';
    const prevParsed = parsePaidSessionsServer(prevRawStatus);
    const teacherName = cleanTeacher(subObj.teacher || '') || String(subObj.teacher || '').trim();
    const pricing = resolveSubjectPricingServer(st.grade, teacherName);

    let nextStatus = prevRawStatus || 'unpaid';
    let ledgerDeltaAmount = 0;
    let txType = 'income';
    let paymentModeLabel = '';
    let effectiveSessionNum = 0;

    if (mode === 'session' && sessionNum >= 1 && sessionNum <= 8) {
      effectiveSessionNum = sessionNum;
      const ordLabel = SESSION_ORDINALS_AR[sessionNum - 1] || String(sessionNum);
      const alreadyPaidThisSession = prevParsed.isMonthPaid || prevParsed.paidSessions.includes(sessionNum);
      const wantPay = action ? (action === 'pay') : !alreadyPaidThisSession;

      if (wantPay) {
        if (!alreadyPaidThisSession) {
          const updatedArr = [...prevParsed.paidSessions, sessionNum];
          nextStatus = serializePaidSessionsServer(updatedArr);
          ledgerDeltaAmount = pricing.sessionPrice;
          txType = 'income';
          paymentModeLabel = nextStatus === 'paid'
            ? `تحصيل الحصة ${ordLabel} (اكتمل سداد الـ 8 حصص للشهر)`
            : `تحصيل الحصة ${ordLabel} (دفع بالحصة)`;
        } else {
          nextStatus = prevRawStatus;
        }
      } else {
        // Unpay single session
        const baseArr = prevParsed.isMonthPaid ? [1, 2, 3, 4, 5, 6, 7, 8] : prevParsed.paidSessions;
        const updatedArr = baseArr.filter(n => n !== sessionNum);
        nextStatus = serializePaidSessionsServer(updatedArr);
        if (alreadyPaidThisSession && !prevParsed.isExempt) {
          ledgerDeltaAmount = -pricing.sessionPrice;
          txType = 'refund';
          paymentModeLabel = `إلغاء سداد الحصة ${ordLabel}`;
        }
      }
    } else {
      // Full month mode (all 8 sessions) or explicit status
      const requestedStatus = String(req.body.status || (prevParsed.isMonthPaid ? 'unpaid' : 'paid')).trim();
      if (!requestedStatus || requestedStatus === 'unpaid') {
        nextStatus = 'unpaid';
        if (prevParsed.isMonthPaid && !prevParsed.isExempt) {
          ledgerDeltaAmount = -pricing.monthPrice;
          txType = 'refund';
          paymentModeLabel = 'إلغاء سداد الشهر الكامل (8 حصص)';
        } else if (!prevParsed.isMonthPaid && prevParsed.paidSessions.length > 0) {
          ledgerDeltaAmount = -(prevParsed.paidSessions.length * pricing.sessionPrice);
          txType = 'refund';
          paymentModeLabel = `إلغاء سداد (${prevParsed.paidSessions.length}) حصص فردية`;
        }
      } else if (requestedStatus === 'exempt') {
        nextStatus = 'exempt';
        paymentModeLabel = 'إعفاء / منحة دراسية للشهر (8 حصص)';
      } else {
        nextStatus = 'paid';
        if (!prevParsed.isMonthPaid) {
          // Deduct already-paid single sessions in the same month so upgrading to full month never double-charges!
          const alreadyPaidValue = prevParsed.paidSessions.length * pricing.sessionPrice;
          ledgerDeltaAmount = Math.max(0, pricing.monthPrice - alreadyPaidValue);
          txType = 'income';
          paymentModeLabel = prevParsed.paidSessions.length > 0
            ? `استكمال اشتراك الشهر الكامل (8 حصص - خُصم ${prevParsed.paidSessions.length} حصة سابقة)`
            : 'تحصيل اشتراك الشهر الكامل (8 حصص كاملة)';
        }
      }
    }

    if (!nextStatus || nextStatus === 'unpaid') {
      delete subObj.paidMonths[month];
    } else {
      subObj.paidMonths[month] = nextStatus;
    }

    await dbInstance.setPaymentStatus(code, targetSubKey, month, nextStatus);
    bumpServerDataVersion();
    try { fs.writeFileSync(DB_FILE, JSON.stringify(students, null, 2), 'utf8'); } catch (e) {}

    const now = clientCreatedAt && !isNaN(Date.parse(clientCreatedAt)) ? new Date(clientCreatedAt) : new Date();
    const dateStr = now.toLocaleDateString('ar-EG');
    const isoDate = now.toISOString().slice(0, 10);
    const timeStr = now.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

    let receiptEntry = null;
    if (ledgerDeltaAmount !== 0) {
      const centerShare = Math.round((ledgerDeltaAmount * pricing.centerPct)) / 100;
      const teacherShare = Math.round((ledgerDeltaAmount - centerShare) * 100) / 100;
      const receiptNo = clientReceiptNo || ('ARJ-' + String(Date.now()).slice(-6) + '-' + Math.floor(10 + Math.random() * 89));
      const txId = clientTxId || ('tx_' + Date.now() + '_' + crypto.randomBytes(3).toString('hex'));
      if (clientTxId) processedOfflineTxIds.add(clientTxId);
      receiptEntry = {
        id: txId,
        receiptNo,
        txType,
        paymentMode: mode === 'session' ? 'session' : 'month',
        studentCode: code,
        studentName: st.name,
        grade: normalizeGrade(st.grade),
        subject: targetSubKey,
        teacher: teacherName,
        month,
        sessionNum: effectiveSessionNum,
        grossAmount: ledgerDeltaAmount,
        centerPct: pricing.centerPct,
        centerShare,
        teacherShare,
        collectedBy: byUser,
        notes: paymentModeLabel,
        dateStr: isoDate,
        createdAt: now.toISOString()
      };
      await dbInstance.addLedgerEntry(receiptEntry);
    }

    const logItem = {
      id: 'log_' + Date.now(),
      userName: byUser,
      actionType: txType === 'refund' ? 'استرداد / إلغاء تحصيل' : 'تحصيل مصروفات دراسية',
      details: `${paymentModeLabel || 'تحديث حالة السداد'} — مادة ${targetSubKey} (${teacherName} - ${month}) للطالب "${st.name}" (#${code})${ledgerDeltaAmount ? ` بمبلغ ${ledgerDeltaAmount} ج.م` : ''}`,
      studentCode: code,
      studentName: st.name,
      dateStr,
      timeStr,
      fullTime: `${dateStr} - ${timeStr}`
    };
    auditLogs.unshift(logItem);
    saveAuditLogs();
    if (dbInstance.hasPostgres) {
      dbInstance.pgAddAuditLog(logItem).catch(() => {});
    }

    broadcast({
      type: 'DATA_UPDATE',
      action: 'update_student',
      payload: { student: st, receipt: receiptEntry },
      data: { student: st, receipt: receiptEntry },
      byUser,
      clientId,
      timestamp: Date.now(),
      studentsCount: students.length,
      sound: false
    });

    res.json({
      status: 'success',
      code,
      subject: targetSubKey,
      month,
      paymentStatus: nextStatus,
      parsed: parsePaidSessionsServer(nextStatus),
      pricing,
      receipt: receiptEntry,
      student: st
    });
  } catch (err) {
    res.status(500).json({ status: 'error', message: err.message });
  }
});

// Accounting & Teacher Commission ERP Endpoints
app.get('/api/accounting/summary', async (req, res) => {
  try {
    const rawFilterMonth = String(req.query.month || '').trim();
    const filterMonth = (rawFilterMonth && rawFilterMonth !== 'ALL')
      ? (normalizeMonthKeyServer(rawFilterMonth) || rawFilterMonth)
      : rawFilterMonth;
    const allEntries = await dbInstance.getLedgerEntries(5000);
    const todayIso = new Date().toISOString().slice(0, 10);

    const entries = filterMonth && filterMonth !== 'ALL'
      ? allEntries.filter(e => !e.month || e.month === filterMonth || e.txType === 'expense')
      : allEntries;

    let grossCollected = 0;
    let totalCenterShare = 0;
    let totalTeacherShare = 0;
    let totalExpenses = 0;
    let todayCollected = 0;

    const teacherSummaryMap = {};
    const supervisorSummaryMap = {};

    entries.forEach(e => {
      const amt = Number(e.grossAmount || 0);
      const cShare = Number(e.centerShare || 0);
      const tShare = Number(e.teacherShare || 0);
      const isToday = String(e.dateStr || '').slice(0, 10) === todayIso || String(e.createdAt || '').slice(0, 10) === todayIso;

      if (e.txType === 'expense') {
        if (!filterMonth || filterMonth === 'ALL' || !e.month || e.month === filterMonth) {
          totalExpenses += Math.abs(amt);
        }
        return;
      }

      grossCollected += amt;
      totalCenterShare += cShare;
      totalTeacherShare += tShare;
      if (isToday) todayCollected += amt;

      const tKey = e.teacher || 'غير محدد';
      if (!teacherSummaryMap[tKey]) {
        const rule = resolveSubjectPricingServer('ث1', tKey);
        teacherSummaryMap[tKey] = {
          teacher: tKey,
          subjects: new Set(),
          monthPaymentsCount: 0,
          sessionPaymentsCount: 0,
          grossAmount: 0,
          centerPct: rule.centerPct,
          centerShare: 0,
          teacherShare: 0
        };
      }
      const ts = teacherSummaryMap[tKey];
      if (e.subject) ts.subjects.add(e.subject);
      if (e.paymentMode === 'month' && amt > 0) ts.monthPaymentsCount++;
      if (e.paymentMode === 'session' && amt > 0) ts.sessionPaymentsCount++;
      ts.grossAmount = Math.round((ts.grossAmount + amt) * 100) / 100;
      ts.centerShare = Math.round((ts.centerShare + cShare) * 100) / 100;
      ts.teacherShare = Math.round((ts.teacherShare + tShare) * 100) / 100;

      const supKey = e.collectedBy || 'مشرف';
      if (!supervisorSummaryMap[supKey]) {
        supervisorSummaryMap[supKey] = {
          supervisor: supKey,
          todayAmount: 0,
          totalAmount: 0,
          txCount: 0
        };
      }
      supervisorSummaryMap[supKey].totalAmount = Math.round((supervisorSummaryMap[supKey].totalAmount + amt) * 100) / 100;
      if (isToday) supervisorSummaryMap[supKey].todayAmount = Math.round((supervisorSummaryMap[supKey].todayAmount + amt) * 100) / 100;
      if (amt > 0) supervisorSummaryMap[supKey].txCount++;
    });

    // Also evaluate live enrollment-based accrued status from students array when ledger has historical paidMonths
    const liveTeachersEnrollmentStats = {};
    const checkMonth = filterMonth && filterMonth !== 'ALL' ? filterMonth : 'شهر 11 (نوفمبر)';
    students.forEach(st => {
      if (!st || !st.academicSubjects) return;
      for (const [subName, subObj] of Object.entries(st.academicSubjects)) {
        if (!subObj || !subObj.teacher) continue;
        const tName = cleanTeacher(subObj.teacher) || subObj.teacher;
        if (!liveTeachersEnrollmentStats[tName]) {
          const rule = resolveSubjectPricingServer(st.grade, tName);
          liveTeachersEnrollmentStats[tName] = {
            teacher: tName,
            subjects: new Set(),
            enrolledCount: 0,
            monthPaidStudents: 0,
            sessionPaidStudents: 0,
            unpaidStudents: 0,
            estimatedGross: 0,
            centerPct: rule.centerPct,
            estimatedCenterShare: 0,
            estimatedTeacherShare: 0
          };
        }
        const item = liveTeachersEnrollmentStats[tName];
        item.subjects.add(subName);
        item.enrolledCount++;
        const pr = resolveSubjectPricingServer(st.grade, tName);
        const pState = parsePaidSessionsServer(subObj.paidMonths && subObj.paidMonths[checkMonth]);
        if (pState.isExempt) {
          // Scholarship / exempt: 0 revenue
        } else if (pState.isMonthPaid) {
          item.monthPaidStudents++;
          item.estimatedGross += pr.monthPrice;
          const cs = Math.round(pr.monthPrice * pr.centerPct) / 100;
          item.estimatedCenterShare += cs;
          item.estimatedTeacherShare += (pr.monthPrice - cs);
        } else if (pState.paidSessions.length > 0) {
          item.sessionPaidStudents++;
          const rev = pState.paidSessions.length * pr.sessionPrice;
          item.estimatedGross += rev;
          const cs = Math.round(rev * pr.centerPct) / 100;
          item.estimatedCenterShare += cs;
          item.estimatedTeacherShare += (rev - cs);
        } else {
          item.unpaidStudents++;
        }
      }
    });

    const teachersLedger = Object.values(teacherSummaryMap).map(t => ({
      ...t,
      subjects: Array.from(t.subjects)
    })).sort((a, b) => b.grossAmount - a.grossAmount);

    const teachersEnrollmentSheet = Object.values(liveTeachersEnrollmentStats).map(t => ({
      ...t,
      subjects: Array.from(t.subjects),
      estimatedGross: Math.round(t.estimatedGross * 100) / 100,
      estimatedCenterShare: Math.round(t.estimatedCenterShare * 100) / 100,
      estimatedTeacherShare: Math.round(t.estimatedTeacherShare * 100) / 100
    })).sort((a, b) => b.enrolledCount - a.enrolledCount);

    res.json({
      status: 'success',
      pricingRules,
      totals: {
        grossCollected: Math.round(grossCollected * 100) / 100,
        todayCollected: Math.round(todayCollected * 100) / 100,
        totalCenterShare: Math.round(totalCenterShare * 100) / 100,
        totalTeacherShare: Math.round(totalTeacherShare * 100) / 100,
        totalExpenses: Math.round(totalExpenses * 100) / 100,
        netCenterProfit: Math.round((totalCenterShare - totalExpenses) * 100) / 100
      },
      teachersLedger,
      teachersEnrollmentSheet,
      supervisorsHandover: Object.values(supervisorSummaryMap).sort((a, b) => b.todayAmount - a.todayAmount),
      recentEntries: entries.slice(0, 250)
    });
  } catch (err) {
    res.status(500).json({ status: 'error', message: err.message });
  }
});

app.post('/api/accounting/expense', async (req, res) => {
  try {
    const clientTxId = String(req.body.txId || '').trim();
    if (clientTxId && processedOfflineTxIds.has(clientTxId)) {
      return res.json({ status: 'success', deduplicated: true });
    }
    const amount = Math.abs(Number(req.body.amount || 0));
    const notes = String(req.body.notes || 'مصروفات تشغيل السنتر').trim();
    const rawMonth = String(req.body.month || 'شهر 11 (نوفمبر)').trim();
    const month = normalizeMonthKeyServer(rawMonth) || rawMonth;
    const byUser = String(req.body.byUser || 'الإدارة').trim();
    if (!amount || amount <= 0) {
      return res.status(400).json({ status: 'error', message: 'يرجى إدخال قيمة المصروف بشكل صحيح' });
    }
    const now = req.body.createdAt && !isNaN(Date.parse(req.body.createdAt)) ? new Date(req.body.createdAt) : new Date();
    if (clientTxId) processedOfflineTxIds.add(clientTxId);
    const entry = {
      id: clientTxId || ('exp_' + Date.now() + '_' + crypto.randomBytes(2).toString('hex')),
      receiptNo: String(req.body.receiptNo || ('EXP-' + String(Date.now()).slice(-6))),
      txType: 'expense',
      paymentMode: 'expense',
      studentCode: '',
      studentName: '',
      grade: '',
      subject: '',
      teacher: '',
      month,
      sessionNum: 0,
      grossAmount: amount,
      centerPct: 100,
      centerShare: amount,
      teacherShare: 0,
      collectedBy: byUser,
      notes,
      dateStr: now.toISOString().slice(0, 10),
      createdAt: now.toISOString()
    };
    await dbInstance.addLedgerEntry(entry);
    res.json({ status: 'success', entry });
  } catch (err) {
    res.status(500).json({ status: 'error', message: err.message });
  }
});

app.delete('/api/accounting/ledger/:id', async (req, res) => {
  try {
    await dbInstance.deleteLedgerEntry(req.params.id);
    res.json({ status: 'success' });
  } catch (err) {
    res.status(500).json({ status: 'error', message: err.message });
  }
});

// Active 2-Hour Class Session Timers & Auto-Absent Endpoints
app.get('/api/sessions/timers', (req, res) => {
  res.json({
    status: 'success',
    autoAbsentEnabled: pricingRules.autoAbsentEnabled !== false,
    autoAbsentMinutes: Number(pricingRules.autoAbsentMinutes) || 120,
    timers: getActiveTimersListServer()
  });
});

app.post('/api/sessions/finalize-absent', async (req, res) => {
  try {
    const key = String(req.body.key || '').trim();
    const byUser = String(req.body.byUser || 'مشرف').trim();
    if (!key || !activeSessionTimers[key]) {
      return res.status(404).json({ status: 'error', message: 'عداد الحصة غير موجود أو تم إغلاقه بالفعل' });
    }
    const out = await runAutoAbsentSweep(key, `${byUser} (إغلاق الحصة ورصد الغياب)`);
    res.json({ status: 'success', ...out });
  } catch (err) {
    res.status(500).json({ status: 'error', message: err.message });
  }
});

// Public Parent Inquiry Lookup (Verified by Student Code + Student/Parent Phone last 4+ digits)
app.post('/api/parent/lookup', (req, res) => {
  try {
    const rawCode = normalizeDigitsServer(req.body.code || '').trim().replace(/^#/, '');
    const rawPhone = normalizeDigitsServer(req.body.phone || '').replace(/\D/g, '');

    if (!rawCode) {
      return res.status(400).json({ status: 'error', message: 'يرجى إدخال كود الطالب.' });
    }
    if (!rawPhone || rawPhone.length < 4) {
      return res.status(400).json({ status: 'error', message: 'يرجى إدخال آخر 4 أرقام على الأقل من رقم هاتف ولي الأمر أو الطالب للتحقق.' });
    }

    // Built-in Demo Student Preview for prospective center owners / parents testing the portal
    if (rawCode.toUpperCase() === 'DEMO' || (rawCode === '9999' && rawPhone.endsWith('0000'))) {
      return res.json({
        status: 'success',
        isDemo: true,
        centerName: centerSettingsCache.centerName,
        student: {
          code: '9999',
          name: 'أحمد محمود عبد الرحمن (نموذج تجريبي)',
          grade: 'ث3',
          specialization: 'عام',
          academicSubjects: {
            'كيمياء': {
              teacher: 'ا/ محمد صلاح',
              months: {
                'شهر 10 (أكتوبر)': ['✓', '✓', '14/15', '✓', '✓', '15/15', '✓', '✓'],
                'شهر 11 (نوفمبر)': ['✓', '✓', '15/15', '✓', '✓', '14/15', '', '']
              },
              paidMonths: { 'شهر 10 (أكتوبر)': 'paid', 'شهر 11 (نوفمبر)': 'paid' }
            },
            'فزياء': {
              teacher: 'ا/ محمد الجوهري',
              months: {
                'شهر 10 (أكتوبر)': ['✓', 'غ', '18/20', '✓', '✓', '19/20', '✓', '✓'],
                'شهر 11 (نوفمبر)': ['✓', '✓', '19/20', '✓', 'غ', '20/20', '', '']
              },
              paidMonths: { 'شهر 10 (أكتوبر)': 'paid', 'شهر 11 (نوفمبر)': 'paid' }
            },
            'انجليزي': {
              teacher: 'ا/ حماده يوسف',
              months: {
                'شهر 10 (أكتوبر)': ['✓', '✓', '15/15', '✓', '✓', '14/15', '✓', '✓'],
                'شهر 11 (نوفمبر)': ['✓', '✓', '14/15', '✓', '✓', '', '', '']
              },
              paidMonths: { 'شهر 10 (أكتوبر)': 'paid' }
            }
          }
        }
      });
    }

    const active = students.filter(s => !deletedCodes.includes(String(s.code || '').trim()));
    const st = active.find(s => String(s.code || '').trim() === rawCode);
    if (!st) {
      return res.status(404).json({ status: 'error', message: 'لم يتم العثور على طالب مسجل بهذا الكود.' });
    }

    const sPhone = normalizeDigitsServer(st.phone || '').replace(/\D/g, '');
    const pPhone = normalizeDigitsServer(st.parentPhone || '').replace(/\D/g, '');
    const checkLen = Math.min(rawPhone.length, 8);
    const tail = rawPhone.slice(-checkLen);

    const matched =
      (sPhone.length >= 4 && sPhone.slice(-Math.min(checkLen, sPhone.length)) === tail.slice(-Math.min(checkLen, sPhone.length))) ||
      (pPhone.length >= 4 && pPhone.slice(-Math.min(checkLen, pPhone.length)) === tail.slice(-Math.min(checkLen, pPhone.length)));

    if (!matched) {
      return res.status(403).json({
        status: 'error',
        message: 'بيانات التحقق غير مطابقة: رقم الهاتف المدخل لا يطابق هاتف الطالب أو ولي الأمر المسجل بالسنتر.'
      });
    }

    const safeSubjects = {};
    Object.entries(st.academicSubjects || {}).forEach(([subName, subObj]) => {
      if (!subObj || !subObj.teacher) return;
      safeSubjects[subName] = {
        teacher: subObj.teacher,
        sessions: Array.isArray(subObj.sessions) ? subObj.sessions : [],
        months: subObj.months || {},
        paidMonths: subObj.paidMonths || {}
      };
    });

    return res.json({
      status: 'success',
      centerName: centerSettingsCache.centerName,
      student: {
        code: st.code,
        name: st.name,
        grade: st.grade,
        specialization: st.specialization || 'عام',
        academicSubjects: safeSubjects
      }
    });
  } catch (err) {
    return res.status(500).json({ status: 'error', message: 'حدث خطأ أثناء الاستعلام.' });
  }
});

app.get('/api/students', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Data-Version', String(serverDataVersion));
  const sinceV = Number(req.query.sinceVersion || 0);
  const active = students.filter(s => !deletedCodes.includes(String(s.code || '').trim()));
  if (sinceV > 0 && sinceV === serverDataVersion) {
    return res.json({ status: 'not_modified', version: serverDataVersion, dataVersion: serverDataVersion, repairEpoch: serverRepairEpoch, count: active.length });
  }
  res.json({
    status: 'success',
    version: serverDataVersion,
    dataVersion: serverDataVersion,
    repairEpoch: serverRepairEpoch,
    count: active.length,
    students: active
  });
});

app.get('/api/force_sync_sheets', async (req, res) => {
  try {
    await syncFromGoogleSheets();
    res.json({
      status: 'success',
      message: 'تمت مزامنة شيت جوجل بنجاح',
      studentsCount: students.length
    });
  } catch (e) {
    res.status(500).json({ status: 'error', message: e.message });
  }
});

app.get('/api/admin/export-backup', async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const active = students.filter(s => !deletedCodes.includes(String(s.code || '').trim()));
  const ledger = await dbInstance.getLedgerEntries(5000).catch(() => []);
  res.json({
    status: 'success',
    exportedAt: new Date().toISOString(),
    dataVersion: serverDataVersion,
    count: active.length,
    settings: getPublicSettings(),
    ledger,
    students: active
  });
});

app.post('/api/admin/import-backup', (req, res) => {
  const incomingList = Array.isArray(req.body.students) ? req.body.students : [];
  if (incomingList.length === 0) {
    return res.status(400).json({ status: 'error', message: 'No students array provided' });
  }
  const result = handleSyncAction('batch_update_students', { students: incomingList }, 'استيراد نسخة احتياطية كاملة');
  res.json({ status: 'success', imported: incomingList.length, dataVersion: serverDataVersion, ...result });
});

app.get('/api/admin/raw-attendance-dump', async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const dump = await dbInstance.getRawAttendanceDump();
    let sheetsRows = null;
    if (req.query.includeSheets === '1' && GOOGLE_APPS_SCRIPT_URL) {
      try {
        const sRes = await fetch(`${GOOGLE_APPS_SCRIPT_URL}?action=get_all&_t=${Date.now()}`);
        const sJson = await sRes.json();
        sheetsRows = Array.isArray(sJson) ? sJson : (sJson.students || sJson.data || []);
      } catch (se) {
        dump.sheetsError = se.message;
      }
    }
    res.json({ status: 'success', ...dump, sheetsRows });
  } catch (err) {
    res.status(500).json({ status: 'error', message: err.message });
  }
});

app.post('/api/admin/replace-clean-db', async (req, res) => {
  try {
    const incomingList = Array.isArray(req.body.students) ? req.body.students : [];
    if (incomingList.length < 100) {
      return res.status(400).json({ status: 'error', message: 'Safety check: clean replace requires at least 100 students' });
    }
    const nextEpoch = String(req.body.repairEpoch || ('v8.3.0_repaired_' + Date.now())).trim();
    const cleanedList = incomingList.map(st => {
      const c = JSON.parse(JSON.stringify(st));
      if (c.phone) c.phone = cleanPhone(c.phone);
      if (c.parentPhone) c.parentPhone = cleanPhone(c.parentPhone);
      if (c.academicSubjects) {
        c._metrics = computeStudentMetrics(c.academicSubjects);
        rebuildStudentSummary(c);
      }
      return c;
    });

    students = cleanedList;
    activeSessionTimers = {};
    pricingRules.autoAbsentEnabled = false;
    serverRepairEpoch = nextEpoch;

    if (req.body.purgeAutoAbsentLogs !== false) {
      auditLogs = (auditLogs || []).filter(l => {
        const id = String(l?.id || '');
        const act = String(l?.actionType || l?.action || '');
        const usr = String(l?.userName || l?.user || '');
        return !id.startsWith('log_autoabs_') && !act.includes('غياب تلقائي') && !usr.includes('التلقائي');
      });
      const now = new Date();
      const dateStr = now.toLocaleDateString('ar-EG');
      const timeStr = now.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      auditLogs.unshift({
        id: 'log_repair_' + Date.now(),
        userName: 'إدارة النظام',
        actionType: 'تصحيح وتطهير قاعدة بيانات الحضور',
        details: `تم تطهير سجلات الغياب التلقائي الخاطئة واستعادة بيانات الحضور الصحيحة لـ (${students.length}) طالب`,
        studentCode: '',
        studentName: '',
        dateStr,
        timeStr,
        fullTime: `${dateStr} - ${timeStr}`
      });
      saveAuditLogs();
    }

    await dbInstance.replaceAllStudentsClean(students);
    await dbInstance.setSetting('activeSessionTimers', {}).catch(() => {});
    await dbInstance.setSetting('pricingRules', pricingRules).catch(() => {});
    await dbInstance.setSetting('repairEpoch', serverRepairEpoch).catch(() => {});
    saveDatabase(null, false);

    broadcast({
      type: 'FORCE_CLEAN_RELOAD',
      repairEpoch: serverRepairEpoch,
      dataVersion: serverDataVersion,
      studentsCount: students.length,
      timestamp: Date.now()
    });
    broadcast({
      type: 'SESSION_TIMERS_UPDATE',
      timers: [],
      autoAbsentMinutes: Number(pricingRules.autoAbsentMinutes) || 120,
      timestamp: Date.now()
    });

    res.json({
      status: 'success',
      replacedCount: students.length,
      repairEpoch: serverRepairEpoch,
      dataVersion: serverDataVersion,
      dbEngine: dbInstance.engine
    });
  } catch (err) {
    console.error('[Admin Replace Clean DB] Error:', err);
    res.status(500).json({ status: 'error', message: err.message });
  }
});

app.get('/api/audit', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.json({
    status: 'success',
    count: auditLogs.length,
    logs: auditLogs.slice(0, 500)
  });
});

app.post('/api/sync', (req, res) => {
  const action = req.body.action;
  const payload = req.body.payload || req.body.data || req.body;
  const byUser = req.body.byUser || req.body.sender || 'مشرف';
  const clientId = req.body.clientId || '';
  if (!action) {
    return res.status(400).json({ status: 'error', message: 'Action required' });
  }
  const result = handleSyncAction(action, payload, byUser, null, clientId);
  res.json(result);
});

// Backward compatibility for old local server sync
app.post('/api/sync_local', (req, res) => {
  const { action, student, code, byUser, clientId } = req.body;
  const payload = { student: student || req.body, code: code || (student && student.code) };
  const result = handleSyncAction(action || 'update_student', payload, byUser || 'مشرف', null, clientId || '');
  res.json(result);
});

app.get('/api/get_students', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Data-Version', String(serverDataVersion));
  const sinceV = Number(req.query.sinceVersion || 0);
  const active = students.filter(s => !deletedCodes.includes(String(s.code || '').trim()));
  if (sinceV > 0 && sinceV === serverDataVersion) {
    return res.json({ status: 'not_modified', version: serverDataVersion, dataVersion: serverDataVersion, repairEpoch: serverRepairEpoch, count: active.length });
  }
  return res.json({
    status: 'success',
    version: serverDataVersion,
    dataVersion: serverDataVersion,
    repairEpoch: serverRepairEpoch,
    count: active.length,
    students: active
  });
});

// Public B2B SaaS Landing Page for Educational Center Owners (Root / and /landing)
app.get(['/', '/landing', '/for-centers'], (req, res) => {
  res.setHeader('Cache-Control', 'no-cache');
  res.sendFile(path.join(__dirname, 'center-landing.html'));
});

// Core Center Management App & Staff Portal (/app and /login)
app.get(['/app', '/login'], (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// Public Parent Inquiry Portal (/parent)
app.get('/parent', (req, res) => {
  res.sendFile(path.join(__dirname, 'parent-portal.html'));
});

// Hosted PDF Student/Parent Reports (opens directly in browser/WhatsApp without downloading to staff device)
app.get('/pdf-report/:id', async (req, res) => {
  try {
    const cleanId = String(req.params.id || '').replace(/\.pdf$/i, '').trim();
    const record = demoSharedReports.get(cleanId) || await dbInstance.getSharedReportById(cleanId);
    if (!record || !record.pdfBase64) {
      return res.status(404).send('<h3>عذراً، رابط ملف التقرير غير موجود أو انتهت صلاحيته.</h3>');
    }
    const buf = Buffer.from(record.pdfBase64, 'base64');
    const encodedName = encodeURIComponent(record.filename || `report_${cleanId}.pdf`);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="student_report_${cleanId}.pdf"; filename*=UTF-8''${encodedName}`);
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.setHeader('Content-Length', buf.length);
    res.send(buf);
  } catch (err) {
    res.status(500).send('خطأ أثناء فتح ملف PDF');
  }
});

// Redirect legacy /for-teachers path to Araij Center Landing Page (no Elm platform mixup)
app.get('/for-teachers', (req, res) => {
  res.redirect(302, '/');
});

// Serve static frontend assets (index: false so / serves center-landing.html above)
app.use(express.static(__dirname, { index: false }));

// Single Page Application Fallback
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// Start Server (initialize PostgreSQL if DATABASE_URL is configured)
async function startServer() {
  await dbInstance.init();
  await dbInstance.seedDefaultUsers(DEFAULT_USERS);
  try {
    const savedSettings = await dbInstance.getSettings();
    if (savedSettings && typeof savedSettings === 'object') {
      if (savedSettings.centerName) centerSettingsCache.centerName = String(savedSettings.centerName);
      if (savedSettings.centerSubtitle) centerSettingsCache.centerSubtitle = String(savedSettings.centerSubtitle);
      if (savedSettings.teachersMap && typeof savedSettings.teachersMap === 'object') {
        centerSettingsCache.teachersMap = savedSettings.teachersMap;
        rebuildCustomTeachersSet();
      }
      if (savedSettings.waGateway && typeof savedSettings.waGateway === 'object') {
        waGatewayConfig = {
          provider: String(savedSettings.waGateway.provider || 'none'),
          instanceId: String(savedSettings.waGateway.instanceId || ''),
          token: String(savedSettings.waGateway.token || '')
        };
      }
      if (savedSettings.pricingRules && typeof savedSettings.pricingRules === 'object') {
        pricingRules = Object.assign({}, DEFAULT_PRICING_RULES, savedSettings.pricingRules, {
          autoAbsentEnabled: savedSettings.pricingRules._v83ExplicitAutoAbsent ? Boolean(savedSettings.pricingRules.autoAbsentEnabled) : false,
          gradePrices: Object.assign({}, DEFAULT_PRICING_RULES.gradePrices, savedSettings.pricingRules.gradePrices || {}),
          teacherRules: savedSettings.pricingRules.teacherRules || {}
        });
      }
      if (savedSettings.repairEpoch) {
        serverRepairEpoch = String(savedSettings.repairEpoch);
      }
      // Clear any stale pre-v8.3 timers so historical syncs never fire auto-absent sweeps
      activeSessionTimers = {};
      await dbInstance.setSetting('activeSessionTimers', {}).catch(() => {});
    }
  } catch (e) {
    console.warn('[Settings] Load error:', e.message);
  }
  if (dbInstance.hasPostgres) {
    try {
      const pgStudents = await dbInstance.pgGetAllStudents('شهر 12 (ديسمبر)');
      if (pgStudents && pgStudents.length > 0) {
        const pgDeleted = await dbInstance.pgGetDeletedCodes();
        if (pgDeleted.length > 0) {
          deletedCodes = [...new Set([...deletedCodes, ...pgDeleted])];
          saveDeletedCodes();
        }
        students = pgStudents.filter(s => s && s.name && !deletedCodes.includes(String(s.code || '').trim()));
        const pgLogs = await dbInstance.pgGetAuditLogs(500);
        if (pgLogs && pgLogs.length > 0) {
          auditLogs = pgLogs;
        }
        saveDatabase();
        console.log(`[DB/PG] Loaded ${students.length} students from PostgreSQL!`);
      } else if (students && students.length > 0) {
        let pgHasAtt = false;
        try {
          const cRes = await dbInstance.pool.query('SELECT COUNT(*)::int AS cnt FROM attendance');
          pgHasAtt = Number(cRes.rows?.[0]?.cnt || 0) > 0;
        } catch (e) {}
        if (!pgHasAtt) {
          await dbInstance.pgSeedInitial(students, auditLogs, deletedCodes);
        }
      }
    } catch (err) {
      console.error('[DB/PG] Startup load/seed error:', err.message);
    }
  }

  // Run background 2-hour Auto-Absent sweep every 30 seconds
  setInterval(() => {
    runAutoAbsentSweep().catch(err => console.warn('[AutoAbsent] Sweep error:', err.message));
  }, 30000);

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`====================================================`);
    console.log(`🚀 Araij Manager Live Server running on port ${PORT}`);
    console.log(`🌐 Web App: http://localhost:${PORT}`);
    console.log(`⚡ WebSocket Server: Ready at ws://localhost:${PORT}/ws`);
    console.log(`🗄️ Database Engine: ${dbInstance.engine}`);
    console.log(`💥 Loaded ${students.length} students into memory`);
    console.log(`====================================================`);
  });
}

startServer();
