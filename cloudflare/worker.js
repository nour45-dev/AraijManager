/**
 * Araij Manager Pro — Cloudflare Edge Serverless Worker + D1 SQLite + Hibernating Live WebSockets
 * 100% Free Forever ($0/month) • 0ms Cold Start • Zero Data Loss • Full Feature Parity with server.js
 */

const GOOGLE_APPS_SCRIPT_URL_DEFAULT = 'https://script.google.com/macros/s/AKfycbymmlVQKxkdXpLlsE0Z7DuhizyHHGlEKHesCAj0FJ4lfKlSBJRLThN0GFfISbi5CabmAg/exec';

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
    'عربي':        ['ا/ احمد عبد القادر', 'ا/ سيد عبد العاطي'],
    'كيمياء':      ['ا/ احمد سعيد', 'ا/ محمد صلاح'],
    'فزياء':       ['ا/ محمد الجوهري', 'ا/ عمر عبد الفضيل', 'ا/ محمد مختار'],
    'احياء':       ['ا/ محمد نور', 'ا/ محمد علام', 'ا/ علي نور'],
    'علوم':        ['ا/ علي نور'],
    'انجليزي':     ['ا/ حماده يوسف'],
    'تاريخ':       ['ا/ رضا صلاح'],
    'جغرافيا':     ['ا/ رضا صلاح'],
    'رياضة':       ['ا/ مصطفي صابر', 'ا/ ناصر سعد'],
    'احصاء':       ['ا/ مصطفي صابر'],
    'فرنساوي':     ['ا/ محمد رجب', 'ا/ محمود سليمان'],
    'برمجة':       ['م/ محمد ابراهيم'],
    'فلسفة':       ['ا/ احمد الليثي', 'ا/ سارة مجدي'],
    'محاسبة':      [],
    'علم نفس':     [],
    'ادارة اعمال': []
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

// Fast per-isolate cache (revalidated via 1-row D1 data_version check)
let _schemaReady = false;
let _cachedVersion = 0;
let _cachedStudents = null;
const _demoReportsMem = new Map();

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization'
};

function jsonRes(body, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...CORS_HEADERS,
      ...extraHeaders
    }
  });
}

function normalizeDigits(str) {
  return String(str || '')
    .replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[۰-۹]/g, d => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)));
}

function cleanPhone(raw) {
  if (!raw) return '';
  let str = normalizeDigits(String(raw).trim());
  if (/[0-9]E[0-9]/i.test(str)) {
    try { str = String(Math.round(Number(str))); } catch (e) {}
  }
  str = str.replace(/\.0+$/, '');
  if ((str.length === 10 || str.length === 9) && /^(10|11|12|15)/.test(str)) {
    str = '0' + str;
  }
  return str;
}

function normalizeGrade(g) {
  if (!g) return 'ث1';
  const str = String(g).trim();
  if (str.includes('1') || str.includes('١') || str.includes('أولى')) return 'ث1';
  if (str.includes('2') || str.includes('٢') || str.includes('ثانية')) return 'ث2';
  if (str.includes('3') || str.includes('٣') || str.includes('ثالثة')) return 'ث3';
  return 'ث1';
}

function normalizeMonthKey(name) {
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

function cleanTeacher(raw, customTeachersSet = null) {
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

  if (customTeachersSet && customTeachersSet.has(t)) return t;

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

  if (!t || t === '.' || t === 'علوم' || t.includes('مدرس المادة') || t.includes('مدرس ماده') || t.length <= 2) {
    return '';
  }
  return t;
}

function parsePaidSessions(statusStr) {
  const s = String(statusStr || '').trim();
  if (s === 'paid') return { isMonthPaid: true, isExempt: false, paidSessions: [1, 2, 3, 4, 5, 6, 7, 8] };
  if (s === 'exempt') return { isMonthPaid: true, isExempt: true, paidSessions: [1, 2, 3, 4, 5, 6, 7, 8] };
  if (s.startsWith('sessions:')) {
    const nums = s.slice(9).split(',').map(n => parseInt(n.trim(), 10)).filter(n => !isNaN(n) && n >= 1 && n <= 8);
    const uniq = [...new Set(nums)].sort((a, b) => a - b);
    if (uniq.length >= 8) return { isMonthPaid: true, isExempt: false, paidSessions: [1, 2, 3, 4, 5, 6, 7, 8] };
    return { isMonthPaid: false, isExempt: false, paidSessions: uniq };
  }
  return { isMonthPaid: false, isExempt: false, paidSessions: [] };
}

function serializePaidSessions(numsArr) {
  const uniq = [...new Set((numsArr || []).map(n => parseInt(n, 10)).filter(n => !isNaN(n) && n >= 1 && n <= 8))].sort((a, b) => a - b);
  if (uniq.length === 0) return 'unpaid';
  if (uniq.length >= 8) return 'paid';
  return 'sessions:' + uniq.join(',');
}

function resolveSubjectPricing(pricingRules, grade, teacher) {
  const rules = pricingRules || DEFAULT_PRICING_RULES;
  const gNorm = normalizeGrade(grade || 'ث1');
  const tClean = cleanTeacher(teacher || '') || String(teacher || '').trim();
  const gRule = (rules.gradePrices && rules.gradePrices[gNorm]) || {};
  const tRule = (rules.teacherRules && tClean && rules.teacherRules[tClean]) || {};
  const sessionPrice = Number(tRule.sessionPrice > 0 ? tRule.sessionPrice : (gRule.sessionPrice > 0 ? gRule.sessionPrice : rules.defaultSessionPrice)) || 50;
  const monthPrice = Number(tRule.monthPrice > 0 ? tRule.monthPrice : (gRule.monthPrice > 0 ? gRule.monthPrice : rules.defaultMonthPrice)) || 300;
  const rawPct = tRule.centerPct !== undefined && tRule.centerPct !== '' && !isNaN(Number(tRule.centerPct))
    ? Number(tRule.centerPct)
    : Number(rules.defaultCenterPct ?? 25);
  const centerPct = Math.min(100, Math.max(0, isNaN(rawPct) ? 25 : rawPct));
  return { sessionPrice, monthPrice, centerPct, teacherPct: Math.round((100 - centerPct) * 100) / 100 };
}

function computeStudentMetrics(academicSubjects) {
  let totalScore = 0, totalMax = 0, totalPresent = 0, totalAbsent = 0, totalRecorded = 0;
  Object.values(academicSubjects || {}).forEach(subObj => {
    (subObj.sessions || []).forEach(val => {
      if (!val || !String(val).trim()) return;
      const cleanVal = String(val).trim();
      totalRecorded++;
      if (cleanVal === 'غ' || cleanVal === 'غايب' || cleanVal === 'غياب' || cleanVal === 'غائب') totalAbsent++;
      else if (cleanVal === '✓' || cleanVal === 'حاضر' || cleanVal === 'حضر') totalPresent++;
      else if (cleanVal.includes('/')) {
        totalPresent++;
        const [eStr, mStr] = cleanVal.split('/');
        const earned = parseFloat(eStr), max = parseFloat(mStr);
        if (!isNaN(earned) && !isNaN(max) && max > 0) { totalScore += earned; totalMax += max; }
      } else {
        const num = parseFloat(cleanVal);
        totalPresent++;
        if (!isNaN(num)) { totalScore += num; totalMax += 20; }
      }
    });
  });
  const attendanceRate = totalRecorded > 0 ? Math.round((totalPresent / totalRecorded) * 100) : 100;
  const averageScore = totalMax > 0 ? Math.round((totalScore / totalMax) * 100 * 10) / 10 : 0;
  return { totalScore, totalMax, totalPresent, totalAbsent, totalRecordedSessions: totalRecorded, attendanceRate, averageScore };
}

function rebuildStudentSummary(st, customTeachersSet = null) {
  if (!st || !st.academicSubjects) return;
  Object.keys(st.academicSubjects).forEach(k => {
    const subObj = st.academicSubjects[k] || {};
    const t = cleanTeacher(subObj.teacher, customTeachersSet);
    if (!t || t.includes('مدرس المادة') || t.includes('مدرس ماده')) {
      delete st.academicSubjects[k];
    } else {
      subObj.teacher = t;
    }
  });
  const subs = Object.keys(st.academicSubjects);
  if (subs.length > 0) {
    st.subjectsSummary = subs.join(', ');
    st.teachersSummary = subs.map(k => {
      const subObj = st.academicSubjects[k] || {};
      const tName = cleanTeacher(subObj.teacher, customTeachersSet);
      if (!tName) return null;
      let p = `${k}/${tName}`;
      if (Array.isArray(subObj.sessions) && subObj.sessions.some(s => s && String(s).trim())) {
        p += ` [حصص: ${subObj.sessions.map(s => (s && String(s).trim()) ? String(s).trim() : '_').join(', ')}]`;
      }
      if (subObj.months && typeof subObj.months === 'object') {
        Object.keys(subObj.months).forEach(mName => {
          if (mName !== 'شهر 1' && mName !== 'شهر 9 (سبتمبر)') {
            const mSess = subObj.months[mName];
            if (Array.isArray(mSess) && mSess.some(s => s && String(s).trim())) {
              p += ` [${mName}: ${mSess.map(s => (s && String(s).trim()) ? String(s).trim() : '_').join(', ')}]`;
            }
          }
        });
      }
      return p;
    }).filter(Boolean).join(' | ');
  }
}

function isAbsentMark(val) {
  const s = String(val || '').trim();
  return s === 'غ' || s === 'غائب' || s === 'غايب' || s === 'غياب';
}

function mergeStudentDeep(existingSt, incomingSt, customTeachersSet = null, bulkTarget = null) {
  if (!existingSt) return incomingSt;
  if (!incomingSt) return existingSt;

  if (bulkTarget && bulkTarget.subject && bulkTarget.month && bulkTarget.sessionIdx !== undefined) {
    const tSubCanon = canonicalSubject(bulkTarget.subject) || bulkTarget.subject;
    const tMonthNorm = normalizeMonthKey(bulkTarget.month) || bulkTarget.month;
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
          teacher: cleanTeacher(inSubObj.teacher, customTeachersSet) || inSubObj.teacher,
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
      rebuildStudentSummary(cloned, customTeachersSet);
      return cloned;
    }
  }

  const merged = { ...existingSt, ...incomingSt };
  if (merged.phone) merged.phone = cleanPhone(merged.phone);
  if (merged.parentPhone) merged.parentPhone = cleanPhone(merged.parentPhone);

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
            const normM = normalizeMonthKey(mk) || mk;
            months[normM] = Array.isArray(inSub.months[mk]) ? [...inSub.months[mk]] : Array(8).fill('');
            while (months[normM].length < 8) months[normM].push('');
          });
        }
        mergedSubs[canon] = {
          ...inSub,
          teacher: cleanTeacher(inSub.teacher, customTeachersSet) || inSub.teacher,
          months,
          paidMonths: inSub.paidMonths && typeof inSub.paidMonths === 'object' ? { ...inSub.paidMonths } : {}
        };
      } else {
        const finalTeacher = (inSub.teacher && !inSub.teacher.includes('مدرس المادة'))
          ? cleanTeacher(inSub.teacher, customTeachersSet)
          : (exSub.teacher || '');
        const months = {};
        Object.keys(exSub.months || {}).forEach(mName => {
          const normM = normalizeMonthKey(mName) || mName;
          months[normM] = Array.isArray(exSub.months[mName]) ? [...exSub.months[mName]] : Array(8).fill('');
          while (months[normM].length < 8) months[normM].push('');
        });
        if (inSub.months && typeof inSub.months === 'object') {
          Object.keys(inSub.months).forEach(mName => {
            const normM = normalizeMonthKey(mName) || mName;
            months[normM] = Array.isArray(months[normM]) ? [...months[normM]] : Array(8).fill('');
            while (months[normM].length < 8) months[normM].push('');
            if (Array.isArray(inSub.months[mName])) {
              for (let i = 0; i < 8; i++) {
                const rawVal = inSub.months[mName][i];
                const val = (rawVal !== undefined && rawVal !== null) ? String(rawVal).trim() : '';
                if (val !== '' && val !== '_') {
                  const curEx = String(months[normM][i] || '').trim();
                  if (isAttendancePresentMark(curEx) && isAbsentMark(val)) {
                    continue;
                  }
                  months[normM][i] = val;
                }
              }
            }
          });
        }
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
            const normM = normalizeMonthKey(mName) || mName;
            const stVal = inSub.paidMonths[mName];
            if (!stVal || stVal === 'unpaid') delete paidMonths[normM];
            else paidMonths[normM] = String(stVal).trim();
          });
        }
        mergedSubs[canon] = { teacher: finalTeacher, sessions, months, paidMonths };
      }
    });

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

  delete merged._explicitSubjectEdit;
  rebuildStudentSummary(merged, customTeachersSet);
  return merged;
}

