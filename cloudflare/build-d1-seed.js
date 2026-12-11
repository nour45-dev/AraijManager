/**
 * Araij Manager Pro — Golden Backup & Cloudflare D1 Seed Builder
 * Non-destructively merges:
 *   1. Local SQLite (araij.db) & students_db.json
 *   2. Live Google Sheets Cloud Sync (GOOGLE_APPS_SCRIPT_URL?action=get_all)
 *   3. Optional Railway PostgreSQL (if DATABASE_URL is set in env)
 * Produces:
 *   - cloudflare/latest_full_backup.json
 *   - cloudflare/seed.sql (ready for local & remote Cloudflare D1!)
 */

const fs = require('fs');
const path = require('path');
const { AraijDatabase } = require('../db.js');

const ROOT = path.join(__dirname, '..');
const GOOGLE_APPS_SCRIPT_URL = process.env.SHEETS_URL || 'https://script.google.com/macros/s/AKfycbymmlVQKxkdXpLlsE0Z7DuhizyHHGlEKHesCAj0FJ4lfKlSBJRLThN0GFfISbi5CabmAg/exec';

const DEFAULT_USERS = [
  { name: 'م. وفاء ناصر', phone: '01040581954', password: '0123', role: 'المدير العام (أدمن)' },
  { name: 'م. وفاء ناصر', phone: '01002169889', password: '0123', role: 'المدير العام (أدمن)' },
  { name: 'منار ناصر',    phone: '01006825206', password: '010068', role: 'مشرف' },
  { name: 'Asmaa Hamed',  phone: '01205726935', password: '01205', role: 'مشرف' },
  { name: 'كريمة',        phone: '01096029369', password: '01096', role: 'مشرف' },
  { name: 'نادية',        phone: '01275820862', password: '01275', role: 'مشرف' }
];

