const http = require('http');
const path = require('path');
const fs = require('fs');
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

// In-Memory State
let students = [];
let auditLogs = [];
let deletedCodes = [];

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
    const fromDb = dbInstance.getAllStudents('شهر 11 (نوفمبر)');
    if (fromDb && fromDb.length >= 500) {
      students = fromDb.filter(s => s && s.name && !deletedCodes.includes(String(s.code || '').trim()));
      console.log(`[DB] Loaded ${students.length} valid students from SQLite database`);
    } else if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, 'utf8');
      const loaded = JSON.parse(raw);
      const arr = Array.isArray(loaded) ? loaded : Object.values(loaded);
      students = arr.filter(s => s && s.name && s.name.trim() && s.name.trim().length >= 2 && !s.name.includes('غير مسمى') && !deletedCodes.includes(String(s.code || '').trim()));
      console.log(`[DB] Loaded ${students.length} valid students from students_db.json`);
      students.forEach(st => dbInstance.syncFullStudent(st));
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
          students.forEach(st => dbInstance.syncFullStudent(st));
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
  if (s.includes('يناير') || s === 'شهر 1' || s === '1') return 'شهر 1';
  return s;
}

// Deep non-destructive merge of student records to preserve multi-month attendance while honoring subject removals
function mergeStudentDeep(existingSt, incomingSt) {
  if (!existingSt) return incomingSt;
  if (!incomingSt) return existingSt;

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
        
        // Merge sessions non-destructively
        const sessions = Array.isArray(exSub.sessions) ? [...exSub.sessions] : ['', '', '', '', '', '', '', ''];
        while (sessions.length < 8) sessions.push('');
        if (Array.isArray(inSub.sessions)) {
          for (let i = 0; i < 8; i++) {
            const val = inSub.sessions[i];
            if (val !== undefined && val !== null && String(val).trim() !== '' && String(val).trim() !== '_') {
              sessions[i] = String(val).trim();
            }
          }
        }

        // Merge months non-destructively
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
                const val = inSub.months[mName][i];
                if (val !== undefined && val !== null && String(val).trim() !== '' && String(val).trim() !== '_') {
                  months[normM][i] = String(val).trim();
                }
              }
            }
          });
        }

        mergedSubs[canon] = {
          teacher: finalTeacher,
          sessions,
          months
        };
      }
    });

    merged.academicSubjects = mergedSubs;
  } else {
    merged.academicSubjects = exSubs;
  }

  rebuildStudentSummary(merged);
  return merged;
}

// Track recent Google Sheets forwards to prevent duplicate row appends
const _recentSheetForwards = new Map();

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
    batchList.forEach(st => {
      const code = String(st.code || '').trim();
      const idx = students.findIndex(s => String(s.code).trim() === code);
      if (idx >= 0) {
        students[idx] = mergeStudentDeep(students[idx], st);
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
        while ((sessMatch = sessRegex.exec(tPart)) !== null) {
          const tag = sessMatch[1].trim();
          const rawSess = sessMatch[2].split(',').map(s => s.trim());
          const parsed = [];
          for (let i = 0; i < 8; i++) {
            parsed[i] = (i < rawSess.length && rawSess[i] !== '_' && rawSess[i] !== '-') ? rawSess[i] : '';
          }
          if (tag === 'حصص') {
            primarySessions = [...parsed];
            if (!months['شهر 11 (نوفمبر)']) months['شهر 11 (نوفمبر)'] = ['', '', '', '', '', '', '', ''];
            for (let i = 0; i < 8; i++) {
              if (parsed[i]) months['شهر 11 (نوفمبر)'][i] = parsed[i];
            }
          } else if (tag === 'شهر 1' || tag === 'شهر 9 (سبتمبر)' || tag === 'شهر 9') {
            if (!months['شهر 9 (سبتمبر)']) months['شهر 9 (سبتمبر)'] = [...parsed];
            if (!months['شهر 1']) months['شهر 1'] = [...parsed];
          } else {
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
          if (primarySessions && primarySessions.some(Boolean)) {
            if (!months['شهر 11 (نوفمبر)']) months['شهر 11 (نوفمبر)'] = ['', '', '', '', '', '', '', ''];
            for (let i = 0; i < 8; i++) {
              if (primarySessions[i] && !months['شهر 11 (نوفمبر)'][i]) {
                months['شهر 11 (نوفمبر)'][i] = primarySessions[i];
              }
            }
          }
          const octFinal = months['شهر 10 (أكتوبر)'] || ['', '', '', '', '', '', '', ''];
          const novFinal = months['شهر 11 (نوفمبر)'] || ['', '', '', '', '', '', '', ''];
          months['شهر 10 (أكتوبر)'] = octFinal;
          months['شهر 11 (نوفمبر)'] = novFinal;
          if (!months['شهر 9 (سبتمبر)']) months['شهر 9 (سبتمبر)'] = [...octFinal];
          if (!months['شهر 1']) months['شهر 1'] = [...octFinal];

          const sessions = novFinal.some(Boolean) ? [...novFinal] : (octFinal.some(Boolean) ? [...octFinal] : (primarySessions || ['', '', '', '', '', '', '', '']));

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
    version: '6.6.0',
    dbEngine: dbInstance.engine,
    clientsCount: wss.clients.size,
    studentsCount: students.length,
    time: new Date().toISOString()
  });
});

app.get('/api/students', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const active = students.filter(s => !deletedCodes.includes(String(s.code || '').trim()));
  res.json({
    status: 'success',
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
  const active = students.filter(s => !deletedCodes.includes(String(s.code || '').trim()));
  res.json(active);
});

// Public B2B SaaS Landing Page for Educational Center Owners (Root /)
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'center-landing.html'));
});

// Core Center Management App & Staff Portal (/app and /login)
app.get(['/app', '/login'], (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// B2B Landing Page for Teachers
app.get('/for-teachers', (req, res) => {
  res.sendFile(path.join(__dirname, 'for-teachers.html'));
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
  if (dbInstance.hasPostgres) {
    try {
      const pgStudents = await dbInstance.pgGetAllStudents('شهر 11 (نوفمبر)');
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
        await dbInstance.pgSeedInitial(students, auditLogs, deletedCodes);
      }
    } catch (err) {
      console.error('[DB/PG] Startup load/seed error:', err.message);
    }
  }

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