function isAttendancePresentMark(val) {
  if (!val) return false;
  const s = String(val).trim();
  if (!s || s === '_' || s === '-' || s === 'غ' || s === 'غائب' || s === 'غايب' || s === 'غياب' || s === '0') return false;
  return true;
}

async function signAuthToken(user, secret) {
  const enc = new TextEncoder();
  const payloadBytes = enc.encode(JSON.stringify({ phone: user.phone, name: user.name, role: user.role, iat: Date.now() }));
  const b64Url = btoa(String.fromCharCode(...payloadBytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const key = await crypto.subtle.importKey('raw', enc.encode(secret || 'araij-cf-secret-2026'), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sigBuf = await crypto.subtle.sign('HMAC', key, enc.encode(b64Url));
  const sigUrl = btoa(String.fromCharCode(...new Uint8Array(sigBuf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `${b64Url}.${sigUrl}`;
}

function base64ToUint8Array(b64) {
  const bin = atob(b64);
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return arr;
}

function randomHex(bytes = 6) {
  const arr = new Uint8Array(bytes);
  crypto.getRandomValues(arr);
  return Array.from(arr).map(b => b.toString(16).padStart(2, '0')).join('');
}

// ---- D1 Database Helpers ----
async function ensureD1Schema(env) {
  if (_schemaReady || !env.DB) return;
  await env.DB.batch([
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS students (code TEXT PRIMARY KEY, name TEXT NOT NULL, grade TEXT DEFAULT 'ث1', data_json TEXT NOT NULL, updated_at INTEGER NOT NULL)`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS users (phone TEXT PRIMARY KEY, name TEXT NOT NULL, password TEXT NOT NULL, role TEXT NOT NULL)`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS meta_kv (k TEXT PRIMARY KEY, v TEXT NOT NULL)`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS financial_ledger (id TEXT PRIMARY KEY, receipt_no TEXT NOT NULL, tx_type TEXT NOT NULL, payment_mode TEXT NOT NULL, student_code TEXT DEFAULT '', student_name TEXT DEFAULT '', grade TEXT DEFAULT '', subject TEXT DEFAULT '', teacher TEXT DEFAULT '', month TEXT DEFAULT '', session_num INTEGER DEFAULT 0, gross_amount REAL DEFAULT 0, center_pct REAL DEFAULT 25, center_share REAL DEFAULT 0, teacher_share REAL DEFAULT 0, collected_by TEXT DEFAULT '', notes TEXT DEFAULT '', date_str TEXT DEFAULT '', created_at TEXT NOT NULL)`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS audit_logs (id TEXT PRIMARY KEY, log_json TEXT NOT NULL, created_at INTEGER NOT NULL)`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS pdf_reports (id TEXT PRIMARY KEY, student_code TEXT DEFAULT '', filename TEXT DEFAULT '', pdf_base64 TEXT NOT NULL, created_at INTEGER NOT NULL)`)
  ]);
  const uRow = await env.DB.prepare(`SELECT COUNT(*) as c FROM users`).first();
  if (!uRow || Number(uRow.c) === 0) {
    await env.DB.batch(DEFAULT_USERS.map(u =>
      env.DB.prepare(`INSERT OR IGNORE INTO users (phone, name, password, role) VALUES (?, ?, ?, ?)`).bind(u.phone, u.name, u.password, u.role)
    ));
  }
  const vRow = await env.DB.prepare(`SELECT v FROM meta_kv WHERE k = 'data_version'`).first();
  if (!vRow) {
    await env.DB.prepare(`INSERT OR IGNORE INTO meta_kv (k, v) VALUES ('data_version', ?)`).bind(String(Date.now())).run();
  }
  _schemaReady = true;
}

async function getMetaJson(env, key, fallback) {
  const row = await env.DB.prepare(`SELECT v FROM meta_kv WHERE k = ?`).bind(key).first();
  if (!row || !row.v) return fallback;
  try { return JSON.parse(row.v); } catch (e) { return row.v; }
}

async function setMetaJson(env, key, val) {
  const str = typeof val === 'string' && key === 'data_version' ? val : JSON.stringify(val);
  await env.DB.prepare(`INSERT OR REPLACE INTO meta_kv (k, v) VALUES (?, ?)`).bind(key, str).run();
}

async function getDataVersion(env) {
  const row = await env.DB.prepare(`SELECT v FROM meta_kv WHERE k = 'data_version'`).first();
  return row && row.v ? (Number(row.v) || Date.now()) : Date.now();
}

async function bumpDataVersion(env) {
  const cur = await getDataVersion(env);
  const next = Date.now() > cur ? Date.now() : (cur + 1);
  await env.DB.prepare(`INSERT OR REPLACE INTO meta_kv (k, v) VALUES ('data_version', ?)`).bind(String(next)).run();
  _cachedVersion = 0;
  _cachedStudents = null;
  return next;
}

async function loadAllConfig(env) {
  const rows = await env.DB.prepare(`SELECT k, v FROM meta_kv WHERE k IN ('centerName', 'centerSubtitle', 'teachersMap', 'pricingRules', 'waGateway', 'activeSessionTimers')`).all();
  const map = {};
  (rows.results || []).forEach(r => {
    try { map[r.k] = JSON.parse(r.v); } catch (e) { map[r.k] = r.v; }
  });
  const centerName = map.centerName || DEFAULT_CENTER_SETTINGS.centerName;
  const centerSubtitle = map.centerSubtitle || DEFAULT_CENTER_SETTINGS.centerSubtitle;
  const teachersMap = (map.teachersMap && typeof map.teachersMap === 'object') ? map.teachersMap : DEFAULT_CENTER_SETTINGS.teachersMap;
  const pricingRules = Object.assign({}, DEFAULT_PRICING_RULES, map.pricingRules || {}, {
    gradePrices: Object.assign({}, DEFAULT_PRICING_RULES.gradePrices, (map.pricingRules && map.pricingRules.gradePrices) || {}),
    teacherRules: (map.pricingRules && map.pricingRules.teacherRules) || {}
  });
  const waGateway = (map.waGateway && typeof map.waGateway === 'object') ? map.waGateway : { provider: 'none', instanceId: '', token: '' };
  const activeSessionTimers = (map.activeSessionTimers && typeof map.activeSessionTimers === 'object') ? map.activeSessionTimers : {};

  const customTeachersSet = new Set();
  Object.values(teachersMap || {}).forEach(list => {
    if (Array.isArray(list)) list.forEach(t => { if (t && String(t).trim()) customTeachersSet.add(String(t).trim()); });
  });

  const cutoff = Date.now() - 24 * 60 * 60 * 1000;
  const timersList = Object.values(activeSessionTimers).filter(t => t && t.startedAt >= cutoff).sort((a, b) => b.startedAt - a.startedAt);

  return {
    centerName,
    centerSubtitle,
    teachersMap,
    pricingRules,
    waGateway,
    activeSessionTimers,
    customTeachersSet,
    publicSettings: {
      centerName,
      centerSubtitle,
      teachersMap,
      pricingRules,
      activeSessionTimers: timersList,
      waGatewayEnabled: Boolean(waGateway.provider && waGateway.provider !== 'none' && waGateway.instanceId && waGateway.token),
      waGatewayProvider: waGateway.provider || 'none',
      waInstanceId: waGateway.instanceId || ''
    }
  };
}

async function getAllStudentsCached(env) {
  const ver = await getDataVersion(env);
  if (_cachedStudents && _cachedVersion === ver) {
    return { students: _cachedStudents, dataVersion: ver };
  }
  const res = await env.DB.prepare(`SELECT data_json FROM students ORDER BY updated_at DESC`).all();
  const list = [];
  (res.results || []).forEach(r => {
    try {
      const obj = JSON.parse(r.data_json);
      if (obj && obj.code && obj.name) list.push(obj);
    } catch (e) {}
  });
  _cachedStudents = list;
  _cachedVersion = ver;
  return { students: list, dataVersion: ver };
}

async function getStudentByCode(env, code) {
  const row = await env.DB.prepare(`SELECT data_json FROM students WHERE code = ?`).bind(String(code).trim()).first();
  if (!row || !row.data_json) return null;
  try { return JSON.parse(row.data_json); } catch (e) { return null; }
}

async function upsertStudentsBatchD1(env, studentsArr) {
  if (!Array.isArray(studentsArr) || studentsArr.length === 0) return;
  const now = Date.now();
  const CHUNK = 75;
  for (let i = 0; i < studentsArr.length; i += CHUNK) {
    const slice = studentsArr.slice(i, i + CHUNK);
    const stmts = slice.map(st =>
      env.DB.prepare(`INSERT OR REPLACE INTO students (code, name, grade, data_json, updated_at) VALUES (?, ?, ?, ?, ?)`)
        .bind(String(st.code).trim(), String(st.name || '').trim(), normalizeGrade(st.grade), JSON.stringify(st), now)
    );
    await env.DB.batch(stmts);
  }
}

async function addAuditLogD1(env, logObj) {
  if (!logObj) return;
  const id = logObj.id || ('log_' + Date.now() + '_' + randomHex(3));
  logObj.id = id;
  await env.DB.prepare(`INSERT OR REPLACE INTO audit_logs (id, log_json, created_at) VALUES (?, ?, ?)`).bind(id, JSON.stringify(logObj), Date.now()).run();
}

async function isTxIdProcessed(env, txId) {
  if (!txId) return false;
  const row = await env.DB.prepare(`SELECT id FROM financial_ledger WHERE id = ?`).bind(txId).first();
  return Boolean(row);
}

async function broadcastLiveEvent(env, msgObj) {
  if (!env.LIVE_ROOM) return;
  try {
    const stub = env.LIVE_ROOM.get(env.LIVE_ROOM.idFromName('global-center-room'));
    await stub.fetch('https://live.internal/broadcast', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(msgObj)
    });
  } catch (e) {}
}

function forwardToGoogleSheetsBg(env, action, payload, byUser) {
  const url = env.SHEETS_URL || GOOGLE_APPS_SCRIPT_URL_DEFAULT;
  if (!url) return Promise.resolve();
  return fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, ...payload, byUser })
  }).catch(() => {});
}