function sqlEscape(str) {
  return "'" + String(str ?? '').replace(/'/g, "''") + "'";
}

function canonicalSubject(name) {
  if (!name) return '';
  const n = String(name).trim();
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
  t = t.replace(/\[[^\]]*\]/g, ' ').replace(/\[.*$/, ' ').trim();
  t = t.replace(/(شهر\s*\d+|أكتوبر|سبتمبر|نوفمبر|ديسمبر|يناير|فبراير|مارس|أبريل|مايو|يونيو|يوليو|أغسطس|حصص)[\s\S]*/i, '').trim();
  t = t.replace(/^(أستاذ|الاستاذ|الأستاذ|استاذ|أ\.|ا\.)\s*/i, 'ا/ ');
  t = t.replace(/^(م\.|مهندس|المهندس)\s*/i, 'م/ ');
  t = t.replace(/^(د\.|دكتور|الدكتور)\s*/i, 'د/ ');
  t = t.replace(/^ا\s*[\/.-]\s*/, 'ا/ ');
  t = t.replace(/^م\s*[\/.-]\s*/, 'م/ ');
  t = t.replace(/^د\s*[\/.-]\s*/, 'د/ ');
  t = t.replace(/\s+/g, ' ').trim();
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
  if (!t || t === '.' || t === 'علوم' || t.includes('مدرس المادة') || t.length <= 2) return '';
  return t;
}

function normalizeMonthKey(name) {
  if (!name || typeof name !== 'string') return '';
  const s = name.trim();
  if (s.includes('10') || s.includes('أكتوبر') || s.includes('اكتوبر')) return 'شهر 10 (أكتوبر)';
  if (s.includes('11') || s.includes('نوفمبر')) return 'شهر 11 (نوفمبر)';
  if (s.includes('12') || s.includes('ديسمبر')) return 'شهر 12 (ديسمبر)';
  if (s.includes('9') || s.includes('سبتمبر')) return 'شهر 9 (سبتمبر)';
  if (s.includes('يناير') || s === 'شهر 1' || s === '1') return 'شهر 1';
  return s;
}

function normalizeGrade(g) {
  if (!g) return 'ث1';
  const str = String(g).trim();
  if (str.includes('1') || str.includes('١') || str.includes('أولى')) return 'ث1';
  if (str.includes('2') || str.includes('٢') || str.includes('ثانية')) return 'ث2';
  if (str.includes('3') || str.includes('٣') || str.includes('ثالثة')) return 'ث3';
  return 'ث1';
}

function cleanPhone(raw) {
  if (!raw) return '';
  let str = String(raw).trim().replace(/\.0+$/, '');
  if (str.length === 10 && /^(10|11|12|15)/.test(str)) str = '0' + str;
  return str;
}

function parseSubjectsFromTeachersSummary(teachersSummary) {
  const result = {};
  if (!teachersSummary || typeof teachersSummary !== 'string') return result;
  const parts = teachersSummary.split(/[|\n;]/).map(p => p.trim()).filter(Boolean);
  parts.forEach(p => {
    const slash = p.indexOf('/');
    if (slash < 0) return;
    const canon = canonicalSubject(p.substring(0, slash).trim());
    if (!canon) return;
    let tPart = p.substring(slash + 1).trim();
    let primarySessions = null;
    const months = {};
    const sessRegex = /\[(شهر\s*[^:]+|حصص):\s*([^\]]*)\]/g;
    let m;
    while ((m = sessRegex.exec(tPart)) !== null) {
      const tag = m[1].trim();
      const rawSess = m[2].split(',').map(s => s.trim());
      const parsed = Array.from({ length: 8 }, (_, i) => (i < rawSess.length && rawSess[i] !== '_' && rawSess[i] !== '-') ? rawSess[i] : '');
      if (tag === 'حصص') {
        primarySessions = [...parsed];
      } else {
        const normTag = normalizeMonthKey(tag) || tag;
        months[normTag] = parsed;
      }
    }
    tPart = tPart.replace(/\[(شهر\s*[^:]+|حصص):\s*([^\]]*)\]/g, '').replace(/\[.*$/, '').trim();
    const cleanT = cleanTeacher(tPart);
    if (!cleanT) return;
    if (primarySessions && primarySessions.some(Boolean) && !months['شهر 11 (نوفمبر)']) {
      months['شهر 11 (نوفمبر)'] = [...primarySessions];
    }
    if (!result[canon]) {
      result[canon] = {
        teacher: cleanT,
        sessions: months['شهر 11 (نوفمبر)'] || primarySessions || Array(8).fill(''),
        months,
        paidMonths: {}
      };
    } else {
      Object.entries(months).forEach(([mk, arr]) => {
        if (!result[canon].months[mk]) result[canon].months[mk] = Array(8).fill('');
        for (let i = 0; i < 8; i++) {
          if (arr[i] && !result[canon].months[mk][i]) result[canon].months[mk][i] = arr[i];
        }
      });
    }
  });
  return result;
}

function mergeStudentNonDestructive(baseSt, incomingSt) {
  if (!baseSt) return incomingSt;
  if (!incomingSt) return baseSt;
  const merged = { ...baseSt };
  ['name', 'area', 'phone', 'parentPhone', 'grade', 'specialization', 'regDate', 'createdBy', 'lastModifiedBy', 'lastAction', 'lastActionTime'].forEach(k => {
    if (incomingSt[k] && String(incomingSt[k]).trim()) merged[k] = incomingSt[k];
  });
  merged.phone = cleanPhone(merged.phone);
  merged.parentPhone = cleanPhone(merged.parentPhone);
  merged.grade = normalizeGrade(merged.grade);

  const mergedSubs = JSON.parse(JSON.stringify(baseSt.academicSubjects || {}));
  const inSubs = incomingSt.academicSubjects || {};
  Object.entries(inSubs).forEach(([subKey, inSub]) => {
    if (!inSub) return;
    const canon = canonicalSubject(subKey) || subKey;
    const cleanT = cleanTeacher(inSub.teacher);
    if (!cleanT) return;
    if (!mergedSubs[canon]) {
      mergedSubs[canon] = {
        teacher: cleanT,
        sessions: Array.isArray(inSub.sessions) ? [...inSub.sessions] : Array(8).fill(''),
        months: JSON.parse(JSON.stringify(inSub.months || {})),
        paidMonths: JSON.parse(JSON.stringify(inSub.paidMonths || {}))
      };
    } else {
      mergedSubs[canon].teacher = cleanT || mergedSubs[canon].teacher;
      if (!mergedSubs[canon].months) mergedSubs[canon].months = {};
      Object.entries(inSub.months || {}).forEach(([mk, arr]) => {
        const normM = normalizeMonthKey(mk) || mk;
        if (!Array.isArray(mergedSubs[canon].months[normM])) mergedSubs[canon].months[normM] = Array(8).fill('');
        if (Array.isArray(arr)) {
          for (let i = 0; i < 8; i++) {
            const v = String(arr[i] || '').trim();
            if (v && v !== '_') mergedSubs[canon].months[normM][i] = v;
          }
        }
      });
      if (!mergedSubs[canon].paidMonths) mergedSubs[canon].paidMonths = {};
      Object.entries(inSub.paidMonths || {}).forEach(([mk, pv]) => {
        const normM = normalizeMonthKey(mk) || mk;
        if (pv && pv !== 'unpaid') mergedSubs[canon].paidMonths[normM] = pv;
      });
    }
  });
  merged.academicSubjects = mergedSubs;
  return merged;
}