async function detectAndStartSessionTimersD1(env, cfg, existingSt, incomingSt, byUser = 'مشرف') {
  if (!incomingSt || !incomingSt.academicSubjects || cfg.pricingRules.autoAbsentEnabled === false) return false;
  const grade = normalizeGrade(incomingSt.grade || (existingSt && existingSt.grade) || 'ث1');
  let touched = false;
  const timers = cfg.activeSessionTimers || {};

  for (const [rawSub, inSub] of Object.entries(incomingSt.academicSubjects)) {
    if (!inSub || typeof inSub !== 'object') continue;
    const canonSub = canonicalSubject(rawSub) || rawSub;
    const exSub = (existingSt && existingSt.academicSubjects && (existingSt.academicSubjects[canonSub] || existingSt.academicSubjects[rawSub])) || {};
    const teacher = cleanTeacher(inSub.teacher || exSub.teacher || '', cfg.customTeachersSet) || String(inSub.teacher || exSub.teacher || '').trim();
    if (!teacher || teacher.includes('مدرس المادة')) continue;

    for (const [mKey, mArr] of Object.entries(inSub.months || {})) {
      if (mKey === 'شهر 1' || mKey === 'شهر 9 (سبتمبر)' || !Array.isArray(mArr)) continue;
      const normM = normalizeMonthKey(mKey) || mKey;
      const oldArr = (exSub.months && exSub.months[normM]) || [];
      for (let sIdx = 0; sIdx < Math.min(8, mArr.length); sIdx++) {
        const newVal = String(mArr[sIdx] || '').trim();
        const oldVal = String(oldArr[sIdx] || '').trim();
        if (isAttendancePresentMark(newVal) && !isAttendancePresentMark(oldVal)) {
          const timerKey = `${grade}||${canonSub}||${teacher}||${normM}||${sIdx}`;
          if (!timers[timerKey]) {
            timers[timerKey] = {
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
            touched = true;
          }
        }
      }
    }
  }

  if (touched) {
    const minTs = Date.now() - 48 * 60 * 60 * 1000;
    for (const [k, v] of Object.entries(timers)) {
      if (!v || v.startedAt < minTs) delete timers[k];
    }
    await setMetaJson(env, 'activeSessionTimers', timers);
    const cutoff = Date.now() - 24 * 60 * 60 * 1000;
    const activeList = Object.values(timers).filter(t => t && t.startedAt >= cutoff).sort((a, b) => b.startedAt - a.startedAt);
    await broadcastLiveEvent(env, {
      type: 'SESSION_TIMERS_UPDATE',
      timers: activeList,
      autoAbsentMinutes: Number(cfg.pricingRules.autoAbsentMinutes) || 120,
      timestamp: Date.now()
    });
  }
  return touched;
}

async function runAutoAbsentSweepD1(env, forceKey = null, triggeredBy = 'النظام التلقائي (بعد ساعتين)') {
  await ensureD1Schema(env);
  const cfg = await loadAllConfig(env);
  if (!forceKey && cfg.pricingRules.autoAbsentEnabled === false) return { finalized: 0, markedStudents: 0, timers: [] };

  const windowMs = (Math.max(5, Number(cfg.pricingRules.autoAbsentMinutes) || 120)) * 60 * 1000;
  const now = Date.now();
  const timers = cfg.activeSessionTimers || {};
  const dueTimers = Object.entries(timers).filter(([k, t]) => t && !t.finalizedAt && (forceKey ? k === forceKey : (now - t.startedAt) >= windowMs));

  if (dueTimers.length === 0) {
    const cutoff = now - 24 * 60 * 60 * 1000;
    return { finalized: 0, markedStudents: 0, timers: Object.values(timers).filter(t => t && t.startedAt >= cutoff) };
  }

  const { students } = await getAllStudentsCached(env);
  let finalized = 0;
  let totalMarked = 0;
  const changedMap = new Map();

  for (const [, timer] of dueTimers) {
    let sessionMarked = 0;
    const sIdx = Number(timer.sessionIdx);
    students.forEach(st => {
      if (!st || !st.academicSubjects) return;
      if (normalizeGrade(st.grade) !== timer.grade) return;
      const subObj = st.academicSubjects[timer.subject];
      if (!subObj) return;
      const stTeacher = cleanTeacher(subObj.teacher || '', cfg.customTeachersSet) || String(subObj.teacher || '').trim();
      if (timer.teacher && stTeacher !== timer.teacher) return;

      if (!subObj.months) subObj.months = {};
      if (!Array.isArray(subObj.months[timer.month])) subObj.months[timer.month] = Array(8).fill('');
      while (subObj.months[timer.month].length < 8) subObj.months[timer.month].push('');

      const curVal = String(subObj.months[timer.month][sIdx] || '').trim();
      if (!curVal || curVal === '_' || curVal === '-') {
        subObj.months[timer.month][sIdx] = 'غ';
        st._metrics = computeStudentMetrics(st.academicSubjects);
        rebuildStudentSummary(st, cfg.customTeachersSet);
        changedMap.set(String(st.code).trim(), st);
        sessionMarked++;
      }
    });

    timer.finalizedAt = now;
    timer.autoAbsentCount = sessionMarked;
    finalized++;
    totalMarked += sessionMarked;

    const dObj = new Date(now);
    const dateStr = dObj.toLocaleDateString('ar-EG');
    const timeStr = dObj.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    await addAuditLogD1(env, {
      id: `log_autoabs_${now}_${finalized}`,
      userName: triggeredBy,
      actionType: 'رصد غياب تلقائي ذكي',
      details: `تسجيل غياب تلقائي لـ (${sessionMarked}) طالب متأخر بعد إغلاق حصة (${timer.sessionIdx + 1}) لمادة ${timer.subject} (${timer.teacher} - ${timer.grade} - ${timer.month})`,
      studentCode: '',
      studentName: '',
      dateStr,
      timeStr,
      fullTime: `${dateStr} - ${timeStr}`
    });
  }

  const changedArr = Array.from(changedMap.values());
  if (changedArr.length > 0) {
    await upsertStudentsBatchD1(env, changedArr);
    await bumpDataVersion(env);
  }
  await setMetaJson(env, 'activeSessionTimers', timers);

  const cutoff = now - 24 * 60 * 60 * 1000;
  const activeList = Object.values(timers).filter(t => t && t.startedAt >= cutoff).sort((a, b) => b.startedAt - a.startedAt);

  if (finalized > 0) {
    await broadcastLiveEvent(env, {
      type: 'DATA_UPDATE',
      action: 'batch_update_students',
      payload: { students: changedArr, timers: activeList },
      data: { students: changedArr },
      byUser: triggeredBy,
      timestamp: Date.now(),
      sound: totalMarked > 0
    });
    await broadcastLiveEvent(env, {
      type: 'SESSION_TIMERS_UPDATE',
      timers: activeList,
      autoAbsentMinutes: Number(cfg.pricingRules.autoAbsentMinutes) || 120,
      timestamp: Date.now()
    });
  }

  return { finalized, markedStudents: totalMarked, timers: activeList };
}

async function handleSyncActionD1(env, ctx, action, payload, byUser = 'مشرف', clientId = '') {
  await ensureD1Schema(env);
  const cfg = await loadAllConfig(env);
  const now = new Date();
  const dateStr = now.toLocaleDateString('ar-EG');
  const timeStr = now.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  let updatedCount = 0;

  if (action === 'add_student' || action === 'update_student') {
    const incoming = payload.student || payload;
    const code = String(incoming.code || '').trim();
    if (!code) return { status: 'error', message: 'كود الطالب مطلوب' };
    const existing = await getStudentByCode(env, code);
    let finalSt;
    if (existing) {
      finalSt = mergeStudentDeep(existing, incoming, cfg.customTeachersSet);
    } else {
      finalSt = { ...incoming, phone: cleanPhone(incoming.phone), parentPhone: cleanPhone(incoming.parentPhone), grade: normalizeGrade(incoming.grade) };
      delete finalSt._explicitSubjectEdit;
      rebuildStudentSummary(finalSt, cfg.customTeachersSet);
    }
    await upsertStudentsBatchD1(env, [finalSt]);
    await bumpDataVersion(env);
    updatedCount = 1;
    payload.student = finalSt;

    await addAuditLogD1(env, {
      userName: byUser,
      actionType: action === 'add_student' ? 'تسجيل طالب جديد' : 'تعديل بيانات طالب',
      details: action === 'add_student' ? `تسجيل الطالب "${finalSt.name}" بالكود #${code}` : `تعديل بيانات/حصص الطالب "${finalSt.name}" (#${code})`,
      studentCode: code,
      studentName: finalSt.name,
      dateStr,
      timeStr,
      fullTime: `${dateStr} - ${timeStr}`
    });

  } else if (action === 'update_session_cell') {
    const code = String(payload.code || '').trim();
    const rawSub = String(payload.subject || '').trim();
    const canonSub = canonicalSubject(rawSub) || rawSub;
    const normM = normalizeMonthKey(String(payload.month || 'شهر 12 (ديسمبر)').trim()) || String(payload.month || 'شهر 12 (ديسمبر)').trim();
    const sIdx = parseInt(payload.sessionIdx ?? '0', 10);
    const val = payload.value !== undefined && payload.value !== null ? String(payload.value).trim() : '';

    const targetSt = await getStudentByCode(env, code);
    if (targetSt && sIdx >= 0 && sIdx < 8 && canonSub) {
      if (!targetSt.academicSubjects) targetSt.academicSubjects = {};
      const subKey = targetSt.academicSubjects[canonSub] ? canonSub : (targetSt.academicSubjects[rawSub] ? rawSub : canonSub);
      if (!targetSt.academicSubjects[subKey]) {
        const tClean = cleanTeacher(payload.teacher || '', cfg.customTeachersSet) || String(payload.teacher || '').trim();
        if (tClean) targetSt.academicSubjects[subKey] = { teacher: tClean, sessions: Array(8).fill(''), months: {}, paidMonths: {} };
      }
      const subObj = targetSt.academicSubjects[subKey];
      if (subObj) {
        if (!subObj.months) subObj.months = {};
        if (!Array.isArray(subObj.months[normM])) subObj.months[normM] = Array(8).fill('');
        while (subObj.months[normM].length < 8) subObj.months[normM].push('');
        const oldVal = String(subObj.months[normM][sIdx] || '').trim();

        if (payload.fromQrScanner === true && isAttendancePresentMark(val) && !isAttendancePresentMark(oldVal)) {
          const fakeIncoming = {
            grade: targetSt.grade,
            academicSubjects: { [subKey]: { teacher: subObj.teacher, months: { [normM]: Object.assign(Array(8).fill(''), { [sIdx]: val }) } } }
          };
          await detectAndStartSessionTimersD1(env, cfg, targetSt, fakeIncoming, byUser);
        }

        subObj.months[normM][sIdx] = val;
        if (normM.includes('12') || (!subObj.months['شهر 12 (ديسمبر)'] && normM.includes('11'))) {
          if (!Array.isArray(subObj.sessions)) subObj.sessions = Array(8).fill('');
          while (subObj.sessions.length < 8) subObj.sessions.push('');
          subObj.sessions[sIdx] = val;
        }
        targetSt._metrics = computeStudentMetrics(targetSt.academicSubjects);
        rebuildStudentSummary(targetSt, cfg.customTeachersSet);
        await upsertStudentsBatchD1(env, [targetSt]);
        await bumpDataVersion(env);
        updatedCount = 1;
        payload.student = targetSt;

        await addAuditLogD1(env, {
          userName: byUser,
          actionType: 'رصد حضور طالب',
          details: `رصد (${val || 'تفريغ'}) للحصة ${sIdx + 1} (${normM}) لمادة ${subKey} للطالب "${targetSt.name}" (#${code})`,
          studentCode: code,
          studentName: targetSt.name,
          dateStr,
          timeStr,
          fullTime: `${dateStr} - ${timeStr}`
        });
      }
    }

  } else if (action === 'batch_update_students' || action === 'bulk_session') {
    const batchList = payload.students || [];
    const bulkTarget = payload.bulkTarget || null;
    if (Array.isArray(batchList) && batchList.length > 0) {
      const { students: currentList } = await getAllStudentsCached(env);
      const curMap = new Map(currentList.map(s => [String(s.code).trim(), s]));
      const mergedBatch = [];
      for (const st of batchList) {
        if (!st || !st.code) continue;
        const code = String(st.code).trim();
        const existing = curMap.get(code) || null;
        const mSt = existing ? mergeStudentDeep(existing, st, cfg.customTeachersSet, bulkTarget) : (() => {
          const c = { ...st, phone: cleanPhone(st.phone), parentPhone: cleanPhone(st.parentPhone), grade: normalizeGrade(st.grade) };
          rebuildStudentSummary(c, cfg.customTeachersSet);
          return c;
        })();
        mergedBatch.push(mSt);
      }
      await upsertStudentsBatchD1(env, mergedBatch);
      await bumpDataVersion(env);
      updatedCount = mergedBatch.length;
      payload.students = mergedBatch;

      await addAuditLogD1(env, {
        userName: byUser,
        actionType: 'رصد جماعي للحضور',
        details: `رصد وتحديث حضور ${mergedBatch.length} طالب دفعة واحدة`,
        studentCode: '',
        studentName: '',
        dateStr,
        timeStr,
        fullTime: `${dateStr} - ${timeStr}`
      });
    }

  } else if (action === 'delete_student') {
    const code = String(payload.code || '').trim();
    if (code) {
      const existing = await getStudentByCode(env, code);
      await env.DB.prepare(`DELETE FROM students WHERE code = ?`).bind(code).run();
      const delCodes = await getMetaJson(env, 'deleted_codes', []);
      if (Array.isArray(delCodes) && !delCodes.includes(code)) {
        delCodes.push(code);
        await setMetaJson(env, 'deleted_codes', delCodes);
      }
      await bumpDataVersion(env);
      updatedCount = 1;
      await addAuditLogD1(env, {
        userName: byUser,
        actionType: 'حذف طالب',
        details: `حذف الطالب "${existing ? existing.name : ''}" (#${code}) نهائياً`,
        studentCode: code,
        studentName: existing ? existing.name : '',
        dateStr,
        timeStr,
        fullTime: `${dateStr} - ${timeStr}`
      });
    }

  } else if (action === 'log_activity') {
    const log = payload.log || payload;
    await addAuditLogD1(env, log);
  }

  await broadcastLiveEvent(env, {
    type: 'DATA_UPDATE',
    action,
    payload,
    data: payload,
    byUser,
    sender: byUser,
    clientId,
    timestamp: Date.now(),
    sound: true
  });

  const bgPromise = forwardToGoogleSheetsBg(env, action, payload, byUser);
  if (ctx && typeof ctx.waitUntil === 'function') ctx.waitUntil(bgPromise);

  const cRow = await env.DB.prepare(`SELECT COUNT(*) as c FROM students`).first();
  return { status: 'success', action, updatedCount, totalStudents: Number(cRow?.c || 0) };
}

// ---- Hibernating WebSocket Durable Object (Included in Cloudflare Workers Free Plan!) ----
export class AraijLiveRoom {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
  }

  async fetch(request) {
    const url = new URL(request.url);
    if (request.headers.get('Upgrade') === 'websocket') {
      const pair = new WebSocketPair();
      const [client, server] = Object.values(pair);
      this.ctx.acceptWebSocket(server);
      return new Response(null, { status: 101, webSocket: client });
    }
    if (request.method === 'POST' && url.pathname === '/broadcast') {
      const text = await request.text();
      const sockets = this.ctx.getWebSockets();
      for (const ws of sockets) {
        try { ws.send(text); } catch (e) {}
      }
      return new Response(JSON.stringify({ sent: sockets.length }), { headers: { 'Content-Type': 'application/json' } });
    }
    if (url.pathname === '/count') {
      return new Response(JSON.stringify({ clients: this.ctx.getWebSockets().length }), { headers: { 'Content-Type': 'application/json' } });
    }
    return new Response('OK');
  }

  async webSocketMessage(ws, message) {
    try {
      const msg = JSON.parse(typeof message === 'string' ? message : new TextDecoder().decode(message));
      if (msg.type === 'PING') {
        ws.send(JSON.stringify({ type: 'PONG', timestamp: Date.now() }));
        return;
      }
      if (msg.type === 'SYNC_ACTION' && msg.action) {
        await handleSyncActionD1(this.env, null, msg.action, msg.payload || msg.data || msg, msg.byUser || msg.sender || 'مشرف', msg.clientId || '');
      }
    } catch (e) {}
  }

  async webSocketClose(ws, code, reason) {
    try { ws.close(code, reason); } catch (e) {}
  }
}

// ---- Main Cloudflare Worker Entrypoint ----
export default {
  async scheduled(event, env, ctx) {
    ctx.waitUntil(runAutoAbsentSweepD1(env));
  },

  async fetch(request, env, ctx) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const url = new URL(request.url);
    const pathname = url.pathname;

    // 1. Live WebSocket Endpoint (/ws)
    if (pathname === '/ws') {
      if (request.headers.get('Upgrade') !== 'websocket') {
        return new Response('Expected WebSocket upgrade', { status: 426 });
      }
      if (env.LIVE_ROOM) {
        const stub = env.LIVE_ROOM.get(env.LIVE_ROOM.idFromName('global-center-room'));
        return stub.fetch(request);
      }
      return new Response('WebSocket room binding not configured', { status: 503 });
    }

    // 2. Hosted PDF Reports (/pdf-report/:id)
    if (pathname.startsWith('/pdf-report/')) {
      try {
        await ensureD1Schema(env);
        const rawId = decodeURIComponent(pathname.slice('/pdf-report/'.length)).replace(/\.pdf$/i, '').trim();
        let rec = _demoReportsMem.get(rawId) || null;
        if (!rec) {
          const row = await env.DB.prepare(`SELECT filename, pdf_base64 FROM pdf_reports WHERE id = ?`).bind(rawId).first();
          if (row) rec = { filename: row.filename, pdfBase64: row.pdf_base64 };
        }
        if (!rec || !rec.pdfBase64) {
          return new Response('<h3>عذراً، رابط ملف التقرير غير موجود أو انتهت صلاحيته.</h3>', {
            status: 404,
            headers: { 'Content-Type': 'text/html; charset=utf-8' }
          });
        }
        const pdfBytes = base64ToUint8Array(rec.pdfBase64);
        const encodedName = encodeURIComponent(rec.filename || `report_${rawId}.pdf`);
        return new Response(pdfBytes, {
          status: 200,
          headers: {
            'Content-Type': 'application/pdf',
            'Content-Disposition': `inline; filename="student_report_${rawId}.pdf"; filename*=UTF-8''${encodedName}`,
            'Accept-Ranges': 'bytes',
            'X-Content-Type-Options': 'nosniff',
            'Cache-Control': 'public, max-age=86400',
            'Content-Length': String(pdfBytes.byteLength)
          }
        });
      } catch (err) {
        return new Response('خطأ أثناء فتح ملف PDF', { status: 500 });
      }
    }

    // 3. API Routes (/api/*)
    if (pathname.startsWith('/api/')) {
      try {
        await ensureD1Schema(env);

        // GET /api/health
        if (pathname === '/api/health' && request.method === 'GET') {
          const ver = await getDataVersion(env);
          const cRow = await env.DB.prepare(`SELECT COUNT(*) as c FROM students`).first();
          const cfg = await loadAllConfig(env);
          const repairEpoch = await getMetaJson(env, 'repairEpoch', 'v8.3.0_cloudflare');
          return jsonRes({
            status: 'ok',
            app: 'Araij Manager Pro',
            version: '8.3.0-cloudflare',
            repairEpoch,
            cloudProvider: 'cloudflare-workers-d1-free',
            dataVersion: ver,
            centerName: cfg.centerName,
            dbEngine: 'cloudflare-d1-sqlite',
            studentsCount: Number(cRow?.c || 0),
            time: new Date().toISOString()
          });
        }

        // POST /api/auth/login
        if (pathname === '/api/auth/login' && request.method === 'POST') {
          const body = await request.json().catch(() => ({}));
          const cleanPhoneDigits = normalizeDigits(body.phone || '').replace(/\D/g, '');
          const cleanPass = normalizeDigits(body.password || '').trim();
          if (!cleanPass) return jsonRes({ status: 'error', message: 'يرجى كتابة كلمة المرور الخاصة بحسابك!' }, 400);

          const uRes = await env.DB.prepare(`SELECT phone, name, password, role FROM users`).all();
          const dbUsers = (uRes.results && uRes.results.length > 0) ? uRes.results : DEFAULT_USERS;

          let found = null;
          for (const acc of dbUsers) {
            const accPhone = String(acc.phone || '').replace(/\D/g, '');
            const accPass = normalizeDigits(acc.password || '').trim();
            if (accPass !== cleanPass) continue;
            if (!cleanPhoneDigits) { found = acc; break; }
            const minLen = Math.min(cleanPhoneDigits.length, 8);
            if (accPhone === cleanPhoneDigits || (minLen >= 4 && accPhone.slice(-minLen) === cleanPhoneDigits.slice(-minLen))) {
              found = acc;
              break;
            }
          }
          if (!found) return jsonRes({ status: 'error', message: 'رقم الموبايل أو كلمة المرور غير صحيحة. يرجى التأكد من البيانات.' }, 401);

          const safeUser = { name: found.name, phone: found.phone, role: found.role };
          const token = await signAuthToken(safeUser, env.AUTH_SECRET);
          return jsonRes({ status: 'success', user: safeUser, token });
        }

        // GET / POST / DELETE /api/users
        if (pathname === '/api/users' && request.method === 'GET') {
          const uRes = await env.DB.prepare(`SELECT phone, name, role FROM users`).all();
          const list = (uRes.results && uRes.results.length > 0) ? uRes.results : DEFAULT_USERS;
          return jsonRes({
            status: 'success',
            users: list.map(u => ({ name: u.name, phone: u.phone, role: u.role, passwordMask: '••••••' }))
          });
        }

        if (pathname === '/api/users' && request.method === 'POST') {
          const body = await request.json().catch(() => ({}));
          const name = String(body.name || '').trim();
          const phone = normalizeDigits(body.phone || '').replace(/\D/g, '');
          const password = normalizeDigits(body.password || '').trim();
          const role = String(body.role || 'مشرف').trim();
          if (!name || !phone || !password) return jsonRes({ status: 'error', message: 'الاسم ورقم الهاتف وكلمة المرور مطلوبة' }, 400);
          await env.DB.prepare(`INSERT OR REPLACE INTO users (phone, name, password, role) VALUES (?, ?, ?, ?)`).bind(phone, name, password, role).run();
          await broadcastLiveEvent(env, { type: 'USERS_UPDATE', timestamp: Date.now() });
          return jsonRes({ status: 'success', user: { name, phone, role } });
        }

        if (pathname.startsWith('/api/users/') && request.method === 'DELETE') {
          const phone = normalizeDigits(decodeURIComponent(pathname.slice('/api/users/'.length))).replace(/\D/g, '');
          if (phone === '01040581954' || phone === '01002169889') {
            return jsonRes({ status: 'error', message: 'لا يمكن حذف حساب المدير العام الأساسي' }, 403);
          }
          await env.DB.prepare(`DELETE FROM users WHERE phone = ?`).bind(phone).run();
          await broadcastLiveEvent(env, { type: 'USERS_UPDATE', timestamp: Date.now() });
          return jsonRes({ status: 'success', deletedPhone: phone });
        }

        // GET / POST /api/settings
        if (pathname === '/api/settings' && request.method === 'GET') {
          const cfg = await loadAllConfig(env);
          return jsonRes({ status: 'success', settings: cfg.publicSettings });
        }

        if (pathname === '/api/settings' && request.method === 'POST') {
          const rawBody = await request.json().catch(() => ({}));
          const incoming = rawBody.settings || rawBody || {};
          const cfg = await loadAllConfig(env);

          if (typeof incoming.centerName === 'string' && incoming.centerName.trim()) {
            await setMetaJson(env, 'centerName', incoming.centerName.trim());
          }
          if (typeof incoming.centerSubtitle === 'string' && incoming.centerSubtitle.trim()) {
            await setMetaJson(env, 'centerSubtitle', incoming.centerSubtitle.trim());
          }
          if (incoming.teachersMap && typeof incoming.teachersMap === 'object') {
            const cleanedMap = {};
            for (const [sub, arr] of Object.entries(incoming.teachersMap)) {
              const sKey = String(sub).trim();
              if (!sKey) continue;
              cleanedMap[sKey] = Array.isArray(arr) ? [...new Set(arr.map(x => String(x || '').trim()).filter(Boolean))] : [];
            }
            await setMetaJson(env, 'teachersMap', cleanedMap);
          }
          if (incoming.waGateway && typeof incoming.waGateway === 'object') {
            const prov = String(incoming.waGateway.provider || 'none').trim();
            const inst = String(incoming.waGateway.instanceId || '').trim();
            const tok = String(incoming.waGateway.token || '').trim();
            const nextWa = {
              provider: prov,
              instanceId: (inst || prov === 'none') ? inst : cfg.waGateway.instanceId,
              token: (tok || prov === 'none') ? tok : cfg.waGateway.token
            };
            await setMetaJson(env, 'waGateway', nextWa);
          }
          if (incoming.pricingRules && typeof incoming.pricingRules === 'object') {
            const pr = incoming.pricingRules;
            const nextPr = { ...cfg.pricingRules };
            if (pr.defaultSessionPrice !== undefined) nextPr.defaultSessionPrice = Math.max(0, Number(pr.defaultSessionPrice) || 0);
            if (pr.defaultMonthPrice !== undefined) nextPr.defaultMonthPrice = Math.max(0, Number(pr.defaultMonthPrice) || 0);
            if (pr.defaultCenterPct !== undefined) nextPr.defaultCenterPct = Math.min(100, Math.max(0, Number(pr.defaultCenterPct) || 0));
            if (pr.autoAbsentEnabled !== undefined) nextPr.autoAbsentEnabled = Boolean(pr.autoAbsentEnabled);
            if (pr.autoAbsentMinutes !== undefined) nextPr.autoAbsentMinutes = Math.min(720, Math.max(5, Number(pr.autoAbsentMinutes) || 120));
            if (pr.gradePrices && typeof pr.gradePrices === 'object') {
              nextPr.gradePrices = { ...nextPr.gradePrices };
              for (const [gk, gv] of Object.entries(pr.gradePrices)) {
                if (gv && typeof gv === 'object') {
                  nextPr.gradePrices[gk] = {
                    sessionPrice: Math.max(0, Number(gv.sessionPrice) || nextPr.defaultSessionPrice),
                    monthPrice: Math.max(0, Number(gv.monthPrice) || nextPr.defaultMonthPrice)
                  };
                }
              }
            }
            if (pr.teacherRules && typeof pr.teacherRules === 'object') {
              const cleanTR = {};
              for (const [tk, tv] of Object.entries(pr.teacherRules)) {
                const cleanT = cleanTeacher(tk, cfg.customTeachersSet) || String(tk || '').trim();
                if (!cleanT || !tv || typeof tv !== 'object') continue;
                cleanTR[cleanT] = {
                  sessionPrice: Number(tv.sessionPrice) > 0 ? Number(tv.sessionPrice) : 0,
                  monthPrice: Number(tv.monthPrice) > 0 ? Number(tv.monthPrice) : 0,
                  centerPct: tv.centerPct !== undefined && tv.centerPct !== '' && !isNaN(Number(tv.centerPct))
                    ? Math.min(100, Math.max(0, Number(tv.centerPct)))
                    : undefined
                };
              }
              nextPr.teacherRules = cleanTR;
            }
            await setMetaJson(env, 'pricingRules', nextPr);
          }

          const updatedCfg = await loadAllConfig(env);
          await broadcastLiveEvent(env, { type: 'SETTINGS_UPDATE', settings: updatedCfg.publicSettings, timestamp: Date.now() });
          return jsonRes({ status: 'success', settings: updatedCfg.publicSettings });
        }

        // GET /api/students & GET /api/get_students
        if ((pathname === '/api/students' || pathname === '/api/get_students') && request.method === 'GET') {
          const sinceV = Number(url.searchParams.get('sinceVersion') || 0);
          const curVer = await getDataVersion(env);
          const repairEpoch = await getMetaJson(env, 'repairEpoch', 'v8.3.0_cloudflare');
          if (sinceV > 0 && sinceV === curVer) {
            const cRow = await env.DB.prepare(`SELECT COUNT(*) as c FROM students`).first();
            return jsonRes(
              { status: 'not_modified', version: curVer, dataVersion: curVer, repairEpoch, count: Number(cRow?.c || 0) },
              200,
              { 'X-Data-Version': String(curVer) }
            );
          }
          const { students, dataVersion } = await getAllStudentsCached(env);
          return jsonRes(
            { status: 'success', version: dataVersion, dataVersion, repairEpoch, count: students.length, students },
            200,
            { 'X-Data-Version': String(dataVersion) }
          );
        }

        // POST /api/sync & POST /api/sync_local
        if ((pathname === '/api/sync' || pathname === '/api/sync_local') && request.method === 'POST') {
          const body = await request.json().catch(() => ({}));
          const action = body.action || (pathname === '/api/sync_local' ? 'update_student' : '');
          if (!action) return jsonRes({ status: 'error', message: 'Action required' }, 400);
          const payload = pathname === '/api/sync_local'
            ? { student: body.student || body, code: body.code || (body.student && body.student.code) }
            : (body.payload || body.data || body);
          const byUser = body.byUser || body.sender || 'مشرف';
          const clientId = body.clientId || '';
          const result = await handleSyncActionD1(env, ctx, action, payload, byUser, clientId);
          return jsonRes(result);
        }

        // POST /api/payment
        if (pathname === '/api/payment' && request.method === 'POST') {
          const body = await request.json().catch(() => ({}));
          const code = String(body.code || '').trim();
          const rawSub = String(body.subject || '').trim();
          const subject = canonicalSubject(rawSub) || rawSub;
          const month = normalizeMonthKey(String(body.month || 'شهر 11 (نوفمبر)').trim()) || String(body.month || 'شهر 11 (نوفمبر)').trim();
          const mode = String(body.mode || 'month').trim();
          const sessionNum = parseInt(body.sessionNum || '0', 10);
          const action = String(body.action || '').trim();
          const byUser = String(body.byUser || 'مشرف').trim();
          const clientId = String(body.clientId || '');
          const clientTxId = String(body.txId || '').trim();
          const clientReceiptNo = String(body.receiptNo || '').trim();
          const clientCreatedAt = String(body.createdAt || '').trim();

          const st = await getStudentByCode(env, code);
          if (!st) return jsonRes({ status: 'error', message: 'الطالب غير موجود' }, 404);
          if (!st.academicSubjects) st.academicSubjects = {};
          const subObj = st.academicSubjects[subject] || st.academicSubjects[rawSub];
          const targetSubKey = st.academicSubjects[subject] ? subject : (st.academicSubjects[rawSub] ? rawSub : subject);
          if (!subObj) return jsonRes({ status: 'error', message: 'الطالب غير مسجل في هذه المادة' }, 400);
          if (!subObj.paidMonths || typeof subObj.paidMonths !== 'object') subObj.paidMonths = {};

          if (clientTxId && await isTxIdProcessed(env, clientTxId)) {
            return jsonRes({
              status: 'success',
              deduplicated: true,
              code,
              subject: targetSubKey,
              month,
              paymentStatus: subObj.paidMonths[month] || 'unpaid',
              parsed: parsePaidSessions(subObj.paidMonths[month] || ''),
              student: st
            });
          }

          const cfg = await loadAllConfig(env);
          const prevRawStatus = subObj.paidMonths[month] || '';
          const prevParsed = parsePaidSessions(prevRawStatus);
          const teacherName = cleanTeacher(subObj.teacher || '', cfg.customTeachersSet) || String(subObj.teacher || '').trim();
          const pricing = resolveSubjectPricing(cfg.pricingRules, st.grade, teacherName);

          let nextStatus = prevRawStatus || 'unpaid';
          let ledgerDeltaAmount = 0;
          let txType = 'income';
          let paymentModeLabel = '';
          let effectiveSessionNum = 0;

          if (mode === 'session' && sessionNum >= 1 && sessionNum <= 8) {
            effectiveSessionNum = sessionNum;
            const ordLabel = SESSION_ORDINALS_AR[sessionNum - 1] || String(sessionNum);
            const alreadyPaid = prevParsed.isMonthPaid || prevParsed.paidSessions.includes(sessionNum);
            const wantPay = action ? (action === 'pay') : !alreadyPaid;
            if (wantPay) {
              if (!alreadyPaid) {
                nextStatus = serializePaidSessions([...prevParsed.paidSessions, sessionNum]);
                ledgerDeltaAmount = pricing.sessionPrice;
                txType = 'income';
                paymentModeLabel = nextStatus === 'paid'
                  ? `تحصيل الحصة ${ordLabel} (اكتمل سداد الـ 8 حصص للشهر)`
                  : `تحصيل الحصة ${ordLabel} (دفع بالحصة)`;
              }
            } else {
              const baseArr = prevParsed.isMonthPaid ? [1, 2, 3, 4, 5, 6, 7, 8] : prevParsed.paidSessions;
              nextStatus = serializePaidSessions(baseArr.filter(n => n !== sessionNum));
              if (alreadyPaid && !prevParsed.isExempt) {
                ledgerDeltaAmount = -pricing.sessionPrice;
                txType = 'refund';
                paymentModeLabel = `إلغاء سداد الحصة ${ordLabel}`;
              }
            }
          } else {
            const requestedStatus = String(body.status || (prevParsed.isMonthPaid ? 'unpaid' : 'paid')).trim();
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
                const alreadyPaidValue = prevParsed.paidSessions.length * pricing.sessionPrice;
                ledgerDeltaAmount = Math.max(0, pricing.monthPrice - alreadyPaidValue);
                txType = 'income';
                paymentModeLabel = prevParsed.paidSessions.length > 0
                  ? `استكمال اشتراك الشهر الكامل (8 حصص - خُصم ${prevParsed.paidSessions.length} حصة سابقة)`
                  : 'تحصيل اشتراك الشهر الكامل (8 حصص كاملة)';
              }
            }
          }

          if (!nextStatus || nextStatus === 'unpaid') delete subObj.paidMonths[month];
          else subObj.paidMonths[month] = nextStatus;

          await upsertStudentsBatchD1(env, [st]);
          await bumpDataVersion(env);

          const now = clientCreatedAt && !isNaN(Date.parse(clientCreatedAt)) ? new Date(clientCreatedAt) : new Date();
          const isoDate = now.toISOString().slice(0, 10);
          const dateStr = now.toLocaleDateString('ar-EG');
          const timeStr = now.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

          let receiptEntry = null;
          if (ledgerDeltaAmount !== 0) {
            const centerShare = Math.round(ledgerDeltaAmount * pricing.centerPct) / 100;
            const teacherShare = Math.round((ledgerDeltaAmount - centerShare) * 100) / 100;
            const receiptNo = clientReceiptNo || ('ARJ-' + String(Date.now()).slice(-6) + '-' + Math.floor(10 + Math.random() * 89));
            const txId = clientTxId || ('tx_' + Date.now() + '_' + randomHex(3));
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
            await env.DB.prepare(
              `INSERT OR REPLACE INTO financial_ledger (id, receipt_no, tx_type, payment_mode, student_code, student_name, grade, subject, teacher, month, session_num, gross_amount, center_pct, center_share, teacher_share, collected_by, notes, date_str, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
            ).bind(
              receiptEntry.id, receiptEntry.receiptNo, receiptEntry.txType, receiptEntry.paymentMode,
              receiptEntry.studentCode, receiptEntry.studentName, receiptEntry.grade, receiptEntry.subject,
              receiptEntry.teacher, receiptEntry.month, receiptEntry.sessionNum, receiptEntry.grossAmount,
              receiptEntry.centerPct, receiptEntry.centerShare, receiptEntry.teacherShare, receiptEntry.collectedBy,
              receiptEntry.notes, receiptEntry.dateStr, receiptEntry.createdAt
            ).run();
          }

          await addAuditLogD1(env, {
            userName: byUser,
            actionType: txType === 'refund' ? 'استرداد / إلغاء تحصيل' : 'تحصيل مصروفات دراسية',
            details: `${paymentModeLabel || 'تحديث حالة السداد'} — مادة ${targetSubKey} (${teacherName} - ${month}) للطالب "${st.name}" (#${code})${ledgerDeltaAmount ? ` بمبلغ ${ledgerDeltaAmount} ج.م` : ''}`,
            studentCode: code,
            studentName: st.name,
            dateStr,
            timeStr,
            fullTime: `${dateStr} - ${timeStr}`
          });

          await broadcastLiveEvent(env, {
            type: 'DATA_UPDATE',
            action: 'update_student',
            payload: { student: st, receipt: receiptEntry },
            data: { student: st, receipt: receiptEntry },
            byUser,
            clientId,
            timestamp: Date.now(),
            sound: false
          });

          return jsonRes({
            status: 'success',
            code,
            subject: targetSubKey,
            month,
            paymentStatus: nextStatus,
            parsed: parsePaidSessions(nextStatus),
            pricing,
            receipt: receiptEntry,
            student: st
          });
        }

        // GET /api/accounting/summary
        if (pathname === '/api/accounting/summary' && request.method === 'GET') {
          const rawFilterMonth = String(url.searchParams.get('month') || '').trim();
          const filterMonth = (rawFilterMonth && rawFilterMonth !== 'ALL') ? (normalizeMonthKey(rawFilterMonth) || rawFilterMonth) : rawFilterMonth;
          const cfg = await loadAllConfig(env);
          const lRes = await env.DB.prepare(`SELECT * FROM financial_ledger ORDER BY created_at DESC LIMIT 5000`).all();
          const allEntries = (lRes.results || []).map(r => ({
            id: r.id,
            receiptNo: r.receipt_no,
            txType: r.tx_type,
            paymentMode: r.payment_mode,
            studentCode: r.student_code,
            studentName: r.student_name,
            grade: r.grade,
            subject: r.subject,
            teacher: r.teacher,
            month: r.month,
            sessionNum: Number(r.session_num || 0),
            grossAmount: Number(r.gross_amount || 0),
            centerPct: Number(r.center_pct || 25),
            centerShare: Number(r.center_share || 0),
            teacherShare: Number(r.teacher_share || 0),
            collectedBy: r.collected_by,
            notes: r.notes,
            dateStr: r.date_str,
            createdAt: r.created_at
          }));

          const todayIso = new Date().toISOString().slice(0, 10);
          const entries = filterMonth && filterMonth !== 'ALL'
            ? allEntries.filter(e => !e.month || e.month === filterMonth || e.txType === 'expense')
            : allEntries;

          let grossCollected = 0, totalCenterShare = 0, totalTeacherShare = 0, totalExpenses = 0, todayCollected = 0;
          const teacherSummaryMap = {};
          const supervisorSummaryMap = {};

          entries.forEach(e => {
            const amt = Number(e.grossAmount || 0);
            const cShare = Number(e.centerShare || 0);
            const tShare = Number(e.teacherShare || 0);
            const isToday = String(e.dateStr || '').slice(0, 10) === todayIso || String(e.createdAt || '').slice(0, 10) === todayIso;
            if (e.txType === 'expense') {
              if (!filterMonth || filterMonth === 'ALL' || !e.month || e.month === filterMonth) totalExpenses += Math.abs(amt);
              return;
            }
            grossCollected += amt;
            totalCenterShare += cShare;
            totalTeacherShare += tShare;
            if (isToday) todayCollected += amt;

            const tKey = e.teacher || 'غير محدد';
            if (!teacherSummaryMap[tKey]) {
              const rule = resolveSubjectPricing(cfg.pricingRules, 'ث1', tKey);
              teacherSummaryMap[tKey] = { teacher: tKey, subjects: new Set(), monthPaymentsCount: 0, sessionPaymentsCount: 0, grossAmount: 0, centerPct: rule.centerPct, centerShare: 0, teacherShare: 0 };
            }
            const ts = teacherSummaryMap[tKey];
            if (e.subject) ts.subjects.add(e.subject);
            if (e.paymentMode === 'month' && amt > 0) ts.monthPaymentsCount++;
            if (e.paymentMode === 'session' && amt > 0) ts.sessionPaymentsCount++;
            ts.grossAmount = Math.round((ts.grossAmount + amt) * 100) / 100;
            ts.centerShare = Math.round((ts.centerShare + cShare) * 100) / 100;
            ts.teacherShare = Math.round((ts.teacherShare + tShare) * 100) / 100;

            const supKey = e.collectedBy || 'مشرف';
            if (!supervisorSummaryMap[supKey]) supervisorSummaryMap[supKey] = { supervisor: supKey, todayAmount: 0, totalAmount: 0, txCount: 0 };
            supervisorSummaryMap[supKey].totalAmount = Math.round((supervisorSummaryMap[supKey].totalAmount + amt) * 100) / 100;
            if (isToday) supervisorSummaryMap[supKey].todayAmount = Math.round((supervisorSummaryMap[supKey].todayAmount + amt) * 100) / 100;
            if (amt > 0) supervisorSummaryMap[supKey].txCount++;
          });

          const { students } = await getAllStudentsCached(env);
          const liveStats = {};
          const checkMonth = filterMonth && filterMonth !== 'ALL' ? filterMonth : 'شهر 11 (نوفمبر)';
          students.forEach(st => {
            if (!st || !st.academicSubjects) return;
            for (const [subName, subObj] of Object.entries(st.academicSubjects)) {
              if (!subObj || !subObj.teacher) continue;
              const tName = cleanTeacher(subObj.teacher, cfg.customTeachersSet) || subObj.teacher;
              if (!liveStats[tName]) {
                const rule = resolveSubjectPricing(cfg.pricingRules, st.grade, tName);
                liveStats[tName] = { teacher: tName, subjects: new Set(), enrolledCount: 0, monthPaidStudents: 0, sessionPaidStudents: 0, unpaidStudents: 0, estimatedGross: 0, centerPct: rule.centerPct, estimatedCenterShare: 0, estimatedTeacherShare: 0 };
              }
              const item = liveStats[tName];
              item.subjects.add(subName);
              item.enrolledCount++;
              const pr = resolveSubjectPricing(cfg.pricingRules, st.grade, tName);
              const pState = parsePaidSessions(subObj.paidMonths && subObj.paidMonths[checkMonth]);
              if (pState.isExempt) {
                // scholarship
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

          return jsonRes({
            status: 'success',
            pricingRules: cfg.pricingRules,
            totals: {
              grossCollected: Math.round(grossCollected * 100) / 100,
              todayCollected: Math.round(todayCollected * 100) / 100,
              totalCenterShare: Math.round(totalCenterShare * 100) / 100,
              totalTeacherShare: Math.round(totalTeacherShare * 100) / 100,
              totalExpenses: Math.round(totalExpenses * 100) / 100,
              netCenterProfit: Math.round((totalCenterShare - totalExpenses) * 100) / 100
            },
            teachersLedger: Object.values(teacherSummaryMap).map(t => ({ ...t, subjects: Array.from(t.subjects) })).sort((a, b) => b.grossAmount - a.grossAmount),
            teachersEnrollmentSheet: Object.values(liveStats).map(t => ({
              ...t,
              subjects: Array.from(t.subjects),
              estimatedGross: Math.round(t.estimatedGross * 100) / 100,
              estimatedCenterShare: Math.round(t.estimatedCenterShare * 100) / 100,
              estimatedTeacherShare: Math.round(t.estimatedTeacherShare * 100) / 100
            })).sort((a, b) => b.enrolledCount - a.enrolledCount),
            supervisorsHandover: Object.values(supervisorSummaryMap).sort((a, b) => b.todayAmount - a.todayAmount),
            recentEntries: entries.slice(0, 250)
          });
        }

        // POST /api/accounting/expense
        if (pathname === '/api/accounting/expense' && request.method === 'POST') {
          const body = await request.json().catch(() => ({}));
          const amount = Math.abs(Number(body.amount || 0));
          const notes = String(body.notes || 'مصروف تشغيل إداري').trim();
          const month = normalizeMonthKey(String(body.month || 'شهر 11 (نوفمبر)').trim()) || String(body.month || 'شهر 11 (نوفمبر)').trim();
          const byUser = String(body.byUser || 'الإدارة').trim();
          const clientTxId = String(body.txId || '').trim();
          const clientReceiptNo = String(body.receiptNo || '').trim();
          const clientCreatedAt = String(body.createdAt || '').trim();
          if (!amount || amount <= 0) return jsonRes({ status: 'error', message: 'يرجى إدخال قيمة مصروف صحيحة' }, 400);

          if (clientTxId && await isTxIdProcessed(env, clientTxId)) {
            return jsonRes({ status: 'success', deduplicated: true });
          }

          const now = clientCreatedAt && !isNaN(Date.parse(clientCreatedAt)) ? new Date(clientCreatedAt) : new Date();
          const entry = {
            id: clientTxId || ('exp_' + Date.now() + '_' + randomHex(3)),
            receiptNo: clientReceiptNo || ('EXP-' + String(Date.now()).slice(-6)),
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
          await env.DB.prepare(
            `INSERT OR REPLACE INTO financial_ledger (id, receipt_no, tx_type, payment_mode, student_code, student_name, grade, subject, teacher, month, session_num, gross_amount, center_pct, center_share, teacher_share, collected_by, notes, date_str, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          ).bind(
            entry.id, entry.receiptNo, entry.txType, entry.paymentMode, entry.studentCode, entry.studentName,
            entry.grade, entry.subject, entry.teacher, entry.month, entry.sessionNum, entry.grossAmount,
            entry.centerPct, entry.centerShare, entry.teacherShare, entry.collectedBy, entry.notes,
            entry.dateStr, entry.createdAt
          ).run();
          return jsonRes({ status: 'success', entry });
        }

        // DELETE /api/accounting/ledger/:id
        if (pathname.startsWith('/api/accounting/ledger/') && request.method === 'DELETE') {
          const id = decodeURIComponent(pathname.slice('/api/accounting/ledger/'.length)).trim();
          await env.DB.prepare(`DELETE FROM financial_ledger WHERE id = ?`).bind(id).run();
          return jsonRes({ status: 'success' });
        }

        // GET /api/sessions/timers & POST /api/sessions/finalize-absent
        if (pathname === '/api/sessions/timers' && request.method === 'GET') {
          const cfg = await loadAllConfig(env);
          return jsonRes({
            status: 'success',
            autoAbsentEnabled: cfg.pricingRules.autoAbsentEnabled !== false,
            autoAbsentMinutes: Number(cfg.pricingRules.autoAbsentMinutes) || 120,
            timers: cfg.publicSettings.activeSessionTimers
          });
        }

        if (pathname === '/api/sessions/finalize-absent' && request.method === 'POST') {
          const body = await request.json().catch(() => ({}));
          const key = String(body.key || '').trim();
          const byUser = String(body.byUser || 'مشرف').trim();
          const cfg = await loadAllConfig(env);
          if (!key || !cfg.activeSessionTimers[key]) {
            return jsonRes({ status: 'error', message: 'عداد الحصة غير موجود أو تم إغلاقه بالفعل' }, 404);
          }
          const out = await runAutoAbsentSweepD1(env, key, `${byUser} (إغلاق الحصة ورصد الغياب)`);
          return jsonRes({ status: 'success', ...out });
        }

        // POST /api/reports/pdf
        if (pathname === '/api/reports/pdf' && request.method === 'POST') {
          const body = await request.json().catch(() => ({}));
          const code = String(body.code || '').trim();
          const filename = String(body.filename || `report_${code || 'student'}.pdf`).trim();
          const rawB64 = String(body.pdfBase64 || '').replace(/^data:application\/pdf[^,]*,/, '').trim();
          const isDemo = Boolean(body.isDemo);
          if (!rawB64 || rawB64.length < 100) return jsonRes({ status: 'error', message: 'بيانات ملف PDF غير صالحة' }, 400);

          const id = `${code ? code.replace(/[^a-zA-Z0-9_-]/g, '') : 'st'}_${randomHex(6)}`;
          if (isDemo) {
            if (_demoReportsMem.size > 50) _demoReportsMem.delete(_demoReportsMem.keys().next().value);
            _demoReportsMem.set(id, { id, studentCode: code, filename, pdfBase64: rawB64 });
          } else {
            const cutoff14d = Date.now() - 14 * 24 * 60 * 60 * 1000;
            await env.DB.batch([
              env.DB.prepare(`DELETE FROM pdf_reports WHERE created_at < ?`).bind(cutoff14d),
              env.DB.prepare(`INSERT OR REPLACE INTO pdf_reports (id, student_code, filename, pdf_base64, created_at) VALUES (?, ?, ?, ?, ?)`).bind(id, code, filename, rawB64, Date.now())
            ]);
          }
          const pathUrl = `/pdf-report/${id}.pdf`;
          const fullUrl = `${url.origin}${pathUrl}`;
          return jsonRes({ status: 'success', id, url: fullUrl, path: pathUrl });
        }

        // POST /api/whatsapp/send-pdf
        if (pathname === '/api/whatsapp/send-pdf' && request.method === 'POST') {
          const body = await request.json().catch(() => ({}));
          const cfg = (await loadAllConfig(env)).waGateway;
          if (!cfg || !cfg.provider || cfg.provider === 'none' || !cfg.instanceId || !cfg.token) {
            return jsonRes({ status: 'error', message: 'بوابة الواتساب التلقائية غير مفعلة' }, 400);
          }
          const phone = normalizeDigits(body.phone || '').replace(/\D/g, '');
          const pdfUrl = String(body.pdfUrl || '').trim();
          const filename = String(body.filename || 'student_report.pdf').trim();
          const caption = String(body.caption || '').trim();
          if (!phone || !pdfUrl) return jsonRes({ status: 'error', message: 'رقم الهاتف ورابط الملف مطلوبان' }, 400);
          const intlPhone = phone.startsWith('20') ? phone : (phone.startsWith('0') ? '2' + phone : '20' + phone);

          if (cfg.provider === 'ultramsg') {
            const apiRes = await fetch(`https://api.ultramsg.com/${encodeURIComponent(cfg.instanceId)}/messages/document`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ token: cfg.token, to: intlPhone, filename, document: pdfUrl, caption })
            });
            const apiJson = await apiRes.json().catch(() => ({}));
            const errMsg = String(apiJson.error || apiJson.message || '');
            const noWa = /not.?exist|invalid.?number|no.?whatsapp|not.?registered|chat.?not.?found/i.test(errMsg);
            if (!apiRes.ok || apiJson.error || apiJson.sent === 'false') {
              return jsonRes({ status: 'error', reason: noWa ? 'no_whatsapp' : 'gateway_error', message: noWa ? 'الرقم غير مسجل على واتساب' : (errMsg || 'فشل الإرسال') }, noWa ? 422 : 502);
            }
            return jsonRes({ status: 'success', provider: 'ultramsg', result: apiJson });
          }

          if (cfg.provider === 'greenapi') {
            const idInst = cfg.instanceId;
            const prefix = idInst.slice(0, 4);
            const apiRes = await fetch(`https://${prefix}.api.greenapi.com/waInstance${encodeURIComponent(idInst)}/sendFileByUrl/${encodeURIComponent(cfg.token)}`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ chatId: `${intlPhone}@c.us`, urlFile: pdfUrl, fileName: filename, caption })
            });
            const apiJson = await apiRes.json().catch(() => ({}));
            const errMsg = String(apiJson.message || apiJson.description || '');
            const noWa = /not.?exist|no.?whatsapp|invalid|chatid/i.test(errMsg);
            if (!apiRes.ok || !apiJson.idMessage) {
              return jsonRes({ status: 'error', reason: noWa ? 'no_whatsapp' : 'gateway_error', message: noWa ? 'الرقم غير مسجل على واتساب' : (errMsg || 'فشل الإرسال') }, noWa ? 422 : 502);
            }
            return jsonRes({ status: 'success', provider: 'greenapi', result: apiJson });
          }
          return jsonRes({ status: 'error', message: 'مزود بوابة غير مدعوم' }, 400);
        }

        // POST /api/parent/lookup
        if (pathname === '/api/parent/lookup' && request.method === 'POST') {
          const body = await request.json().catch(() => ({}));
          const rawCode = normalizeDigits(body.code || '').trim().replace(/^#/, '');
          const rawPhone = normalizeDigits(body.phone || '').replace(/\D/g, '');
          if (!rawCode) return jsonRes({ status: 'error', message: 'يرجى إدخال كود الطالب.' }, 400);
          if (!rawPhone || rawPhone.length < 4) return jsonRes({ status: 'error', message: 'يرجى إدخال آخر 4 أرقام على الأقل من رقم هاتف ولي الأمر أو الطالب للتحقق.' }, 400);

          const cfg = await loadAllConfig(env);
          if (rawCode.toUpperCase() === 'DEMO' || (rawCode === '9999' && rawPhone.endsWith('0000'))) {
            return jsonRes({
              status: 'success',
              isDemo: true,
              centerName: cfg.centerName,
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
                    paidMonths: { 'شهر 10 (أكتوبر)': 'paid', 'شهر 11 (نوفمبر)': 'sessions:1,2,3' }
                  }
                }
              }
            });
          }

          const st = await getStudentByCode(env, rawCode);
          if (!st) return jsonRes({ status: 'error', message: 'لم يتم العثور على طالب بهذا الكود.' }, 404);
          const sPhone = normalizeDigits(st.phone || '').replace(/\D/g, '');
          const pPhone = normalizeDigits(st.parentPhone || '').replace(/\D/g, '');
          const matchLen = Math.min(rawPhone.length, 8);
          const tail = rawPhone.slice(-matchLen);
          const okMatch = (sPhone && sPhone.endsWith(tail)) || (pPhone && pPhone.endsWith(tail));
          if (!okMatch) return jsonRes({ status: 'error', message: 'رقم الهاتف غير مطابق للبيانات المسجلة لهذا الكود.' }, 403);

          return jsonRes({
            status: 'success',
            centerName: cfg.centerName,
            student: {
              code: st.code,
              name: st.name,
              grade: st.grade,
              specialization: st.specialization || 'عام',
              academicSubjects: st.academicSubjects || {}
            }
          });
        }

        // GET /api/audit
        if (pathname === '/api/audit' && request.method === 'GET') {
          const rows = await env.DB.prepare(`SELECT log_json FROM audit_logs ORDER BY created_at DESC LIMIT 500`).all();
          const logs = (rows.results || []).map(r => { try { return JSON.parse(r.log_json); } catch (e) { return null; } }).filter(Boolean);
          return jsonRes({ status: 'success', count: logs.length, logs });
        }

        // GET /api/admin/export-backup & POST /api/admin/import-backup
        if (pathname === '/api/admin/export-backup' && request.method === 'GET') {
          const { students, dataVersion } = await getAllStudentsCached(env);
          const cfg = await loadAllConfig(env);
          const lRes = await env.DB.prepare(`SELECT * FROM financial_ledger ORDER BY created_at DESC LIMIT 5000`).all();
          return jsonRes({ status: 'success', exportedAt: new Date().toISOString(), dataVersion, count: students.length, settings: cfg.publicSettings, ledger: lRes.results || [], students });
        }

        if (pathname === '/api/admin/import-backup' && request.method === 'POST') {
          const body = await request.json().catch(() => ({}));
          const incomingList = Array.isArray(body.students) ? body.students : [];
          if (incomingList.length === 0) return jsonRes({ status: 'error', message: 'No students array provided' }, 400);
          const cfg = await loadAllConfig(env);
          const { students: curList } = await getAllStudentsCached(env);
          const curMap = new Map(curList.map(s => [String(s.code).trim(), s]));
          const toSave = [];
          incomingList.forEach(st => {
            if (!st || !st.code || !st.name) return;
            const c = String(st.code).trim();
            const existing = curMap.get(c);
            toSave.push(existing ? mergeStudentDeep(existing, st, cfg.customTeachersSet) : st);
          });
          await upsertStudentsBatchD1(env, toSave);
          const newVer = await bumpDataVersion(env);
          return jsonRes({ status: 'success', imported: toSave.length, dataVersion: newVer });
        }

        if (pathname === '/api/admin/replace-clean-db' && request.method === 'POST') {
          const body = await request.json().catch(() => ({}));
          const incomingList = Array.isArray(body.students) ? body.students : [];
          if (incomingList.length < 100) return jsonRes({ status: 'error', message: 'Safety check: clean replace requires at least 100 students' }, 400);
          const cfg = await loadAllConfig(env);
          const nextEpoch = String(body.repairEpoch || ('v8.3.0_cloudflare_clean_' + Date.now())).trim();
          const cleaned = incomingList.filter(s => s && s.code && s.name).map(st => {
            const c = JSON.parse(JSON.stringify(st));
            if (c.phone) c.phone = cleanPhone(c.phone);
            if (c.parentPhone) c.parentPhone = cleanPhone(c.parentPhone);
            if (c.academicSubjects) {
              c._metrics = computeStudentMetrics(c.academicSubjects);
              rebuildStudentSummary(c, cfg.customTeachersSet);
            }
            return c;
          });
          await env.DB.prepare(`DELETE FROM students`).run();
          await upsertStudentsBatchD1(env, cleaned);
          await setMetaJson(env, 'activeSessionTimers', {});
          await setMetaJson(env, 'repairEpoch', nextEpoch);
          _cachedStudents = null;
          _cachedVersion = 0;
          const newVer = await bumpDataVersion(env);
          await broadcastLiveEvent(env, {
            type: 'FORCE_CLEAN_RELOAD',
            repairEpoch: nextEpoch,
            dataVersion: newVer,
            studentsCount: cleaned.length,
            timestamp: Date.now()
          });
          return jsonRes({ status: 'success', replacedCount: cleaned.length, repairEpoch: nextEpoch, dataVersion: newVer });
        }

        // GET /api/force_sync_sheets
        if (pathname === '/api/force_sync_sheets' && request.method === 'GET') {
          const gsUrl = env.SHEETS_URL || GOOGLE_APPS_SCRIPT_URL_DEFAULT;
          const gsRes = await fetch(`${gsUrl}?action=get_all&_t=${Date.now()}`);
          const gsData = await gsRes.json();
          const rows = Array.isArray(gsData.students) ? gsData.students : [];
          const cRow = await env.DB.prepare(`SELECT COUNT(*) as c FROM students`).first();
          return jsonRes({ status: 'success', message: 'تم الاتصال بشيت جوجل بنجاح', sheetRows: rows.length, studentsCount: Number(cRow?.c || 0) });
        }

        return jsonRes({ status: 'error', message: 'API route not found' }, 404);
      } catch (err) {
        return jsonRes({ status: 'error', message: err.message || 'Internal Worker Error' }, 500);
      }
    }

    // 4. Static Frontend Page Routes via Cloudflare Workers Static Assets (env.ASSETS)
    if (pathname === '/for-teachers') {
      return Response.redirect(`${url.origin}/`, 302);
    }

    if (env.ASSETS) {
      const serveHtmlAsset = async (htmlFile) => {
        const assetUrl = new URL(htmlFile, url.origin);
        const r = await env.ASSETS.fetch(new Request(assetUrl.toString(), { method: 'GET' }));
        return new Response(r.body, {
          status: 200,
          headers: {
            'Content-Type': 'text/html; charset=utf-8',
            'Cache-Control': 'no-cache'
          }
        });
      };

      if (pathname === '/' || pathname === '/landing' || pathname === '/for-centers' || pathname === '/center-landing' || pathname === '/center-landing.html') {
        return serveHtmlAsset('/center-landing.html');
      }
      if (pathname === '/app' || pathname === '/app/' || pathname === '/login' || pathname === '/index.html') {
        return serveHtmlAsset('/index.html');
      }
      if (pathname === '/parent' || pathname === '/parent/' || pathname === '/parent-portal' || pathname === '/parent-portal.html') {
        return serveHtmlAsset('/parent-portal.html');
      }
      const assetRes = await env.ASSETS.fetch(request);
      if (assetRes.status !== 404) return assetRes;
      // SPA Fallback
      return serveHtmlAsset('/index.html');
    }

    return new Response('Araij Manager Cloudflare Edge Worker Active', { status: 200 });
  }
};