(async () => {
  const db = new AraijDatabase();
  await db.init();

  const localStudents = await db.getAllStudents();
  const users = await db.getUsers();
  const settings = await db.getSettings();
  const ledger = await db.getLedgerEntries(5000);

  const byCode = new Map();
  (localStudents || []).forEach(st => {
    if (!st || !st.code) return;
    const c = String(st.code).trim();
    if (!c || c.startsWith('TEST-')) return;
    st.phone = cleanPhone(st.phone);
    st.parentPhone = cleanPhone(st.parentPhone);
    st.grade = normalizeGrade(st.grade);
    byCode.set(c, st);
  });

  //Also merge students_db.json if present
  const jsonFile = path.join(ROOT, 'students_db.json');
  if (fs.existsSync(jsonFile)) {
    try {
      const jList = JSON.parse(fs.readFileSync(jsonFile, 'utf8'));
      if (Array.isArray(jList)) {
        jList.forEach(st => {
          if (!st || !st.code) return;
          const c = String(st.code).trim();
          if (!c || c.startsWith('TEST-') || String(st.name || '').includes('طالب تجريبي')) return;
          byCode.set(c, mergeStudentNonDestructive(byCode.get(c), st));
        });
      }
    } catch (e) {}
  }

  // Pull live Google Sheets cloud backup
  let gsCount = 0;
  try {
    const res = await fetch(`${GOOGLE_APPS_SCRIPT_URL}?action=get_all&_t=${Date.now()}`);
    const gs = await res.json();
    if (gs && Array.isArray(gs.students)) {
      gsCount = gs.students.length;
      gs.students.forEach(row => {
        if (!row || !row.code || !row.name) return;
        const c = String(row.code).trim();
        const nm = String(row.name).trim();
        if (!c || c.startsWith('TEST-') || nm.length < 2 || nm.includes('طالب تجريبي') || nm.includes('غير مسمى')) return;
        const parsedSubs = parseSubjectsFromTeachersSummary(row.teachersSummary || '');
        const candidate = {
          code: c,
          name: nm,
          area: String(row.area || '').trim(),
          phone: cleanPhone(row.phone),
          parentPhone: cleanPhone(row.parentPhone),
          grade: normalizeGrade(row.grade),
          specialization: String(row.specialization || 'عام').trim(),
          subjectsSummary: String(row.subjectsSummary || '').trim(),
          regDate: String(row.regDate || '').trim(),
          academicSubjects: parsedSubs
        };
        byCode.set(c, mergeStudentNonDestructive(byCode.get(c), candidate));
      });
    }
  } catch (e) {
    console.warn('[SeedBuilder] Google Sheets fetch warning:', e.message);
  }

  // Rebuild summaries cleanly while preserving ALL registered students (even if academicSubjects is awaiting teacher assignment!)
  const finalStudents = Array.from(byCode.values()).filter(s => s && s.name && String(s.name).trim().length >= 2 && !String(s.name).includes('غير مسمى'));
  finalStudents.sort((a, b) => String(a.code).localeCompare(String(b.code), 'en', { numeric: true }));

  finalStudents.forEach(st => {
    const subs = Object.keys(st.academicSubjects || {});
    if (subs.length > 0) {
      st.subjectsSummary = subs.join(', ');
      st.teachersSummary = subs.map(k => `${k}/${st.academicSubjects[k].teacher}`).join(' | ');
    }
  });

  const finalUsers = (Array.isArray(users) && users.length >= DEFAULT_USERS.length) ? users : DEFAULT_USERS;
  const nowTs = Date.now();

  const backupObj = {
    exportedAt: new Date().toISOString(),
    studentsCount: finalStudents.length,
    gsRowsMerged: gsCount,
    users: finalUsers,
    settings: settings || {},
    ledger: ledger || [],
    students: finalStudents
  };

  const backupPath = path.join(__dirname, 'latest_full_backup.json');
  fs.writeFileSync(backupPath, JSON.stringify(backupObj, null, 2), 'utf8');

  // Build SQL seed file for Cloudflare D1
  const schemaSql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  const lines = [schemaSql, ''];

  finalUsers.forEach(u => {
    lines.push(`INSERT OR REPLACE INTO users (phone, name, password, role) VALUES (${sqlEscape(u.phone)}, ${sqlEscape(u.name)}, ${sqlEscape(u.password)}, ${sqlEscape(u.role)});`);
  });

  lines.push(`INSERT OR REPLACE INTO meta_kv (k, v) VALUES ('data_version', ${sqlEscape(String(nowTs))});`);
  if (settings && Object.keys(settings).length > 0) {
    if (settings.centerName) lines.push(`INSERT OR REPLACE INTO meta_kv (k, v) VALUES ('centerName', ${sqlEscape(JSON.stringify(settings.centerName))});`);
    if (settings.centerSubtitle) lines.push(`INSERT OR REPLACE INTO meta_kv (k, v) VALUES ('centerSubtitle', ${sqlEscape(JSON.stringify(settings.centerSubtitle))});`);
    if (settings.teachersMap) lines.push(`INSERT OR REPLACE INTO meta_kv (k, v) VALUES ('teachersMap', ${sqlEscape(JSON.stringify(settings.teachersMap))});`);
    if (settings.pricingRules) lines.push(`INSERT OR REPLACE INTO meta_kv (k, v) VALUES ('pricingRules', ${sqlEscape(JSON.stringify(settings.pricingRules))});`);
  }

  finalStudents.forEach(st => {
    lines.push(`INSERT OR REPLACE INTO students (code, name, grade, data_json, updated_at) VALUES (${sqlEscape(st.code)}, ${sqlEscape(st.name)}, ${sqlEscape(st.grade)}, ${sqlEscape(JSON.stringify(st))}, ${nowTs});`);
  });

  (ledger || []).forEach(e => {
    lines.push(`INSERT OR REPLACE INTO financial_ledger (id, receipt_no, tx_type, payment_mode, student_code, student_name, grade, subject, teacher, month, session_num, gross_amount, center_pct, center_share, teacher_share, collected_by, notes, date_str, created_at) VALUES (${sqlEscape(e.id)}, ${sqlEscape(e.receiptNo)}, ${sqlEscape(e.txType)}, ${sqlEscape(e.paymentMode)}, ${sqlEscape(e.studentCode)}, ${sqlEscape(e.studentName)}, ${sqlEscape(e.grade)}, ${sqlEscape(e.subject)}, ${sqlEscape(e.teacher)}, ${sqlEscape(e.month)}, ${Number(e.sessionNum || 0)}, ${Number(e.grossAmount || 0)}, ${Number(e.centerPct || 25)}, ${Number(e.centerShare || 0)}, ${Number(e.teacherShare || 0)}, ${sqlEscape(e.collectedBy)}, ${sqlEscape(e.notes)}, ${sqlEscape(e.dateStr)}, ${sqlEscape(e.createdAt || new Date().toISOString())});`);
  });

  const seedPath = path.join(__dirname, 'seed.sql');
  fs.writeFileSync(seedPath, lines.join('\n') + '\n', 'utf8');

  console.log(`✅ Built Cloudflare D1 Seed & Golden Backup: ${finalStudents.length} unique enrolled students (merged from local DB + ${gsCount} Google Sheets rows).`);
  console.log(`   - Backup JSON: ${backupPath}`);
  console.log(`   - D1 Seed SQL: ${seedPath} (${(fs.statSync(seedPath).size / 1024).toFixed(1)} KB)`);
  process.exit(0);
})();
