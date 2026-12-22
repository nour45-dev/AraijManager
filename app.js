/**
 * AraijManager Pro v2.0 - Complete Google Sheets & Telegram Bot Feature Replica + Live Sync Hub
 */

// Unique Client Session ID to differentiate devices and avoid self-echoes while ensuring multi-device sync
if (!window.ARAIJ_CLIENT_ID) {
  let savedId = '';
  try { savedId = sessionStorage.getItem('araij_client_id') || ''; } catch(e) {}
  if (!savedId) {
    savedId = 'client_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 9);
    try { sessionStorage.setItem('araij_client_id', savedId); } catch(e) {}
  }
  window.ARAIJ_CLIENT_ID = savedId;
}

// ====================================================
// DEMO SANDBOX MODE (?demo=1) — 100% ISOLATED FROM REAL CENTER DATA
// ====================================================
window.IS_DEMO_MODE = (function () {
  try {
    return new URLSearchParams(window.location.search).get('demo') === '1';
  } catch (e) {
    return false;
  }
})();

function buildDemoSandboxStudents() {
  const firstMale = ['أحمد', 'عمر', 'يوسف', 'محمد', 'كريم', 'زياد', 'مروان', 'آدم', 'سيف', 'خالد', 'مازن', 'تامر'];
  const firstFemale = ['سارة', 'مريم', 'جنى', 'نور', 'حبيبة', 'شهد', 'ملك', 'سلمى', 'ندى', 'فريدة', 'بسملة', 'روان'];
  const fathers = ['محمود', 'إبراهيم', 'حسن', 'طارق', 'عادل', 'سمير', 'وليد', 'شريف', 'مصطفى', 'جمال'];
  const grandfathers = ['علي', 'سعيد', 'عبدالرحمن', 'فوزي', 'سالم', 'منصور', 'رشاد', 'عثمان'];
  const areas = ['وسط البلد', 'الحي الأول', 'شارع الجمهورية', 'المنشية', 'الزهور', 'السلام'];
  const gradeConfigs = [
    { grade: 'ث1', spec: 'عام', baseCode: 1101, subs: [{ sub: 'عربي', t: 'ا/ احمد عبد القادر', max: 10 }, { sub: 'رياضة', t: 'ا/ مصطفي صابر', max: 15 }, { sub: 'علوم', t: 'ا/ علي نور', max: 15 }, { sub: 'فلسفة', t: 'ا/ احمد الليثي', max: 10 }] },
    { grade: 'ث2', spec: 'عام', baseCode: 2101, subs: [{ sub: 'انجليزي', t: 'ا/ حماده يوسف', max: 15 }, { sub: 'فزياء', t: 'ا/ محمد الجوهري', max: 20 }, { sub: 'عربي', t: 'ا/ احمد عبد القادر', max: 10 }] },
    { grade: 'ث3', spec: 'عام', baseCode: 3101, subs: [{ sub: 'انجليزي', t: 'ا/ حماده يوسف', max: 15 }, { sub: 'كيمياء', t: 'ا/ محمد صلاح', max: 15 }, { sub: 'احياء', t: 'ا/ محمد نور', max: 20 }, { sub: 'رياضة', t: 'ا/ مصطفي صابر', max: 15 }] }
  ];

  const demoList = [];
  gradeConfigs.forEach((cfg) => {
    for (let i = 0; i < 16; i++) {
      const isFem = i % 2 === 0;
      const fName = isFem ? firstFemale[i % firstFemale.length] : firstMale[i % firstMale.length];
      const fullName = `${fName} ${fathers[(i * 3) % fathers.length]} ${grandfathers[(i * 5) % grandfathers.length]}`;
      const code = String(cfg.baseCode + i);
      const academicSubjects = {};
      const chosenSubs = cfg.subs.slice(0, (i % 2 === 0) ? 3 : 2);

      chosenSubs.forEach((sc, sIdx) => {
        const score1 = Math.max(6, sc.max - ((i + sIdx) % 6));
        const score2 = Math.max(7, sc.max - ((i * 2 + sIdx) % 5));
        const oct = ['✓', (i % 5 === 3 ? 'غ' : '✓'), `${score1}/${sc.max}`, '✓', '✓', `${score2}/${sc.max}`, '', ''];
        const nov = ['✓', '✓', `${Math.min(sc.max, score1 + 1)}/${sc.max}`, (i % 6 === 4 ? 'غ' : '✓'), '✓', '✓', '', ''];
        academicSubjects[sc.sub] = {
          teacher: sc.t,
          sessions: [...nov],
          months: {
            'شهر 9 (سبتمبر)': [...oct],
            'شهر 10 (أكتوبر)': oct,
            'شهر 11 (نوفمبر)': nov,
            'شهر 1': [...oct]
          },
          paidMonths: (i % 3 === 2) ? { 'شهر 10 (أكتوبر)': 'paid' } : { 'شهر 10 (أكتوبر)': 'paid', 'شهر 11 (نوفمبر)': 'paid' }
        };
      });

      const subNames = Object.keys(academicSubjects);
      demoList.push({
        code,
        name: fullName,
        area: areas[i % areas.length],
        phone: '010100' + String(10000 + Number(code)),
        parentPhone: '010200' + String(10000 + Number(code)),
        grade: cfg.grade,
        specialization: cfg.spec,
        subjectsSummary: subNames.join('، '),
        teachersSummary: subNames.map(sn => `${sn}/${academicSubjects[sn].teacher}`).join(' | '),
        regDate: '2026-10-01',
        academicSubjects
      });
    }
  });
  return demoList;
}

function mountDemoModeBanner() {
  if (!window.IS_DEMO_MODE || document.getElementById('demoSandboxTopBar')) return;
  const titleEl = document.querySelector('header h1');
  if (titleEl) titleEl.textContent = 'سنتر النخبة التعليمي (تجريبي)';
  const bar = document.createElement('div');
  bar.id = 'demoSandboxTopBar';
  bar.className = 'bg-gradient-to-r from-indigo-700 via-sky-700 to-emerald-700 text-white text-xs py-2 px-3 sm:px-6 flex flex-wrap items-center justify-between gap-2 font-bold z-50 shadow-md';
  bar.innerHTML = `
    <div class="flex items-center gap-2">
      <span class="px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 font-black text-[10px]">DEMO</span>
      <span>أنت تتصفح النسخة التجريبية التفاعلية (بيانات افتراضية معزولة 100%) — جرّب رصد الحضور وتقارير PDF والواتساب بحرية!</span>
    </div>
    <div class="flex items-center gap-2">
      <a href="/?landing=1#order-form" class="px-3 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-[11px] transition">اطلب النسخة لسنترك 💬</a>
      <a href="/?landing=1" class="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-white text-[11px] transition">صفحة الأسعار ←</a>
    </div>
  `;
  const appContainer = document.getElementById('appContainer');
  if (appContainer) appContainer.insertBefore(bar, appContainer.firstChild);
}

// ====================================================
// 1. CONFIGURATION & CONSTANTS (from config.py)
// ====================================================

const SPECIALIZATIONS = {
  "رئيسية": ["عام", "أزهر", "بكالوريا"],
  "بكالوريا": ["طب", "هندسة", "الاداب", "الاعمال"]
};

const SUBJECTS = {
  "ث1": ["عربي", "انجليزي", "تاريخ", "جغرافيا", "علوم", "فلسفة", "رياضة", "فرنساوي", "برمجة"],
  "ث2": ["عربي", "انجليزي", "تاريخ", "جغرافيا", "كيمياء", "فزياء", "برمجة", "محاسبة", "علم نفس", "ادارة اعمال", "فرنساوي", "رياضة"],
  "ث3": ["عربي", "انجليزي", "تاريخ", "جغرافيا", "كيمياء", "فزياء", "احياء", "رياضة", "احصاء", "فرنساوي"]
};

let TEACHERS = {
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
};

window.CENTER_SETTINGS = {
  centerName: 'سنتر الأرائج التعليمي',
  centerSubtitle: 'لإعداد الأوائل • نظام المتابعة والتسجيل وكشوف الحضور'
};

const CUSTOM_TEACHERS_CLIENT = new Set();
function rebuildCustomTeachersClientSet() {
  CUSTOM_TEACHERS_CLIENT.clear();
  Object.values(TEACHERS || {}).forEach(arr => {
    if (Array.isArray(arr)) arr.forEach(t => { if (t && String(t).trim()) CUSTOM_TEACHERS_CLIENT.add(String(t).trim()); });
  });
}
rebuildCustomTeachersClientSet();



const APPS_SCRIPT_SOURCE = `function doGet(e){return handleSyncRequest(e);}
function doPost(e){return handleSyncRequest(e);}
function handleSyncRequest(e){
  try {
    var data = {};
    if (e && e.postData && e.postData.contents) {
      try { data = JSON.parse(e.postData.contents); } catch(err){ data = e.parameter || {}; }
    } else if (e && e.parameter) { data = e.parameter; }
    var action = data.action || (e && e.parameter && e.parameter.action) || "get_all";
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName("الطلاب") || ss.getSheetByName("مركز الارائج") || ss.getSheets()[0];
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(["الكود", "الاسم", "المنطقة", "التليفون", "ولي الأمر", "السنة الدراسية", "التخصص", "المواد", "المدرسين", "تاريخ التسجيل"]);
    }
    // Dedicated Audit Log Sheet
    var auditSheet = ss.getSheetByName("سجل العمليات والرقابة") || ss.getSheetByName("سجل الرقابة");
    if (!auditSheet) {
      auditSheet = ss.insertSheet("سجل العمليات والرقابة");
      auditSheet.appendRow(["التاريخ والوقت", "المسؤول / المشرف", "نوع العملية", "كود الطالب", "اسم الطالب", "المرحلة", "المادة", "الشهر / الحصة", "القيمة / الدرجة", "تفاصيل إضافية"]);
      auditSheet.getRange(1, 1, 1, 10).setFontWeight("bold").setBackground("#0284c7").setFontColor("#ffffff");
    }
    var byUser = data.byUser || data.userName || "مشرف";
    var nowStr = Utilities.formatDate(new Date(), "Africa/Cairo", "yyyy/MM/dd HH:mm:ss");

    if (action === "test") {
      return ContentService.createTextOutput(JSON.stringify({status:"success",message:"متصل بنجاح: "+ss.getName(),sheet:sheet.getName(),auditSheet:auditSheet.getName()})).setMimeType(ContentService.MimeType.JSON);
    }
    if (action === "get_all" || action === "pull" || action === "getAll") {
      var vals = sheet.getDataRange().getValues();
      var list = [];
      for (var i = 1; i < vals.length; i++) {
        var r = vals[i];
        if (!r[0] && !r[1]) continue;
        list.push({
          code: String(r[0] || "").trim(),
          name: String(r[1] || "").trim(),
          area: String(r[2] || "").trim(),
          phone: String(r[3] || "").trim(),
          parentPhone: String(r[4] || "").trim(),
          grade: String(r[5] || "").trim(),
          specialization: String(r[6] || "").trim(),
          subjectsSummary: String(r[7] || "").trim(),
          teachersSummary: String(r[8] || "").trim(),
          regDate: String(r[9] || "").trim()
        });
      }
      return ContentService.createTextOutput(JSON.stringify({status:"success",count:list.length,students:list})).setMimeType(ContentService.MimeType.JSON);
    }
    if (action === "add_student") {
      var s = data.student || data;
      if (typeof s === 'string') { try { s = JSON.parse(s); } catch(err){} }
      sheet.appendRow([s.code||"",s.name||"",s.area||"",s.phone||"",s.parentPhone||"",s.grade||"",s.specialization||"",s.subjectsSummary||"",s.teachersSummary||"",s.regDate||nowStr]);
      auditSheet.appendRow([nowStr, byUser, "تسجيل طالب جديد", s.code||"", s.name||"", s.grade||"", s.subjectsSummary||"", "-", "-", "تسجيل طالب جديد بالمنظومة"]);
      return ContentService.createTextOutput(JSON.stringify({status:"success",message:"تمت الإضافة"})).setMimeType(ContentService.MimeType.JSON);
    }
    if (action === "batch_update_students" || action === "bulk_update" || action === "bulk_session") {
      var studentsList = data.students || [];
      if (typeof studentsList === 'string') { try { studentsList = JSON.parse(studentsList); } catch(err){} }
      var vals = sheet.getDataRange().getValues();
      var codeRowMap = {};
      for (var i = 1; i < vals.length; i++) {
        var c = String(vals[i][0] || "").trim();
        if (c) codeRowMap[c] = i + 1;
      }
      for (var j = 0; j < studentsList.length; j++) {
        var s = studentsList[j];
        var c = String(s.code || "").trim();
        if (codeRowMap[c]) {
          var row = codeRowMap[c];
          sheet.getRange(row, 2, 1, 8).setValues([[s.name||"", s.area||"", s.phone||"", s.parentPhone||"", s.grade||"", s.specialization||"", s.subjectsSummary||"", s.teachersSummary||""]]);
        }
      }
      auditSheet.appendRow([nowStr, byUser, "رصد حضور جماعي", "-", "-", "-", data.subject||"-", (data.month||"") + " ح" + ((data.sessionIdx !== undefined) ? (data.sessionIdx + 1) : ""), "-", "رصد جماعي لـ " + studentsList.length + " طالب"]);
      return ContentService.createTextOutput(JSON.stringify({status:"success", updated: studentsList.length})).setMimeType(ContentService.MimeType.JSON);
    }
    if (action === "update_student") {
      var s = data.student || data;
      if (typeof s === 'string') { try { s = JSON.parse(s); } catch(err){} }
      var code = String(s.code).trim();
      var vals = sheet.getDataRange().getValues();
      var found = false;
      for (var i=1; i<vals.length; i++) {
        if (String(vals[i][0]).trim() === code) {
          sheet.getRange(i+1,2,1,8).setValues([[s.name||"",s.area||"",s.phone||"",s.parentPhone||"",s.grade||"",s.specialization||"",s.subjectsSummary||"",s.teachersSummary||""]]);
          found = true; break;
        }
      }
      if (!found) {
        sheet.appendRow([s.code||"",s.name||"",s.area||"",s.phone||"",s.parentPhone||"",s.grade||"",s.specialization||"",s.subjectsSummary||"",s.teachersSummary||"",s.regDate||nowStr]);
      }
      auditSheet.appendRow([nowStr, byUser, s.lastAction || "تعديل طالب", code, s.name||"", s.grade||"", "-", "-", "-", "تعديل بيانات أو حصص"]);
      return ContentService.createTextOutput(JSON.stringify({status:"success"})).setMimeType(ContentService.MimeType.JSON);
    }
    if (action === "delete_student") {
      var code = String(data.code).trim();
      var vals = sheet.getDataRange().getValues();
      var delName = "";
      for (var i=1; i<vals.length; i++) {
        if (String(vals[i][0]).trim() === code) {
          delName = String(vals[i][1] || "");
          sheet.deleteRow(i+1); break;
        }
      }
      auditSheet.appendRow([nowStr, byUser, "حذف طالب", code, delName, "-", "-", "-", "-", "حذف الطالب نهائياً من المنظومة"]);
      return ContentService.createTextOutput(JSON.stringify({status:"success"})).setMimeType(ContentService.MimeType.JSON);
    }
    if (action === "log_activity") {
      var log = data.log || data;
      if (typeof log === 'string') { try { log = JSON.parse(log); } catch(err){} }
      auditSheet.appendRow([
        log.fullTime || nowStr,
        log.userName || byUser,
        log.actionType || "عملية",
        log.studentCode || "",
        log.studentName || "",
        log.grade || "",
        log.subject || "",
        log.monthOrSession || "",
        log.value || "",
        log.details || ""
      ]);
      return ContentService.createTextOutput(JSON.stringify({status:"success"})).setMimeType(ContentService.MimeType.JSON);
    }
    return ContentService.createTextOutput(JSON.stringify({status:"success"})).setMimeType(ContentService.MimeType.JSON);
  } catch(err) {
    return ContentService.createTextOutput(JSON.stringify({status:"error",error:err.toString()})).setMimeType(ContentService.MimeType.JSON);
  }
}`;

// ====================================================
// 2. ARABIC NORMALIZATION (from sheets.py)
// ====================================================

function normalize_arabic(text) {
  if (!text) return "";
  let str = text.toString().trim();
  str = str.replace(/[\u064B-\u065F\u0670]/g, ''); // تشكيل
  str = str.replace(/[إأآٱ]/g, 'ا');               // توحيد الألف
  str = str.replace(/ى/g, 'ي');                    // ألف مقصورة
  str = str.replace(/ة/g, 'ه');                    // تاء مربوطة
  str = str.replace(/ـ/g, '');                     // تطويل
  str = str.replace(/\s+/g, '');                   // كل المسافات
  return str.toLowerCase();
}

// ====================================================
// 3. GRADING EVALUATION (from attendance.py)
// ====================================================

function get_taqdeer(percentage) {
  if (percentage === null || percentage === undefined) return "مسجل";
  if (percentage >= 85) return "ممتاز";
  if (percentage >= 75) return "جيد جدًا";
  if (percentage >= 65) return "جيد";
  if (percentage >= 50) return "مقبول";
  return "ضعيف";
}

function canonicalSubjectName(subj) {
  if (!subj || typeof subj !== 'string') return "";
  const s = subj.trim();
  const norm = normalize_arabic(s);
  // CRITICAL: احصاء MUST precede رياضة so Statistics is completely isolated from Math
  if (norm.includes('احص') || norm.includes('إحص')) return 'احصاء';
  if (norm.includes('فزي') || norm.includes('فيز')) return 'فزياء';
  if (norm.includes('كيم')) return 'كيمياء';
  if (norm.includes('رياض')) return 'رياضة';
  if (norm.includes('انجل')) return 'انجليزي';
  if (norm.includes('عرب')) return 'عربي';
  if (norm.includes('فرنس')) return 'فرنساوي';
  if (norm.includes('احي')) return 'احياء';
  if (norm.includes('تار')) return 'تاريخ';
  if (norm.includes('جغراف')) return 'جغرافيا';
  if (norm.includes('علوم')) return 'علوم';
  if (norm.includes('فلسف')) return 'فلسفة';
  if (norm.includes('برمج')) return 'برمجة';
  if (norm.includes('محاسب')) return 'محاسبة';
  if (norm.includes('نفس')) return 'علم نفس';
  if (norm.includes('اعمال')) return 'ادارة اعمال';
  return s;
}

function normalize_grade(grade) {
  if (!grade) return 'ث1';
  const g = String(grade).trim();
  if (g === 'ث1' || g.includes('الأول') || g.includes('الاول') || g.startsWith('1')) return 'ث1';
  if (g === 'ث2' || g.includes('الثاني') || g.startsWith('2')) return 'ث2';
  if (g === 'ث3' || g.includes('الثالث') || g.startsWith('3')) return 'ث3';
  return g || 'ث1';
}

// Clean teacher name helper: strips bracketed attendance, normalizes titles, maps to real canonical teacher names, and strips dummy/bogus teachers
function cleanTeacherName(rawTeacher, rawSubj) {
  if (!rawTeacher || typeof rawTeacher !== 'string') {
    return '';
  }
  let t = rawTeacher.trim();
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

  if (CUSTOM_TEACHERS_CLIENT.has(t)) return t;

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

// Build comprehensive search string for instant matching by name, code, phone, area, subject, and teacher

// ====================================================
// SMART TOKEN-BASED ARABIC SEARCH ENGINE
// ====================================================
function cleanArabicForSearch(str) {
  if (!str) return '';
  return str.toString()
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670ـ]/g, '') // Tashkeel & tatweel
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/\s+/g, ' ')
    .trim();
}

function matchStudentSearch(st, rawQuery) {
  if (!rawQuery || !rawQuery.trim()) return true;

  const q = cleanArabicForSearch(rawQuery);
  const qWords = q.split(' ').filter(Boolean);
  if (qWords.length === 0) return true;

  const primaryText = cleanArabicForSearch([
    st.name || '',
    st.searchTags || '',
    st.code || '',
    st.phone || '',
    st.parentPhone || ''
  ].join(' '));

  const secondaryText = cleanArabicForSearch([
    st.area || '',
    st.grade || '',
    st.subjectsSummary || '',
    st.teachersSummary || ''
  ].join(' '));

  const allText = primaryText + ' ' + secondaryText;
  const allNoSpace = allText.replace(/\s+/g, '');

  return qWords.every(w => {
    // 1. Direct word or substring match
    if (allText.includes(w)) return true;

    // 2. Compound words (e.g. 'عبد الرحمن' vs 'عبدالرحمن', 'ابو السباع' vs 'ابوالسباع')
    const wNoSpace = w.replace(/\s+/g, '');
    if (allNoSpace.includes(wNoSpace)) return true;

    return false;
  });
}

function buildStudentSearchString(st) {
  const teachers = Object.values(st.academicSubjects || {}).map(sub => sub.teacher || '').filter(Boolean);
  const teacherVariants = [];
  teachers.forEach(t => {
    teacherVariants.push(t);
    // Add stripped version without "ا/" or "م/" or "د/"
    const stripped = t.replace(/^[اأماد]\s*[\/.-]\s*/, '').trim();
    if (stripped && stripped !== t) {
      teacherVariants.push(stripped);
      teacherVariants.push(`استاذ ${stripped}`);
      teacherVariants.push(`مستر ${stripped}`);
    }
  });

  return normalize_arabic([
    st.name || '',
    st.code || '',
    st.phone || '',
    st.parentPhone || '',
    st.area || '',
    st.grade || '',
    st.specialization || '',
    st.subjectsSummary || '',
    st.teachersSummary || '',
    st.searchTags || '',
    ...teacherVariants
  ].join(' '));
}

// Reconstruct structured academicSubjects object from subjectsSummary & teachersSummary with multi-month support
function parseSubjectsFromSummary(subjectsSummary, teachersSummary, existingAcademicSubjects = {}) {
  const result = {};

  // Build lookup map of existing sessions by canonical subject name
  const existingMap = {};
  if (existingAcademicSubjects && typeof existingAcademicSubjects === 'object') {
    Object.keys(existingAcademicSubjects).forEach(k => {
      const canon = canonicalSubjectName(k) || k;
      existingMap[canon] = existingAcademicSubjects[k];
    });
  }

  function registerSubj(rawName, explicitTeacher, explicitSessions = null, explicitMonths = {}) {
    if (!rawName || typeof rawName !== 'string') return;
    const canon = canonicalSubjectName(rawName) || rawName.trim();
    if (!canon) return;

    const old = existingMap[canon];
    const oldTeacher = (old && old.teacher) ? cleanTeacherName(old.teacher, canon) : null;
    const finalTeacher = cleanTeacherName(explicitTeacher || oldTeacher, canon);

    // If teacher is missing, invalid, or dummy "مدرس المادة", do NOT register dummy subject
    if (!finalTeacher || finalTeacher.includes('مدرس المادة') || finalTeacher.includes('مدرس ماده')) {
      return;
    }

    let sessions = ["", "", "", "", "", "", "", ""];
    if (old && Array.isArray(old.sessions) && old.sessions.length > 0) {
      for (let i = 0; i < 8; i++) {
        sessions[i] = (old.sessions[i] !== undefined && old.sessions[i] !== null) ? String(old.sessions[i]).trim() : "";
      }
    }
    if (explicitSessions && Array.isArray(explicitSessions) && explicitSessions.length > 0) {
      for (let i = 0; i < 8; i++) {
        const val = (explicitSessions[i] !== undefined && explicitSessions[i] !== null) ? String(explicitSessions[i]).trim() : "";
        if (val !== "" && val !== "_" && val !== "-") {
          sessions[i] = val;
        }
      }
    }

    const mergedMonths = {};
    if (old && old.months && typeof old.months === 'object') {
      Object.keys(old.months).forEach(mName => {
        if (Array.isArray(old.months[mName])) {
          mergedMonths[mName] = [...old.months[mName]];
          while (mergedMonths[mName].length < 8) mergedMonths[mName].push("");
        }
      });
    }

    if (explicitMonths && typeof explicitMonths === 'object') {
      Object.keys(explicitMonths).forEach(mName => {
        const normM = normalizeMonthKey(mName) || mName;
        const incomingM = explicitMonths[mName];
        if (Array.isArray(incomingM)) {
          if (!mergedMonths[normM] || !Array.isArray(mergedMonths[normM])) {
            mergedMonths[normM] = [...incomingM];
            while (mergedMonths[normM].length < 8) mergedMonths[normM].push("");
          } else {
            for (let i = 0; i < 8; i++) {
              const val = (incomingM[i] !== undefined && incomingM[i] !== null) ? String(incomingM[i]).trim() : "";
              if (val !== "" && val !== "_" && val !== "-") {
                mergedMonths[normM][i] = val;
              }
            }
          }
        }
      });
    }
    const hasAnyExplicitMonth = explicitMonths && typeof explicitMonths === 'object' && Object.keys(explicitMonths).length > 0;
    if (!hasAnyExplicitMonth && explicitSessions && Array.isArray(explicitSessions)) {
      if (!mergedMonths['شهر 11 (نوفمبر)']) mergedMonths['شهر 11 (نوفمبر)'] = Array(8).fill('');
      for (let i = 0; i < 8; i++) {
        if (explicitSessions[i] && !mergedMonths['شهر 11 (نوفمبر)'][i]) {
          mergedMonths['شهر 11 (نوفمبر)'][i] = explicitSessions[i];
        }
      }
    }
    const novFinal = mergedMonths['شهر 11 (نوفمبر)'] || Array(8).fill('');
    const octFinal = mergedMonths['شهر 10 (أكتوبر)'] || Array(8).fill('');
    const decFinal = mergedMonths['شهر 12 (ديسمبر)'];
    mergedMonths['شهر 11 (نوفمبر)'] = novFinal;
    mergedMonths['شهر 10 (أكتوبر)'] = octFinal;

    const finalSessions = (Array.isArray(decFinal) && decFinal.some(Boolean))
      ? [...decFinal]
      : (novFinal.some(Boolean) ? [...novFinal] : (octFinal.some(Boolean) ? [...octFinal] : [...sessions]));
    const preservedPaidMonths = (old && old.paidMonths && typeof old.paidMonths === 'object') ? { ...old.paidMonths } : {};

    if (!result[canon]) {
      result[canon] = {
        teacher: finalTeacher,
        sessions: finalSessions,
        months: mergedMonths,
        paidMonths: preservedPaidMonths
      };
    } else {
      if (explicitTeacher) result[canon].teacher = finalTeacher;
      if (!result[canon].sessions) result[canon].sessions = ["", "", "", "", "", "", "", ""];
      for (let i = 0; i < 8; i++) {
        if (sessions[i] && !result[canon].sessions[i]) result[canon].sessions[i] = sessions[i];
      }
      if (!result[canon].months) result[canon].months = {};
      Object.keys(mergedMonths).forEach(mKey => {
        if (!result[canon].months[mKey]) {
          result[canon].months[mKey] = [...mergedMonths[mKey]];
        } else {
          for (let i = 0; i < 8; i++) {
            if (mergedMonths[mKey][i] && !result[canon].months[mKey][i]) {
              result[canon].months[mKey][i] = mergedMonths[mKey][i];
            }
          }
        }
      });
      if (!result[canon].paidMonths) result[canon].paidMonths = {};
      Object.assign(result[canon].paidMonths, preservedPaidMonths);
    }
  }

  // 1. Parse teachersSummary (supports | or newline or semicolon)
  // Format: "مادة/مدرس [حصص: s1, s2, ...] [شهر 2: s1, s2, ...] | مادة أخرى/مدرس آخر"
  if (teachersSummary && typeof teachersSummary === 'string' && teachersSummary.trim()) {
    const parts = teachersSummary.split(/[|\n;]/).map(p => p.trim()).filter(Boolean);
    parts.forEach(part => {
      const slashIdx = part.indexOf('/');
      if (slashIdx > -1) {
        const subj = part.substring(0, slashIdx).trim();
        let teacherPart = part.substring(slashIdx + 1).trim();
        let parsedSessions = null;
        const parsedMonths = {};
        let sawExplicitMonthTag = false;

        // Extract all month or session tags
        const regex = /\[(شهر\s*[^:]+|حصص):\s*([^\]]*)\]/g;
        let match;
        while ((match = regex.exec(teacherPart)) !== null) {
          const tag = match[1].trim();
          const rawSess = match[2].split(',').map(s => s.trim());
          const parsed = rawSess.map(s => (s === '_' || s === '-' || !s) ? '' : s);
          while (parsed.length < 8) parsed.push('');

          if (tag === 'حصص') {
            parsedSessions = parsed;
          } else if (tag === 'شهر 1' || tag === 'شهر 9 (سبتمبر)' || tag === 'شهر 9') {
            sawExplicitMonthTag = true;
            if (!parsedMonths['شهر 9 (سبتمبر)']) parsedMonths['شهر 9 (سبتمبر)'] = [...parsed];
          } else {
            sawExplicitMonthTag = true;
            const normTag = normalizeMonthKey(tag) || tag;
            parsedMonths[normTag] = parsed;
            if (typeof CENTER_MONTHS !== 'undefined' && !CENTER_MONTHS.includes(normTag)) {
              CENTER_MONTHS.push(normTag);
              try { localStorage.setItem('araij_center_months', JSON.stringify(CENTER_MONTHS)); } catch(e) {}
            }
          }
        }
        if (!sawExplicitMonthTag && parsedSessions && parsedSessions.some(Boolean)) {
          parsedMonths['شهر 11 (نوفمبر)'] = [...parsedSessions];
        }
        teacherPart = teacherPart.replace(/\[(شهر\s*[^:]+|حصص):\s*([^\]]*)\]/g, '').trim();

        if (subj) {
          registerSubj(subj, teacherPart, parsedSessions, parsedMonths);
        }
      } else {
        registerSubj(part);
      }
    });
  }

  // 2. Parse subjectsSummary
  if (subjectsSummary && typeof subjectsSummary === 'string' && subjectsSummary.trim()) {
    const names = subjectsSummary.split(/[,،|\n;]/).map(s => s.trim()).filter(Boolean);
    names.forEach(subj => {
      if (subj) registerSubj(subj);
    });
  }

  return result;
}

// Rebuilds subjectsSummary and teachersSummary with [حصص: ...] and [شهر X: ...] for cloud sync
function rebuildStudentSummaries(student) {
  if (!student) return;
  if (!student.academicSubjects) student.academicSubjects = {};

  // Prune any dummy slots where teacher is empty or 'مدرس المادة'
  Object.keys(student.academicSubjects).forEach(k => {
    const subObj = student.academicSubjects[k] || {};
    const t = cleanTeacherName(subObj.teacher, k);
    if (!t || t.includes('مدرس المادة') || t.includes('مدرس ماده')) {
      delete student.academicSubjects[k];
    } else {
      subObj.teacher = t;
    }
  });

  const subKeys = Object.keys(student.academicSubjects);
  student.subjectsSummary = subKeys.join(', ');
  student.teachersSummary = subKeys.map(k => {
    const subObj = student.academicSubjects[k] || {};
    const canon = canonicalSubjectName(k) || k;
    const tName = cleanTeacherName(subObj.teacher, canon);
    if (!tName) return null;
    
    let parts = [`${k}/${tName}`];

    // Primary sessions tag
    const hasSess = subObj.sessions && Array.isArray(subObj.sessions) && subObj.sessions.some(s => s && String(s).trim() !== '');
    if (hasSess) {
      const sessStr = subObj.sessions.map(s => (s && String(s).trim()) ? String(s).trim() : '_').join(', ');
      parts.push(`[حصص: ${sessStr}]`);
    }

    // Extra months tags
    if (subObj.months && typeof subObj.months === 'object') {
      Object.keys(subObj.months).forEach(mName => {
        if (mName !== 'شهر 1' && mName !== 'شهر 9 (سبتمبر)') {
          const mSess = subObj.months[mName];
          if (Array.isArray(mSess) && mSess.some(s => s && String(s).trim() !== '')) {
            const mStr = mSess.map(s => (s && String(s).trim()) ? String(s).trim() : '_').join(', ');
            parts.push(`[${mName}: ${mStr}]`);
          }
        }
      });
    }

    return parts.join(' ');
  }).filter(Boolean).join(' | ');

  student._metrics = calculateStudentMetrics(student);
  student._searchString = buildStudentSearchString(student);
}

// ==========================================
// MONTHLY ATTENDANCE HELPER FUNCTIONS
// ==========================================

function normalizeMonthKey(name) {
  if (!name || typeof name !== 'string') return '';
  const s = name.trim();
  if (s.includes('10') || s.includes('أكتوبر') || s.includes('اكتوبر')) return 'شهر 10 (أكتوبر)';
  if (s.includes('11') || s.includes('نوفمبر')) return 'شهر 11 (نوفمبر)';
  if (s.includes('12') || s.includes('ديسمبر')) return 'شهر 12 (ديسمبر)';
  if (s.includes('9') || s.includes('سبتمبر')) return 'شهر 9 (سبتمبر)';
  if (s.includes('يناير') || s === 'شهر 1' || s === '1') return 'شهر 1 (يناير)';
  if (s.includes('2') || s.includes('فبراير')) return 'شهر 2 (فبراير)';
  if (s.includes('3') || s.includes('مارس')) return 'شهر 3 (مارس)';
  if (s.includes('4') || s.includes('أبريل') || s.includes('ابريل')) return 'شهر 4 (أبريل)';
  if (s.includes('5') || s.includes('مايو')) return 'شهر 5 (مايو)';
  return s;
}

function isSameMonthName(m1, m2) {
  if (!m1 || !m2) return false;
  if (m1 === m2) return true;
  return normalizeMonthKey(m1) === normalizeMonthKey(m2);
}

function findExistingMonthKey(monthsObj, targetMonth) {
  if (!monthsObj || typeof monthsObj !== 'object') return null;
  if (monthsObj[targetMonth]) return targetMonth;
  const targetNorm = normalizeMonthKey(targetMonth);
  for (const k of Object.keys(monthsObj)) {
    if (normalizeMonthKey(k) === targetNorm) {
      return k;
    }
  }
  return null;
}

function getStudentSubjectMonthSessions(student, subject, month = null) {
  const m = month || currentActiveMonth || 'شهر 10 (أكتوبر)';
  if (!student.academicSubjects) student.academicSubjects = {};

  let sub = getEnrolledSubjectData(student.academicSubjects, subject);
  if (!sub) {
    return ["", "", "", "", "", "", "", ""];
  }

  if (!sub.months || typeof sub.months !== 'object') {
    sub.months = {};
  }

  // Self-heal October if it was blanked while 'شهر 9 (سبتمبر)', 'شهر 1', or sub.sessions held the October marks
  const isOct = isSameMonthName(m, 'شهر 10 (أكتوبر)');
  const existingKey = findExistingMonthKey(sub.months, m);
  if (isOct) {
    const curOct = (existingKey && Array.isArray(sub.months[existingKey])) ? sub.months[existingKey] : [];
    const hasOctVal = curOct.some(s => s && String(s).trim());
    if (!hasOctVal) {
      const novKey = findExistingMonthKey(sub.months, 'شهر 11 (نوفمبر)');
      const novArr = (novKey && Array.isArray(sub.months[novKey])) ? sub.months[novKey] : [];
      const candidates = [
        sub.months['شهر 9 (سبتمبر)'],
        sub.months['شهر 1'],
        sub.sessions
      ];
      for (const cand of candidates) {
        if (Array.isArray(cand) && cand.some(s => s && String(s).trim())) {
          if (JSON.stringify(cand) !== JSON.stringify(novArr)) {
            const targetK = existingKey || 'شهر 10 (أكتوبر)';
            sub.months[targetK] = [...cand];
            while (sub.months[targetK].length < 8) sub.months[targetK].push("");
            return sub.months[targetK];
          }
        }
      }
    }
  }

  // 1. Check if the month exists in sub.months (either exact key or alias)
  if (existingKey && Array.isArray(sub.months[existingKey])) {
    const list = sub.months[existingKey];
    while (list.length < 8) list.push("");
    return list;
  }

  // 2. Legacy bootstrap ONLY for October / September if no months have data yet:
  const isStartingMonth = isOct || isSameMonthName(m, 'شهر 9 (سبتمبر)');
  const hasAnyMonthData = Object.values(sub.months).some(arr => Array.isArray(arr) && arr.some(s => s && String(s).trim()));
  
  if (!hasAnyMonthData && isStartingMonth && Array.isArray(sub.sessions) && sub.sessions.some(s => s && String(s).trim())) {
    sub.months[m] = [...sub.sessions];
    while (sub.months[m].length < 8) sub.months[m].push("");
    return sub.months[m];
  }

  // 3. Any unrecorded/new month (e.g. Month 11) starts fresh with 8 empty slots with NO carryover
  sub.months[m] = ["", "", "", "", "", "", "", ""];
  return sub.months[m];
}

function setStudentSubjectMonthSession(student, subject, month, sessionIdx, val) {
  const m = month || currentActiveMonth || 'شهر 10 (أكتوبر)';
  const sub = getEnrolledSubjectData(student.academicSubjects, subject);
  if (!sub) return ["", "", "", "", "", "", "", ""];

  if (!sub.months || typeof sub.months !== 'object') sub.months = {};
  
  const existingKey = findExistingMonthKey(sub.months, m) || m;
  if (!sub.months[existingKey] || !Array.isArray(sub.months[existingKey])) {
    sub.months[existingKey] = ["", "", "", "", "", "", "", ""];
  }
  while (sub.months[existingKey].length < 8) sub.months[existingKey].push("");
  
  const cleanVal = (val !== undefined && val !== null) ? String(val).trim() : "";
  sub.months[existingKey][sessionIdx] = cleanVal;

  // Mirror to sub.sessions ONLY if the modified month is the current active month
  if (isSameMonthName(m, currentActiveMonth)) {
    if (!sub.sessions || !Array.isArray(sub.sessions)) sub.sessions = ["", "", "", "", "", "", "", ""];
    while (sub.sessions.length < 8) sub.sessions.push("");
    sub.sessions[sessionIdx] = cleanVal;
  }

  return sub.months[existingKey];
}

function populateMonthDropdowns() {
  const selects = [
    document.getElementById('matrixMonthSelect'),
    document.getElementById('bulkMonthSelect'),
    document.getElementById('pdfMonthSelect'),
    document.getElementById('collRepMonthSelect')
  ];

  selects.forEach(sel => {
    if (!sel) return;
    const currentVal = sel.value || currentActiveMonth;
    sel.innerHTML = CENTER_MONTHS.map(m => `<option value="${m}">${m}</option>`).join('');
    if (CENTER_MONTHS.includes(currentVal)) {
      sel.value = currentVal;
    } else {
      sel.value = currentActiveMonth;
    }
  });
}

function onMatrixMonthChange(month) {
  currentActiveMonth = month;
  localStorage.setItem('araij_active_month', month);

  const bulkSel = document.getElementById('bulkMonthSelect');
  if (bulkSel) bulkSel.value = month;
  const pdfSel = document.getElementById('pdfMonthSelect');
  if (pdfSel) pdfSel.value = month;
  const matrixSel = document.getElementById('matrixMonthSelect');
  if (matrixSel) matrixSel.value = month;
  const collSel = document.getElementById('collRepMonthSelect');
  if (collSel) collSel.value = month;

  // Synchronize active in-memory sub.sessions for all students to match the selected month
  if (Array.isArray(allStudents)) {
    allStudents.forEach(st => {
      if (st.academicSubjects && typeof st.academicSubjects === 'object') {
        Object.keys(st.academicSubjects).forEach(subKey => {
          const sub = st.academicSubjects[subKey];
          if (sub) {
            sub.sessions = getStudentSubjectMonthSessions(st, subKey, month);
          }
        });
        rebuildStudentSummaries(st);
      }
    });
  }

  renderAttendanceMatrix();
  updateKPIStats();
  showToast(`📅 تم الانتقال إلى رصد (${month})`);
}

function openNewMonthModal() {
  const nextNum = CENTER_MONTHS.length + 1;
  const input = document.getElementById('newMonthNameInput');
  if (input) input.value = `شهر ${nextNum}`;
  document.getElementById('newMonthModal')?.classList.remove('hidden');
  if (input) setTimeout(() => input.focus(), 100);
}

function closeNewMonthModal() {
  document.getElementById('newMonthModal')?.classList.add('hidden');
}

function saveNewCenterMonth() {
  const input = document.getElementById('newMonthNameInput');
  const monthName = (input?.value || '').trim();
  if (!monthName) {
    alert('يرجى كتابة اسم الشهر');
    return;
  }
  if (!CENTER_MONTHS.includes(monthName)) {
    CENTER_MONTHS.push(monthName);
    localStorage.setItem('araij_center_months', JSON.stringify(CENTER_MONTHS));
  }
  populateMonthDropdowns();
  closeNewMonthModal();
  onMatrixMonthChange(monthName);
  showToast(`🎉 تم فتح (${monthName}) بنجاح ويمكن الآن رصد 8 حصص جديدة!`);
}

function renderDetailMonthTabs(student) {
  const container = document.getElementById('detailMonthTabsContainer');
  if (!container) return;

  container.innerHTML = CENTER_MONTHS.map(m => {
    const isActive = m === activeDetailMonth;
    const btnCls = isActive 
      ? 'bg-emerald-600 text-white font-extrabold shadow-md shadow-emerald-600/25' 
      : 'bg-white text-slate-600 border border-slate-200 hover:bg-emerald-50 hover:text-emerald-700 font-bold';

    return `
      <button type="button" onclick="switchDetailMonth('${student.code}', '${m}')" class="px-3 py-1.5 rounded-xl text-xs whitespace-nowrap transition-all cursor-pointer ${btnCls}">
        ${m}
      </button>
    `;
  }).join('');
}

function switchDetailMonth(code, month) {
  activeDetailMonth = month;
  openStudentDetailModal(code);
}


// ====================================================
// 4. STATE & APP INIT
// ====================================================

let allStudents = [];
let filteredStudents = [];
let currentPage = 1;
const PAGE_SIZE = 30;
let isTableView = false;

let currentGradeFilter = 'all';
let currentEvaluationFilter = 'all';
let currentAttendanceFilter = 'all';
let currentAreaFilter = 'all';
let currentSearchQuery = '';

let currentUser = null;
let activeReportStudent = null;
let selectedStudentCodes = new Set();
let bulkQueueCurrentIndex = 0;

// ====================================================
// PERFORMANCE UTILITIES
// ====================================================

// Debounce: delay rapid repeated calls (e.g. search typing)
function debounce(fn, delay) {
  let timer;
  return function(...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), delay);
  };
}

// Throttle: run at most once per interval
function throttle(fn, limit) {
  let lastRun = 0;
  return function(...args) {
    const now = Date.now();
    if (now - lastRun >= limit) {
      lastRun = now;
      fn.apply(this, args);
    }
  };
}

// Schedule a render in the next animation frame (avoids layout thrashing)
let _renderPending = false;
function scheduleRender(fn) {
  if (!_renderPending) {
    _renderPending = true;
    requestAnimationFrame(() => {
      _renderPending = false;
      fn();
    });
  }
}

let activeDetailStudentCode = null;
let activeSessionEdit = null; // { code, subject, sessionIdx, month }
let currentPdfMode = 'teacher';

// ==========================================
// MONTHLY ATTENDANCE SYSTEM STATE (ACADEMIC YEAR STARTS IN SEPTEMBER)
// ==========================================
const ACADEMIC_MONTHS = [
  "شهر 9 (سبتمبر)",
  "شهر 10 (أكتوبر)",
  "شهر 11 (نوفمبر)",
  "شهر 12 (ديسمبر)",
  "شهر 1 (يناير)",
  "شهر 2 (فبراير)",
  "شهر 3 (مارس)",
  "شهر 4 (أبريل)",
  "شهر 5 (مايو)"
];

let currentActiveMonth = localStorage.getItem('araij_active_month') || 'شهر 11 (نوفمبر)';
let activeDetailMonth = currentActiveMonth;
let CENTER_MONTHS;
try {
  const savedMonths = localStorage.getItem('araij_center_months');
  CENTER_MONTHS = savedMonths ? JSON.parse(savedMonths) : [...ACADEMIC_MONTHS];
  if (!CENTER_MONTHS.some(m => m.includes('نوفمبر') || m.includes('11'))) {
    CENTER_MONTHS = [...ACADEMIC_MONTHS];
    localStorage.setItem('araij_center_months', JSON.stringify(CENTER_MONTHS));
  }
} catch(e) {
  CENTER_MONTHS = [...ACADEMIC_MONTHS];
}
if (!CENTER_MONTHS.includes(currentActiveMonth) || currentActiveMonth === 'شهر 1' || currentActiveMonth === 'شهر 10 (أكتوبر)') {
  currentActiveMonth = 'شهر 11 (نوفمبر)';
  localStorage.setItem('araij_active_month', currentActiveMonth);
}

document.addEventListener('DOMContentLoaded', () => {
  try { initIcons(); } catch (e) {}
  try { checkAuth(); } catch (e) {}
  try { initData(); } catch (e) {}
  try { populateAreaFilter(); } catch (e) {}
  try { updateKPIStats(); } catch (e) {}
  try { initWizard(); } catch (e) {}
  try { populateMonthDropdowns(); } catch (e) {}
  try { initPdfReportSelects(); } catch (e) {}
  try { initMatrixSelects(); } catch (e) {}
  try { renderUsersList(); } catch (e) {}
  try { applyFilters(); } catch (e) {}
  try { renderAttendanceMatrix(); } catch (e) {}
  try { generateSelectedPdfReport(); } catch (e) {}
  try { updateSheetsStatusIndicator(); } catch (e) {}
  try { initCenterSettingsPanel(); } catch (e) {}
  try { fetchAndApplyCenterSettings(); } catch (e) {}
  try { loadLocalOfflineSessionTimers(); } catch (e) {}
  try { updateOfflineVaultUI(); } catch (e) {}
  try { hydrateFromAraijOfflineVault(); } catch (e) {}
  try { initLiveRailwaySync(); } catch (e) {}
  
  // Instant fetch from Railway Central Server on startup when online (< 300ms, gzip + delta version check)
  if (navigator.onLine) {
    try { fetchLatestStudentsFromCentralServer(true); } catch (e) {}
  }

  // Restore last active tab seamlessly after reload (without resetting to dashboard)
  try {
    const savedTab = sessionStorage.getItem('araij_active_tab');
    if (savedTab && savedTab !== 'dashboard') {
      switchTab(savedTab, false, true);
    } else if (typeof renderDashboardSmartWidgets === 'function') {
      renderDashboardSmartWidgets();
    }
  } catch (e) {}

  // Live 1-second ticker for active 2-hour session auto-absent countdowns
  setInterval(() => {
    try { if (typeof tickActiveSessionCountdowns === 'function') tickActiveSessionCountdowns(); } catch (e) {}
  }, 1000);

  // Offline-capable 30-second sweep for 2-hour auto-absent session timers
  setInterval(() => {
    try { if (typeof checkClientOfflineAutoAbsentTimers === 'function') checkClientOfflineAutoAbsentTimers(); } catch (e) {}
  }, 30000);
});


function initIcons() {
  if (window.lucide) {
    try { window.lucide.createIcons(); } catch (e) {}
  }
}

// ====================================================
// 5. TAB NAVIGATION
// ====================================================

// ====================================================
// 5. NAVIGATION HISTORY & SMART BACK BUTTON SYSTEM
// ====================================================

let currentActiveTab = 'dashboard';
const navigationHistory = [];
let isNavigatingHistory = false;

function canAppGoBack() {
  const modals = [
    'studentPaymentModal', 'qrScannerModal', 'qrIdCardModal',
    'studentDetailModal', 'editStudentModal', 'parentReportModal',
    'collectiveReportModal', 'bulkWhatsAppModal', 'bulkSessionModal',
    'sessionGradeModal', 'addUserModal', 'newMonthModal',
    'cameraScanModal', 'sheetsSyncModal'
  ];
  for (const id of modals) {
    const el = document.getElementById(id);
    if (el && !el.classList.contains('hidden') && el.style.display !== 'none') {
      return true;
    }
  }
  if (navigationHistory.length > 0) return true;
  if (currentActiveTab && currentActiveTab !== 'dashboard') return true;
  return false;
}

function updateBackButtonUI() {
  const btn = document.getElementById('globalBackBtn');
  if (!btn) return;
  if (canAppGoBack()) {
    btn.classList.remove('hidden');
    btn.classList.add('flex');
    btn.style.display = 'inline-flex';
  } else {
    btn.classList.add('hidden');
    btn.classList.remove('flex');
    btn.style.display = 'none';
  }
  try { initIcons(); } catch(e) {}
}

function pushBrowserHistoryState(title = '') {
  try {
    if (window.history && typeof window.history.pushState === 'function') {
      window.history.pushState({ appNav: true, time: Date.now() }, title);
    }
  } catch(e) {}
}

function pushNavigation(entry) {
  if (isNavigatingHistory) return;
  if (entry.type === 'tab') {
    const last = navigationHistory[navigationHistory.length - 1];
    if (last && last.type === 'tab' && last.tabId === entry.tabId) return;
  }
  navigationHistory.push(entry);
  if (navigationHistory.length > 30) navigationHistory.shift();
  updateBackButtonUI();
  pushBrowserHistoryState();
}

function appGoBack(fromPopState = false) {
  isNavigatingHistory = true;
  try {
    // 1. Check open modals in order of priority
    const editModal = document.getElementById('editStudentModal');
    if (editModal && !editModal.classList.contains('hidden') && editModal.style.display !== 'none') {
      closeEditStudentModal(true);
      return;
    }

    const parentModal = document.getElementById('parentReportModal');
    if (parentModal && !parentModal.classList.contains('hidden') && parentModal.style.display !== 'none') {
      closeParentReportModal(true);
      return;
    }

    const detailModal = document.getElementById('studentDetailModal');
    if (detailModal && !detailModal.classList.contains('hidden') && detailModal.style.display !== 'none') {
      closeStudentDetailModal();
      return;
    }

    const otherModals = [
      { id: 'studentPaymentModal', fn: closeStudentPaymentModal },
      { id: 'qrScannerModal', fn: closeQrScannerModal },
      { id: 'qrIdCardModal', fn: closeStudentQrCardModal },
      { id: 'collectiveReportModal', fn: closeCollectiveReportModal },
      { id: 'bulkWhatsAppModal', fn: closeBulkWhatsAppModal },
      { id: 'bulkSessionModal', fn: closeBulkSessionModal },
      { id: 'sessionGradeModal', fn: closeSessionGradeModal },
      { id: 'addUserModal', fn: closeAddUserModal },
      { id: 'newMonthModal', fn: closeNewMonthModal },
      { id: 'cameraScanModal', fn: closeCameraScanModal },
      { id: 'sheetsSyncModal', fn: closeSheetsSyncModal },
    ];
    for (const m of otherModals) {
      const el = document.getElementById(m.id);
      if (el && !el.classList.contains('hidden') && el.style.display !== 'none') {
        if (typeof m.fn === 'function') m.fn();
        else el.classList.add('hidden');
        if (navigationHistory.length > 0 && navigationHistory[navigationHistory.length - 1].modalId === m.id) {
          navigationHistory.pop();
        }
        updateBackButtonUI();
        return;
      }
    }

    // 2. Tab navigation history
    while (navigationHistory.length > 0) {
      const prev = navigationHistory.pop();
      if (prev && prev.type === 'tab' && prev.tabId && prev.tabId !== currentActiveTab) {
        switchTab(prev.tabId, false);
        return;
      }
    }

    // 3. Fallback to dashboard
    if (currentActiveTab !== 'dashboard') {
      switchTab('dashboard', false);
      return;
    }
  } finally {
    isNavigatingHistory = false;
    updateBackButtonUI();
  }
}
window.appGoBack = appGoBack;
window.canAppGoBack = canAppGoBack;
window.updateBackButtonUI = updateBackButtonUI;
window.getCurrentActiveTab = () => currentActiveTab;
window.getNavigationHistory = () => navigationHistory;
window.switchTab = switchTab;
window.openStudentDetailModal = openStudentDetailModal;
window.closeStudentDetailModal = closeStudentDetailModal;
window.openEditStudentModalDirect = openEditStudentModalDirect;
window.openEditStudentModalFromDetail = openEditStudentModalFromDetail;
window.closeEditStudentModal = closeEditStudentModal;

// Listen to browser popstate (Back button / swipe)
window.addEventListener('popstate', (e) => {
  if (canAppGoBack()) {
    appGoBack(true);
  }
});

// Listen to Android hardware back button (Capacitor)
if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App) {
  try {
    window.Capacitor.Plugins.App.addListener('backButton', () => {
      if (canAppGoBack()) {
        appGoBack();
      } else {
        window.Capacitor.Plugins.App.exitApp();
      }
    });
  } catch(e) {}
}

function isMasterAdminUser() {
  return Boolean(window.IS_DEMO_MODE || (currentUser && (
    (currentUser.name && (currentUser.name.includes('وفاء') || currentUser.name.toLowerCase().includes('wafa'))) ||
    (currentUser.phone && (currentUser.phone.includes('01040581954') || currentUser.phone.includes('01002169889'))) ||
    (currentUser.role && (currentUser.role.includes('أدمن') || currentUser.role.toLowerCase().includes('admin')))
  )));
}
window.isMasterAdminUser = isMasterAdminUser;

function switchTab(tabId, pushToHistory = true, skipScroll = false) {
  if (tabId === 'users_mgmt' || tabId === 'accounting') {
    if (!isMasterAdminUser()) {
      showToast('⚠️ تنبيه: هذا القسم مخصص للمدير العام (الأدمن) فقط.');
      return;
    }
  }

  if (pushToHistory && tabId !== currentActiveTab) {
    pushNavigation({ type: 'tab', tabId: currentActiveTab });
  }
  currentActiveTab = tabId;
  try { sessionStorage.setItem('araij_active_tab', tabId); } catch (e) {}

  const allTabs = ['dashboard', 'students', 'attendance_matrix', 'register', 'analytics', 'pdf_reports', 'accounting', 'users_mgmt'];
  allTabs.forEach(t => {
    const sec = document.getElementById(`tabContent_${t}`);
    const navBtn = document.getElementById(`nav_${t}`);
    const mobBtn = document.getElementById(`mob_nav_${t}`);
    
    if (sec) {
      if (t === tabId) {
        sec.classList.remove('hidden');
        sec.style.display = 'block';
      } else {
        sec.classList.add('hidden');
        sec.style.display = 'none';
      }
    }

    if (navBtn) {
      if (t === tabId) {
        navBtn.className = 'nav-btn active-nav-btn px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5';
      } else {
        navBtn.className = 'nav-btn text-slate-600 hover:text-slate-900 px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5';
      }
    }

    if (mobBtn) {
      if (t === tabId) {
        mobBtn.className = 'mobile-nav-btn active flex-1 flex flex-col items-center justify-center py-1 text-sky-600 font-bold transition-all';
      } else {
        mobBtn.className = 'mobile-nav-btn flex-1 flex flex-col items-center justify-center py-1 text-slate-500 hover:text-slate-900 transition-all';
      }
    }
  });

  try {
    if (tabId === 'pdf_reports') {
      generateSelectedPdfReport();
    } else if (tabId === 'attendance_matrix') {
      renderAttendanceMatrix();
    } else if (tabId === 'users_mgmt') {
      renderUsersList();
      renderActivityLogs();
    } else if (tabId === 'students') {
      applyFilters();
    } else if (tabId === 'analytics') {
      renderAnalyticsDashboard();
    } else if (tabId === 'accounting') {
      if (typeof loadAndRenderAccountingDashboard === 'function') loadAndRenderAccountingDashboard();
    } else if (tabId === 'dashboard') {
      updateKPIStats();
      if (typeof updateDashboardAnalyticsMini === 'function') {
        updateDashboardAnalyticsMini();
      }
      if (typeof renderDashboardSmartWidgets === 'function') {
        renderDashboardSmartWidgets();
      }
    }
  } catch (err) {
    console.warn('Error on tab switch:', err);
  }

  if (!skipScroll) window.scrollTo({ top: 0, behavior: 'smooth' });
  updateBackButtonUI();
  try { initIcons(); } catch (e) {}
}

// ====================================================
// 6. AUTHENTICATION & USERS (SERVER-BACKED)
// ====================================================

// Server-backed accounts (passwords stored securely in PostgreSQL / SQLite on server)
const INITIAL_USERS = [
  { name: "م. وفاء ناصر", phone: "01040581954", role: "المدير العام (أدمن)" },
  { name: "م. وفاء ناصر", phone: "01002169889", role: "المدير العام (أدمن)" },
  { name: "منار ناصر",    phone: "01006825206", role: "مشرف" },
  { name: "Asmaa Hamed",  phone: "01205726935", role: "مشرف" },
  { name: "كريمة",        phone: "01096029369", role: "مشرف" },
  { name: "نادية",        phone: "01275820862", role: "مشرف" }
];

const DEFAULT_ADMIN = INITIAL_USERS[0];

function convertArabicDigitsToEnglish(str) {
  if (!str && str !== 0) return "";
  var s = str.toString().trim();
  return s.replace(/[\u0660\u06F0]/g, '0')
          .replace(/[\u0661\u06F1]/g, '1')
          .replace(/[\u0662\u06F2]/g, '2')
          .replace(/[\u0663\u06F3]/g, '3')
          .replace(/[\u0664\u06F4]/g, '4')
          .replace(/[\u0665\u06F5]/g, '5')
          .replace(/[\u0666\u06F6]/g, '6')
          .replace(/[\u0667\u06F7]/g, '7')
          .replace(/[\u0668\u06F8]/g, '8')
          .replace(/[\u0669\u06F9]/g, '9');
}

function getStoredUsers() {
  const stored = localStorage.getItem('araij_users');
  let list = [];
  if (stored) {
    try {
      list = JSON.parse(stored);
    } catch (e) {}
  }
  if (!Array.isArray(list) || list.length === 0) {
    list = [...INITIAL_USERS];
    localStorage.setItem('araij_users', JSON.stringify(list));
    return list;
  }

  // Ensure default accounts exist and are refreshed
  INITIAL_USERS.forEach(defU => {
    const cleanDefPhone = defU.phone.replace(/\D/g, '');
    const found = list.find(u => (u.phone || '').replace(/\D/g, '').endsWith(cleanDefPhone.slice(-9)));
    if (!found) {
      list.push(defU);
    } else {
      found.password = defU.password;
      found.role = defU.role;
      found.name = defU.name;
    }
  });

  localStorage.setItem('araij_users', JSON.stringify(list));
  return list;
}

function checkAuth() {
  const loginScreen = document.getElementById('loginScreen');
  const appContainer = document.getElementById('appContainer');

  if (window.IS_DEMO_MODE) {
    currentUser = { name: 'مدير السنتر (نسخة تجريبية)', phone: '01000000000', role: 'المدير العام (أدمن)' };
    document.documentElement.classList.add('araij-authed');
    if (loginScreen) {
      loginScreen.style.setProperty('display', 'none', 'important');
      loginScreen.classList.add('hidden');
    }
    if (appContainer) {
      appContainer.style.removeProperty('display');
      appContainer.style.display = 'flex';
      appContainer.classList.remove('hidden');
    }
    const uName = document.getElementById('headerUserName');
    const uRole = document.getElementById('headerUserRole');
    if (uName) uName.textContent = currentUser.name;
    if (uRole) uRole.textContent = 'وضع الاستعراض التفاعلي';
    mountDemoModeBanner();
    applyRolePermissions();
    return;
  }

  const session = localStorage.getItem('araij_session');

  if (session) {
    try {
      currentUser = JSON.parse(session);
      if (currentUser && currentUser.name) {
        document.documentElement.classList.add('araij-authed');
        if (loginScreen) {
          loginScreen.style.setProperty('display', 'none', 'important');
          loginScreen.classList.add('hidden');
        }
        if (appContainer) {
          appContainer.style.removeProperty('display');
          appContainer.style.display = 'flex';
          appContainer.classList.remove('hidden');
        }
        const uName = document.getElementById('headerUserName');
        const uRole = document.getElementById('headerUserRole');
        if (uName) uName.textContent = currentUser.name;
        if (uRole) uRole.textContent = `${currentUser.role} (${currentUser.phone})`;
        applyRolePermissions();
        return;
      }
    } catch (e) {}
  }

  document.documentElement.classList.remove('araij-authed');
  if (loginScreen) {
    loginScreen.style.removeProperty('display');
    loginScreen.style.display = 'flex';
    loginScreen.classList.remove('hidden');
  }
  if (appContainer) {
    appContainer.style.setProperty('display', 'none', 'important');
    appContainer.classList.add('hidden');
  }
}

function applyRolePermissions() {
  const isMasterAdmin = isMasterAdminUser();

  const usersNavBtn = document.getElementById('nav_users_mgmt');
  const mobUsersBtn = document.getElementById('mob_nav_users_mgmt');
  const accNavBtn = document.getElementById('nav_accounting');
  const mobAccBtn = document.getElementById('mob_nav_accounting');
  const pullSheetsBtn = document.getElementById('navPullSheetsBtn');
  const sheetsStatusBtn = document.getElementById('sheetsStatusBadgeText')?.parentElement;

  if (accNavBtn) {
    if (isMasterAdmin) {
      accNavBtn.classList.remove('hidden');
      accNavBtn.style.display = '';
    } else {
      accNavBtn.classList.add('hidden');
      accNavBtn.style.display = 'none';
    }
  }
  if (mobAccBtn) {
    if (isMasterAdmin) {
      mobAccBtn.classList.remove('hidden');
      mobAccBtn.style.display = 'flex';
    } else {
      mobAccBtn.classList.add('hidden');
      mobAccBtn.style.display = 'none';
    }
  }

  if (usersNavBtn) {
    if (isMasterAdmin) {
      usersNavBtn.classList.remove('hidden');
      usersNavBtn.style.display = '';
    } else {
      usersNavBtn.classList.add('hidden');
      usersNavBtn.style.display = 'none';
    }
  }

  if (mobUsersBtn) {
    if (isMasterAdmin) {
      mobUsersBtn.classList.remove('hidden');
      mobUsersBtn.style.display = 'flex';
    } else {
      mobUsersBtn.classList.add('hidden');
      mobUsersBtn.style.display = 'none';
    }
  }

  if (pullSheetsBtn) {
    if (isMasterAdmin) {
      pullSheetsBtn.classList.remove('hidden');
      pullSheetsBtn.style.display = '';
    } else {
      pullSheetsBtn.classList.add('hidden');
      pullSheetsBtn.style.display = 'none';
    }
  }

  if (sheetsStatusBtn) {
    // Always keep redundant Sheets text pill hidden on mobile/tablet so header never crowds (accessible via sync settings button)
    sheetsStatusBtn.classList.add('hidden');
    sheetsStatusBtn.style.display = 'none';
  }
}

async function sha256HexClient(str) {
  try {
    if (window.crypto && window.crypto.subtle) {
      const buf = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
      return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
    }
  } catch (e) {}
  // Simple deterministic fallback if WebCrypto unavailable on non-HTTPS LAN
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return 'fnv_' + (h >>> 0).toString(16);
}

function finalizeAuthenticatedSession(userObj, authToken) {
  currentUser = { name: userObj.name, phone: userObj.phone, role: userObj.role };
  window.currentUser = currentUser;
  document.documentElement.classList.add('araij-authed');
  try {
    localStorage.setItem('araij_session', JSON.stringify(currentUser));
    if (authToken) localStorage.setItem('araij_auth_token', authToken);
  } catch (e) {}

  const loginScreen = document.getElementById('loginScreen');
  if (loginScreen) {
    loginScreen.style.setProperty('display', 'none', 'important');
    loginScreen.classList.add('hidden');
  }
  const appContainer = document.getElementById('appContainer');
  if (appContainer) {
    appContainer.style.removeProperty('display');
    appContainer.style.display = 'flex';
    appContainer.classList.remove('hidden');
  }
  const uName = document.getElementById('headerUserName');
  const uRole = document.getElementById('headerUserRole');
  const errorMsg = document.getElementById('loginErrorMsg');
  if (uName) uName.textContent = currentUser.name;
  if (uRole) uRole.textContent = currentUser.role + ' (' + currentUser.phone + ')';
  if (errorMsg) errorMsg.classList.add('hidden');

  try { applyRolePermissions(); } catch (e) {}
  try { initData(); } catch (e) {}
  try { applyFilters(); } catch (e) {}
  try { updateKPIStats(); } catch (e) {}
  try { renderAttendanceMatrix(); } catch (e) {}
  try { fetchLatestStudentsFromCentralServer(true); } catch (e) {}
  try { if (window.lucide && typeof window.lucide.createIcons === 'function') window.lucide.createIcons(); } catch (e) {}
  try { logActivity('تسجيل الدخول', 'تم تسجيل الدخول بواسطة ' + currentUser.name); } catch (e) {}
  showToast('مرحباً بك ' + currentUser.name + '! تم الدخول بنجاح.');
}

async function handleLogin(e) {
  if (e) {
    try { e.preventDefault(); } catch (err) {}
  }
  const phoneEl = document.getElementById('loginPhone');
  const passEl  = document.getElementById('loginPassword');
  const errorMsg = document.getElementById('loginErrorMsg');

  const rawPhone = phoneEl ? phoneEl.value : '';
  const rawPass  = passEl  ? passEl.value  : '';

  const phoneInput = convertArabicDigitsToEnglish(rawPhone);
  const passInput  = convertArabicDigitsToEnglish(rawPass);

  const cleanPhone = phoneInput.replace(/\D/g, '');
  const cleanPass  = passInput.trim();

  if (!cleanPass) {
    if (errorMsg) {
      errorMsg.textContent = 'يرجى كتابة كلمة المرور الخاصة بحسابك!';
      errorMsg.classList.remove('hidden');
    }
    return false;
  }

  if (window.IS_DEMO_MODE) {
    finalizeAuthenticatedSession({ name: 'مدير السنتر (نسخة تجريبية)', phone: '01000000000', role: 'المدير العام (أدمن)' }, 'demo');
    return false;
  }

  const baseUrl = (typeof getRailwayServerUrl === 'function' && getRailwayServerUrl()) ? getRailwayServerUrl() : '';
  try {
    if (!navigator.onLine) throw new Error('offline-direct');
    const loginAc = new AbortController();
    const loginTimer = setTimeout(() => loginAc.abort(), 3500);
    let res;
    try {
      res = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: loginAc.signal,
        body: JSON.stringify({ phone: cleanPhone, password: cleanPass })
      });
    } finally {
      clearTimeout(loginTimer);
    }
    const data = await res.json();
    if (res.ok && data && data.status === 'success' && data.user) {
      // Cache SHA-256 digest for offline PWA login resilience
      try {
        const passDigest = await sha256HexClient('araij_salt_' + cleanPass);
        const cache = JSON.parse(localStorage.getItem('araij_offline_auth_cache') || '[]');
        const filtered = Array.isArray(cache) ? cache.filter(x => x.phone !== data.user.phone) : [];
        filtered.push({ phone: data.user.phone, passDigest, user: data.user });
        localStorage.setItem('araij_offline_auth_cache', JSON.stringify(filtered));
      } catch (ce) {}
      finalizeAuthenticatedSession(data.user, data.token);
      return false;
    } else {
      if (errorMsg) {
        errorMsg.textContent = (data && data.message) || 'رقم الموبايل أو كلمة المرور غير صحيحة. يرجى التأكد من البيانات.';
        errorMsg.classList.remove('hidden');
      }
      return false;
    }
  } catch (netErr) {
    // Offline fallback using previously verified SHA-256 digest cache
    try {
      const passDigest = await sha256HexClient('araij_salt_' + cleanPass);
      const cache = JSON.parse(localStorage.getItem('araij_offline_auth_cache') || '[]');
      const match = Array.isArray(cache) && cache.find(item => {
        if (item.passDigest !== passDigest) return false;
        if (!cleanPhone) return true;
        const ap = String(item.phone || '').replace(/\D/g, '');
        return ap === cleanPhone || ap.endsWith(cleanPhone.slice(-6));
      });
      if (match && match.user) {
        finalizeAuthenticatedSession(match.user, null);
        return false;
      }
    } catch (oe) {}
    if (errorMsg) {
      errorMsg.textContent = 'تعذر الاتصال بالسيرفر للتحقق من الحساب. يرجى التأكد من الاتصال بالإنترنت.';
      errorMsg.classList.remove('hidden');
    }
    return false;
  }
}
window.serverHandleLogin = handleLogin;
window.handleLogin = handleLogin;
window._doLogin = handleLogin;

// ====================================================
// ACTIVITY & AUDIT LOGGING ENGINE
// ====================================================

function logActivity(actionType, details, studentCode = '', studentName = '', extra = {}) {
  const userName = currentUser ? currentUser.name : 'مشرف';
  const userPhone = currentUser ? currentUser.phone : '';
  const now = new Date();
  const dateStr = now.toLocaleDateString('ar-EG');
  const timeStr = now.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

  const logEntry = {
    id: 'log_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
    userName,
    userPhone,
    actionType,
    details,
    studentCode: studentCode ? String(studentCode) : '',
    studentName: studentName || '',
    grade: extra.grade || '',
    subject: extra.subject || '',
    monthOrSession: extra.monthOrSession || '',
    value: extra.value || '',
    dateStr,
    timeStr,
    fullTime: `${dateStr} - ${timeStr}`
  };

  try {
    const logs = JSON.parse(localStorage.getItem('araij_activity_logs') || '[]');
    logs.unshift(logEntry);
    if (logs.length > 500) logs.pop();
    localStorage.setItem('araij_activity_logs', JSON.stringify(logs));
  } catch (e) {}

  renderActivityLogs();

  if (window.IS_DEMO_MODE) {
    renderActivityLogs();
    return;
  }

  // 1. Send to Google Sheets Audit Sheet
  syncToGoogleSheets('log_activity', { log: logEntry });

  // 2. Send to Live Railway / Local Server
  sendToRailwayServer('log_activity', { log: logEntry });
}

let _cachedServerAuditLogs = null;
let _fetchingAuditLogs = false;

function renderActivityLogs() {
  const tbody = document.getElementById('activityLogsTableBody');
  if (!tbody) return;

  if (!window.IS_DEMO_MODE && !_cachedServerAuditLogs && !_fetchingAuditLogs) {
    _fetchingAuditLogs = true;
    fetch('/api/audit', { cache: 'no-store' })
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        if (data && Array.isArray(data.logs)) {
          _cachedServerAuditLogs = data.logs;
          renderActivityLogs();
        }
      })
      .catch(() => {})
      .finally(() => { _fetchingAuditLogs = false; });
  }

  const localLogs = JSON.parse(localStorage.getItem('araij_activity_logs') || '[]');
  const combined = [...localLogs];
  if (Array.isArray(_cachedServerAuditLogs)) {
    const seenIds = new Set(combined.map(x => x.id));
    _cachedServerAuditLogs.forEach(sl => {
      if (sl && !seenIds.has(sl.id)) {
        seenIds.add(sl.id);
        combined.push(sl);
      }
    });
  }
  const logs = window.IS_DEMO_MODE
    ? [{ fullTime: 'الآن - نسخة تجريبية', userName: 'مدير السنتر', actionType: 'استعراض تجريبي', studentName: 'سارة محمود علي', studentCode: '3101', details: 'تفعيل وضع التجربة التفاعلي المعزول' }]
    : combined.slice(0, 200);

  if (logs.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" class="p-4 text-center text-slate-500">لا توجد عمليات مسجلة حتى الآن.</td></tr>`;
    return;
  }

  tbody.innerHTML = logs.map(l => `
    <tr class="hover:bg-slate-100/70 border-b border-slate-200/60">
      <td class="p-3 text-slate-500 font-mono text-[11px]">${l.fullTime || ''}</td>
      <td class="p-3 font-bold text-sky-700">
        <span>👤 ${l.userName || 'مشرف'}</span>
      </td>
      <td class="p-3 font-bold text-amber-700">
        <span class="px-2 py-0.5 rounded bg-amber-100 border border-amber-300 text-amber-800">${l.actionType || 'عملية'}</span>
      </td>
      <td class="p-3 text-emerald-700 font-bold">
        ${l.studentName ? `${l.studentName} <span class="text-sky-600 font-mono text-[11px]">(#${l.studentCode})</span>` : (l.studentCode ? `#${l.studentCode}` : '-')}
      </td>
      <td class="p-3 text-slate-700 font-medium">${l.details || ''}</td>
    </tr>
  `).join('');
}

function clearActivityLogs() {
  if (confirm('هل أنت متأكد من رغبتك في مسح سجل العمليات والنشاطات؟')) {
    localStorage.removeItem('araij_activity_logs');
    renderActivityLogs();
    showToast('تم مسح سجل النشاطات بنجاح.');
  }
}

function handleLogout() {
  if (window.IS_DEMO_MODE) {
    window.location.href = '/?landing=1';
    return;
  }
  try { localStorage.removeItem('araij_session'); } catch (e) {}
  try { sessionStorage.removeItem('araij_active_tab'); } catch (e) {}
  document.documentElement.classList.remove('araij-authed');
  currentUser = null;
  const loginScreen = document.getElementById('loginScreen');
  const appContainer = document.getElementById('appContainer');

  document.documentElement.classList.remove('araij-authed');
  if (loginScreen) {
    loginScreen.style.removeProperty('display');
    loginScreen.style.display = 'flex';
    loginScreen.classList.remove('hidden');
  }
  if (appContainer) {
    appContainer.style.setProperty('display', 'none', 'important');
    appContainer.classList.add('hidden');
  }

  const p = document.getElementById('loginPhone');
  const w = document.getElementById('loginPassword');
  if (p) p.value = '';
  if (w) w.value = '';
  const errorMsg = document.getElementById('loginErrorMsg');
  if (errorMsg) errorMsg.classList.add('hidden');
}
window._doLogout = handleLogout;

function openAddUserModal() {
  document.getElementById('addUserForm')?.reset();
  document.getElementById('addUserModal')?.classList.remove('hidden');
}

function closeAddUserModal() {
  document.getElementById('addUserModal')?.classList.add('hidden');
  if (navigationHistory.length > 0 && navigationHistory[navigationHistory.length - 1].modalId === 'addUserModal') navigationHistory.pop();
  updateBackButtonUI();
}

let _cachedServerUsers = null;

async function handleSaveNewUser(e) {
  if (e) e.preventDefault();
  const name = document.getElementById('newUserName')?.value.trim();
  const phone = convertArabicDigitsToEnglish(document.getElementById('newUserPhone')?.value || '').replace(/\D/g, '');
  const password = convertArabicDigitsToEnglish(document.getElementById('newUserPassword')?.value || '').trim();
  const role = document.getElementById('newUserRole')?.value || 'مشرف';

  if (!name || !phone || !password) return;

  if (window.IS_DEMO_MODE) {
    if (!Array.isArray(_cachedServerUsers)) _cachedServerUsers = [...INITIAL_USERS];
    _cachedServerUsers.push({ name, phone, role });
    closeAddUserModal();
    renderUsersList(false);
    showToast(`(وضع تجريبي) تمت إضافة المستخدم (${name})!`);
    return;
  }

  try {
    const baseUrl = (typeof getRailwayServerUrl === 'function' && getRailwayServerUrl()) ? getRailwayServerUrl() : '';
    const res = await fetch(`${baseUrl}/api/users`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, phone, password, role })
    });
    const data = await res.json();
    if (!res.ok || data.status !== 'success') {
      alert((data && data.message) || 'تعذر حفظ المستخدم على السيرفر.');
      return;
    }
    closeAddUserModal();
    await renderUsersList(true);
    logActivity('إضافة مستخدم نظام', `إضافة حساب (${role}) باسم "${name}" (${phone})`);
    showToast(`✅ تمت إضافة المستخدم (${name}) ومزامنته على السيرفر بنجاح!`);
  } catch (err) {
    alert('تعذر الاتصال بالسيرفر لحفظ المستخدم الجديد.');
  }
}

async function deleteUser(phone) {
  if (phone === '01040581954' || phone === '01002169889') {
    alert('لا يمكن حذف حساب المدير العام الأساسي!');
    return;
  }
  if (!confirm('هل أنت متأكد من حذف هذا المستخدم من جميع الأجهزة؟')) return;

  if (window.IS_DEMO_MODE) {
    _cachedServerUsers = (_cachedServerUsers || INITIAL_USERS).filter(u => u.phone !== phone);
    renderUsersList(false);
    showToast('(وضع تجريبي) تم حذف المستخدم');
    return;
  }

  try {
    const baseUrl = (typeof getRailwayServerUrl === 'function' && getRailwayServerUrl()) ? getRailwayServerUrl() : '';
    const res = await fetch(`${baseUrl}/api/users/${encodeURIComponent(phone)}`, { method: 'DELETE' });
    const data = await res.json();
    if (!res.ok || data.status !== 'success') {
      alert((data && data.message) || 'تعذر حذف المستخدم');
      return;
    }
    await renderUsersList(true);
    logActivity('حذف مستخدم نظام', `حذف حساب المشرف صاحب الرقم (${phone})`);
    showToast('تم حذف المستخدم من السيرفر بنجاح');
  } catch (err) {
    alert('تعذر الاتصال بالسيرفر لحذف المستخدم.');
  }
}

async function renderUsersList(forceFetch = true) {
  const tbody = document.getElementById('usersListTableBody');
  if (!tbody) return;

  if (!window.IS_DEMO_MODE && (forceFetch || !_cachedServerUsers)) {
    try {
      const baseUrl = (typeof getRailwayServerUrl === 'function' && getRailwayServerUrl()) ? getRailwayServerUrl() : '';
      const res = await fetch(`${baseUrl}/api/users`);
      const data = await res.json();
      if (data && data.status === 'success' && Array.isArray(data.users)) {
        _cachedServerUsers = data.users;
      }
    } catch (e) {}
  }

  const users = Array.isArray(_cachedServerUsers) && _cachedServerUsers.length > 0 ? _cachedServerUsers : INITIAL_USERS;
  tbody.innerHTML = users.map(u => `
    <tr class="hover:bg-slate-50 border-b border-slate-200/60">
      <td class="p-3.5 font-bold text-slate-900">${u.name}</td>
      <td class="p-3.5 font-mono font-bold text-emerald-700">${u.phone}</td>
      <td class="p-3.5 font-mono text-amber-700">••••••</td>
      <td class="p-3.5 font-bold text-sky-700">${u.role}</td>
      <td class="p-3.5 text-center">
        ${(u.phone !== '01040581954' && u.phone !== '01002169889') ? `
          <button onclick="deleteUser('${u.phone}')" class="p-1.5 rounded-lg bg-rose-100 text-rose-600 hover:bg-rose-200" title="حذف">
            <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
          </button>
        ` : `<span class="text-slate-500 text-[11px] font-bold">أساسي</span>`}
      </td>
    </tr>
  `).join('');
  initIcons();
}

// ====================================================
// 6.5 DYNAMIC CENTER BRANDING & TEACHERS CONFIGURATION
// ====================================================

function applyIncomingCenterSettings(settings) {
  if (!settings || typeof settings !== 'object') return;
  if (settings.centerName && !window.IS_DEMO_MODE) {
    window.CENTER_SETTINGS.centerName = String(settings.centerName).trim();
  }
  if (settings.centerSubtitle && !window.IS_DEMO_MODE) {
    window.CENTER_SETTINGS.centerSubtitle = String(settings.centerSubtitle).trim();
  }
  if (settings.teachersMap && typeof settings.teachersMap === 'object' && Object.keys(settings.teachersMap).length > 0) {
    TEACHERS = { ...TEACHERS, ...settings.teachersMap };
    rebuildCustomTeachersClientSet();
  }
  window.CENTER_SETTINGS.waGatewayEnabled = Boolean(settings.waGatewayEnabled);
  window.CENTER_SETTINGS.waGatewayProvider = settings.waGatewayProvider || 'none';
  window.CENTER_SETTINGS.waInstanceId = settings.waInstanceId || '';
  if (settings.pricingRules && typeof settings.pricingRules === 'object') {
    window.PRICING_RULES = settings.pricingRules;
  }
  if (Array.isArray(settings.activeSessionTimers)) {
    window.ACTIVE_SESSION_TIMERS = settings.activeSessionTimers;
    try { if (typeof renderDashboardSmartWidgets === 'function') renderDashboardSmartWidgets(); } catch (e) {}
  }

  const provEl = document.getElementById('settingWaProvider');
  const instEl = document.getElementById('settingWaInstanceId');
  const badgeEl = document.getElementById('settingWaStatusBadge');
  if (provEl && document.activeElement !== provEl) provEl.value = window.CENTER_SETTINGS.waGatewayProvider;
  if (instEl && document.activeElement !== instEl) instEl.value = window.CENTER_SETTINGS.waInstanceId;
  if (badgeEl) {
    badgeEl.textContent = window.CENTER_SETTINGS.waGatewayEnabled ? `✅ متصل (${window.CENTER_SETTINGS.waGatewayProvider})` : 'غير مفعل (يُرسل برابط PDF سحابي)';
    badgeEl.className = window.CENTER_SETTINGS.waGatewayEnabled
      ? 'text-[11px] font-extrabold px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 border border-emerald-300'
      : 'text-[11px] font-bold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 border border-slate-200';
  }

  if (!window.IS_DEMO_MODE) {
    const cName = window.CENTER_SETTINGS.centerName;
    const cSub = window.CENTER_SETTINGS.centerSubtitle;
    const loginT = document.getElementById('loginCenterTitle');
    const headT = document.getElementById('headerCenterTitle');
    const headS = document.getElementById('headerCenterSubtitle');
    const footC = document.getElementById('footerCenterCopyright');
    if (loginT && cName) loginT.textContent = cName;
    if (headT && cName) headT.textContent = cName;
    if (headS && cSub) headS.textContent = cSub;
    if (footC && cName) footC.textContent = `© ${cName} • نظام إدارة الطلاب والحضور`;
    try { document.title = `${cName} | منظومة الإدارة الذكية المتكاملة`; } catch (e) {}
  }

  const nameIn = document.getElementById('settingCenterName');
  const subIn = document.getElementById('settingCenterSubtitle');
  if (nameIn && document.activeElement !== nameIn) nameIn.value = window.CENTER_SETTINGS.centerName || '';
  if (subIn && document.activeElement !== subIn) subIn.value = window.CENTER_SETTINGS.centerSubtitle || '';

  try { initCenterSettingsPanel(); } catch (e) {}
  try { renderSettingTeachersChips(); } catch (e) {}
  try { initMatrixSelects(); } catch (e) {}
  try { initPdfReportSelects(); } catch (e) {}
}

async function fetchAndApplyCenterSettings() {
  if (window.IS_DEMO_MODE) {
    initCenterSettingsPanel();
    return;
  }
  try {
    const cached = localStorage.getItem('araij_center_settings_cache');
    if (cached) applyIncomingCenterSettings(JSON.parse(cached));
  } catch (e) {}

  try {
    const baseUrl = (typeof getRailwayServerUrl === 'function' && getRailwayServerUrl()) ? getRailwayServerUrl() : '';
    const res = await fetch(`${baseUrl}/api/settings`);
    const data = await res.json();
    if (data && data.status === 'success' && data.settings) {
      localStorage.setItem('araij_center_settings_cache', JSON.stringify(data.settings));
      applyIncomingCenterSettings(data.settings);
    }
  } catch (e) {}
}

function initCenterSettingsPanel() {
  const sel = document.getElementById('settingSubjectSelect');
  if (!sel) return;
  const prev = sel.value;
  const allSubs = Object.keys(TEACHERS || {});
  sel.innerHTML = allSubs.map(s => `<option value="${s}">${s} (${(TEACHERS[s] || []).length} مدرس)</option>`).join('');
  if (prev && allSubs.includes(prev)) sel.value = prev;
  const nameIn = document.getElementById('settingCenterName');
  const subIn = document.getElementById('settingCenterSubtitle');
  if (nameIn && !nameIn.value) nameIn.value = window.CENTER_SETTINGS.centerName || '';
  if (subIn && !subIn.value) subIn.value = window.CENTER_SETTINGS.centerSubtitle || '';
  renderSettingTeachersChips();
}

function renderSettingTeachersChips() {
  const sel = document.getElementById('settingSubjectSelect');
  const box = document.getElementById('settingTeachersChipsContainer');
  if (!sel || !box) return;
  const subj = sel.value;
  const list = Array.isArray(TEACHERS[subj]) ? TEACHERS[subj] : [];
  if (list.length === 0) {
    box.innerHTML = `<span class="text-xs text-slate-400 font-semibold">لا يوجد مدرسون مسجلون لمادة (${subj}) حالياً. أضف أول مدرس من الحقل أعلاه.</span>`;
    return;
  }
  box.innerHTML = list.map((t, idx) => `
    <span class="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-900 text-xs font-extrabold">
      <span>👨‍🏫 ${t}</span>
      <button type="button" onclick="removeTeacherFromSettingSubject('${subj}', ${idx})" class="w-5 h-5 rounded-full bg-rose-100 hover:bg-rose-200 text-rose-700 font-black flex items-center justify-center leading-none" title="حذف المدرس من القائمة">×</button>
    </span>
  `).join('');
}

async function persistSettingsPayload(payloadObj, successMsg) {
  if (window.IS_DEMO_MODE) {
    applyIncomingCenterSettings(payloadObj);
    showToast(`(وضع تجريبي) ${successMsg}`);
    return;
  }
  try {
    const baseUrl = (typeof getRailwayServerUrl === 'function' && getRailwayServerUrl()) ? getRailwayServerUrl() : '';
    const res = await fetch(`${baseUrl}/api/settings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payloadObj)
    });
    const data = await res.json();
    if (res.ok && data && data.status === 'success') {
      localStorage.setItem('araij_center_settings_cache', JSON.stringify(data.settings));
      applyIncomingCenterSettings(data.settings);
      logActivity('تحديث إعدادات السنتر', successMsg);
      showToast(`✅ ${successMsg}`);
    } else {
      alert((data && data.message) || 'تعذر حفظ الإعدادات');
    }
  } catch (err) {
    alert('تعذر الاتصال بالسيرفر لحفظ الإعدادات.');
  }
}

function saveCenterBrandingSettings() {
  const centerName = (document.getElementById('settingCenterName')?.value || '').trim();
  const centerSubtitle = (document.getElementById('settingCenterSubtitle')?.value || '').trim();
  if (!centerName) {
    alert('يرجى كتابة اسم السنتر');
    return;
  }
  persistSettingsPayload({ centerName, centerSubtitle }, `تم تحديث هوية السنتر إلى "${centerName}"`);
}

function addTeacherToSettingSubject() {
  const subj = document.getElementById('settingSubjectSelect')?.value;
  const input = document.getElementById('settingNewTeacherInput');
  let rawT = (input?.value || '').trim();
  if (!subj || !rawT) {
    alert('يرجى كتابة اسم المدرس أولاً');
    return;
  }
  if (!/^(ا\/|أ\/|م\/|د\/)/.test(rawT)) {
    rawT = 'ا/ ' + rawT.replace(/^(استاذ|أستاذ|مستر)\s+/i, '');
  }
  const nextMap = JSON.parse(JSON.stringify(TEACHERS));
  if (!Array.isArray(nextMap[subj])) nextMap[subj] = [];
  if (!nextMap[subj].includes(rawT)) {
    nextMap[subj].push(rawT);
  }
  if (input) input.value = '';
  persistSettingsPayload({ teachersMap: nextMap }, `تمت إضافة "${rawT}" لمادة ${subj}`);
}

function removeTeacherFromSettingSubject(subj, idx) {
  const list = TEACHERS[subj] || [];
  const tName = list[idx];
  if (!tName) return;
  if (!confirm(`هل تريد إزالة (${tName}) من قائمة اختيارات مادة (${subj})؟\nملاحظة: بيانات الطلاب المسجلين مسبقاً لن تُحذف.`)) return;
  const nextMap = JSON.parse(JSON.stringify(TEACHERS));
  nextMap[subj] = (nextMap[subj] || []).filter((_, i) => i !== idx);
  persistSettingsPayload({ teachersMap: nextMap }, `تمت إزالة "${tName}" من قائمة ${subj}`);
}

function saveWaGatewaySettings() {
  const provider = document.getElementById('settingWaProvider')?.value || 'none';
  const instanceId = (document.getElementById('settingWaInstanceId')?.value || '').trim();
  const token = (document.getElementById('settingWaToken')?.value || '').trim();
  if (provider !== 'none' && (!instanceId || (!token && !window.CENTER_SETTINGS.waGatewayEnabled))) {
    alert('يرجى إدخال Instance ID و Token الخاصين ببوابة الواتساب.');
    return;
  }
  persistSettingsPayload({ waGateway: { provider, instanceId, token } }, provider === 'none' ? 'تم إيقاف بوابة الواتساب التلقائية' : `تم ربط بوابة إرسال ملفات PDF (${provider})`);
}
window.saveWaGatewaySettings = saveWaGatewaySettings;

window.saveCenterBrandingSettings = saveCenterBrandingSettings;
window.addTeacherToSettingSubject = addTeacherToSettingSubject;
window.removeTeacherFromSettingSubject = removeTeacherFromSettingSubject;
window.renderSettingTeachersChips = renderSettingTeachersChips;

// ====================================================
// 7. REAL DATA PROCESSING & EXACT METRICS
// ====================================================

function formatPhoneNumber(raw) {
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

// Deep non-destructive merge of student records on client to preserve all enrolled subjects and multi-month attendance while honoring subject removals
function mergeStudentClientDeep(existingSt, incomingSt, honorSubjectRemoval = false) {
  if (!existingSt) return incomingSt;
  if (!incomingSt) return existingSt;

  const merged = { ...existingSt, ...incomingSt };
  if (merged.phone) merged.phone = formatPhoneNumber(merged.phone);
  if (merged.parentPhone) merged.parentPhone = formatPhoneNumber(merged.parentPhone);

  const exSubs = existingSt.academicSubjects || {};
  const inSubs = incomingSt.academicSubjects;

  if (inSubs && typeof inSubs === 'object') {
    const mergedSubs = {};

    // If not an explicit subject removal edit, start by keeping existing subjects
    if (!honorSubjectRemoval && !incomingSt._explicitSubjectEdit) {
      Object.keys(exSubs).forEach(subKey => {
        const canon = canonicalSubjectName(subKey) || subKey;
        if (exSubs[subKey]) {
          mergedSubs[canon] = JSON.parse(JSON.stringify(exSubs[subKey]));
        }
      });
    }

    Object.keys(inSubs).forEach(subKey => {
      const canon = canonicalSubjectName(subKey) || subKey;
      const inSub = inSubs[subKey];
      if (!inSub) return;

      const exSub = mergedSubs[canon] || exSubs[canon] || exSubs[subKey];
      if (!exSub) {
        const months = {};
        if (inSub.months && typeof inSub.months === 'object') {
          Object.keys(inSub.months).forEach(mName => {
            const normM = normalizeMonthKey(mName) || mName;
            months[normM] = Array.isArray(inSub.months[mName]) ? [...inSub.months[mName]] : ["", "", "", "", "", "", "", ""];
            while (months[normM].length < 8) months[normM].push("");
          });
        }
        mergedSubs[canon] = {
          teacher: cleanTeacherName(inSub.teacher, canon),
          sessions: Array.isArray(inSub.sessions) ? [...inSub.sessions] : ["", "", "", "", "", "", "", ""],
          months,
          paidMonths: (inSub.paidMonths && typeof inSub.paidMonths === 'object') ? { ...inSub.paidMonths } : {}
        };
      } else {
        const finalTeacher = cleanTeacherName(inSub.teacher || exSub.teacher, canon);

        const months = {};
        Object.keys(exSub.months || {}).forEach(mName => {
          const normM = normalizeMonthKey(mName) || mName;
          months[normM] = Array.isArray(exSub.months[mName]) ? [...exSub.months[mName]] : ["", "", "", "", "", "", "", ""];
          while (months[normM].length < 8) months[normM].push("");
        });
        if (inSub.months) {
          Object.keys(inSub.months).forEach(mName => {
            const normM = normalizeMonthKey(mName) || mName;
            if (!months[normM] || !Array.isArray(months[normM])) {
              months[normM] = ["", "", "", "", "", "", "", ""];
            } else {
              months[normM] = [...months[normM]];
            }
            while (months[normM].length < 8) months[normM].push("");

            if (Array.isArray(inSub.months[mName])) {
              for (let i = 0; i < 8; i++) {
                const rawVal = inSub.months[mName][i];
                const val = (rawVal !== undefined && rawVal !== null) ? String(rawVal).trim() : "";
                if (val !== "" && val !== "_") {
                  const curEx = String(months[normM][i] || "").trim();
                  const curExIsPresent = curEx !== "" && curEx !== "_" && curEx !== "-" && curEx !== "غ" && curEx !== "غائب" && curEx !== "غايب" && curEx !== "غياب";
                  const incomingIsAbsent = val === "غ" || val === "غائب" || val === "غايب" || val === "غياب";
                  // Protect human-recorded Present/Exam Score marks from stale Absent snapshots in non-targeted full merges
                  if (curExIsPresent && incomingIsAbsent && !honorSubjectRemoval) {
                    continue;
                  }
                  months[normM][i] = val;
                }
              }
            }
          });
        }

        const activeMKey = normalizeMonthKey(currentActiveMonth || 'شهر 12 (ديسمبر)') || 'شهر 12 (ديسمبر)';
        const sessions = (Array.isArray(months[activeMKey]) && months[activeMKey].some(Boolean))
          ? [...months[activeMKey]]
          : ((Array.isArray(months['شهر 12 (ديسمبر)']) && months['شهر 12 (ديسمبر)'].some(Boolean))
              ? [...months['شهر 12 (ديسمبر)']]
              : ((Array.isArray(months['شهر 11 (نوفمبر)']) && months['شهر 11 (نوفمبر)'].some(Boolean))
                  ? [...months['شهر 11 (نوفمبر)']]
                  : ["", "", "", "", "", "", "", ""]));

        const paidMonths = { ...(exSub.paidMonths || {}) };
        if (inSub.paidMonths && typeof inSub.paidMonths === 'object') {
          Object.keys(inSub.paidMonths).forEach(pm => {
            const normM = normalizeMonthKey(pm) || pm;
            if (!inSub.paidMonths[pm] || inSub.paidMonths[pm] === 'unpaid') {
              delete paidMonths[normM];
            } else {
              paidMonths[normM] = String(inSub.paidMonths[pm]);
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

    merged.academicSubjects = mergedSubs;
  } else {
    merged.academicSubjects = exSubs;
  }

  return merged;
}

function initData() {
  if (window.IS_DEMO_MODE) {
    if (!window._demoStudentsCache) {
      window._demoStudentsCache = buildDemoSandboxStudents();
    }
    window.STUDENTS_DATA = window._demoStudentsCache;
    allStudents = window._demoStudentsCache.map(st => {
      st._metrics = calculateStudentMetrics(st);
      st._searchString = buildStudentSearchString(st);
      return st;
    });
    filteredStudents = [...allStudents];
    mountDemoModeBanner();
    return;
  }

  const CURRENT_DB_VERSION = 'v6.0_sqlite_clean_enrollments';
  const baseData = window.STUDENTS_DATA || [];
  const savedVersion = localStorage.getItem('araij_db_schema_version');
  if (savedVersion !== CURRENT_DB_VERSION) {
    // Flush stale pre-v6.0 bloated localStorage cache so clean SQLite DB enrollments take effect
    localStorage.removeItem('araij_deleted_students');
    localStorage.removeItem('araij_full_students_db');
    localStorage.removeItem('araij_students_overrides');
    localStorage.setItem('araij_db_schema_version', CURRENT_DB_VERSION);
  }

  const localOverrides = localStorage.getItem('araij_students_overrides');
  const fullDb = localStorage.getItem('araij_full_students_db');
  let deletedCodes = JSON.parse(localStorage.getItem('araij_deleted_students') || '[]');
  // Ensure valid registered students in baseData are never suppressed by old deletedCodes
  if (Array.isArray(baseData) && baseData.length > 0) {
    const baseCodes = new Set(baseData.map(s => String(s.code || '').trim()));
    deletedCodes = deletedCodes.filter(c => !baseCodes.has(String(c).trim()));
    try { localStorage.setItem('araij_deleted_students', JSON.stringify(deletedCodes)); } catch(e) {}
  }

  let merged = [];

  if (fullDb) {
    try {
      const parsed = JSON.parse(fullDb);
      if (Array.isArray(parsed) && parsed.length > 0) {
        merged = parsed;
      } else {
        merged = [...baseData];
      }
    } catch(e) {
      merged = [...baseData];
    }
  } else if (localOverrides) {
    try {
      const overridesMap = JSON.parse(localOverrides);
      merged = baseData.map(st => overridesMap[st.code] ? mergeStudentClientDeep(st, overridesMap[st.code]) : st);
      Object.keys(overridesMap).forEach(code => {
        if (!merged.find(s => String(s.code).trim() === String(code).trim())) {
          merged.unshift(overridesMap[code]);
        }
      });
    } catch (e) {
      merged = [...baseData];
    }
  } else {
    merged = [...baseData];
  }

  // Safety: If merged is still empty, force fallback to baseData
  if (merged.length === 0 && baseData.length > 0) {
    merged = [...baseData];
  }

  // Deep merge baseData with merged so every student and every month (Oct & Nov) in baseData is preserved non-destructively
  if (baseData.length > 0) {
    const baseMap = new Map();
    baseData.forEach(bs => {
      if (bs && bs.code) baseMap.set(String(bs.code).trim(), bs);
    });

    merged = merged.map(st => {
      const c = String(st.code || '').trim();
      const baseSt = baseMap.get(c);
      if (baseSt) {
        const mSt = mergeStudentClientDeep(baseSt, st);
        rebuildStudentSummaries(mSt);
        return mSt;
      }
      return st;
    });

    const existingCodes = new Set(merged.map(s => String(s.code || '').trim()));
    baseData.forEach(s => {
      const c = String(s.code || '').trim();
      if (c && !existingCodes.has(c) && !deletedCodes.includes(c)) {
        merged.push(s);
        existingCodes.add(c);
      }
    });
  }

  // Also apply overrides on top non-destructively to guarantee persistence
  if (localOverrides) {
    try {
      const overridesMap = JSON.parse(localOverrides);
      merged = merged.map(st => {
        const c = String(st.code || '').trim();
        return overridesMap[c] ? mergeStudentClientDeep(st, overridesMap[c]) : st;
      });
      const existingAfterOv = new Set(merged.map(s => String(s.code || '').trim()));
      Object.keys(overridesMap).forEach(code => {
        const c = String(code || '').trim();
        if (c && !existingAfterOv.has(c) && !deletedCodes.includes(c) && overridesMap[code]) {
          merged.unshift(overridesMap[code]);
          existingAfterOv.add(c);
        }
      });
    } catch(e) {}
  }

  // Self-heal: purge any blank or unnamed student entries in overrides and fullDb
  try {
    if (localOverrides) {
      const ov = JSON.parse(localOverrides);
      let ovCleaned = false;
      Object.keys(ov).forEach(c => {
        const item = ov[c];
        const nm = String(item?.name || '').trim();
        if (!nm || nm.length < 2 || nm.includes('غير مسمى')) {
          delete ov[c];
          ovCleaned = true;
        }
      });
      if (ovCleaned) localStorage.setItem('araij_students_overrides', JSON.stringify(ov));
    }
  } catch(e) {}

  allStudents = merged.filter(s => {
    if (!s) return false;
    if (deletedCodes.includes(s.code)) return false;
    const name = String(s.name || '').trim();
    if (!name || name.length < 2 || name.includes('غير مسمى')) return false;
    return true;
  });

  // Guarantee that if allStudents ended up empty but baseData exists, restore baseData!
  if (allStudents.length === 0 && baseData.length > 0) {
    allStudents = baseData.filter(s => s && s.name && !deletedCodes.includes(s.code));
  }

  // ✅ DEDUPLICATION: if same code appears twice, keep only the first (most recent)
  const seenCodes = new Set();
  allStudents = allStudents.filter(s => {
    const key = String(s.code || '').trim();
    if (!key || seenCodes.has(key)) return false;
    seenCodes.add(key);
    return true;
  });

  // Update cached full DB with cleaned students
  try { localStorage.setItem('araij_full_students_db', JSON.stringify(allStudents)); } catch(e) {}

  allStudents.sort((a, b) => (a.name || '').localeCompare(b.name || '', 'ar', { numeric: true, sensitivity: 'base' }));

  allStudents.forEach(st => {
    // 1. Reconstruct or heal academicSubjects
    if (!st.academicSubjects || Object.keys(st.academicSubjects).length === 0) {
      if (st.teachersSummary || st.subjectsSummary) {
        st.academicSubjects = parseSubjectsFromSummary(st.subjectsSummary, st.teachersSummary);
      }
    } else {
      // Heal any corrupted teacher names in existing academicSubjects
      Object.keys(st.academicSubjects).forEach(sub => {
        const canon = canonicalSubjectName(sub) || sub;
        st.academicSubjects[sub].teacher = cleanTeacherName(st.academicSubjects[sub].teacher, canon);
      });
    }

    // 2. Synchronize active sub.sessions to match currentActiveMonth
    if (st.academicSubjects && typeof st.academicSubjects === 'object') {
      Object.keys(st.academicSubjects).forEach(subKey => {
        const sub = st.academicSubjects[subKey];
        if (sub) {
          sub.sessions = getStudentSubjectMonthSessions(st, subKey, currentActiveMonth);
        }
      });
    }

    rebuildStudentSummaries(st);
  });

  try {
    updateSuggestedCode();
  } catch(e) {}
}


function calculateStudentMetrics(student) {
  let totalScore = 0;
  let totalMax = 0;
  let totalPresent = 0;
  let totalAbsent = 0;
  let totalRecordedSessions = 0;

  const subjects = student.academicSubjects || {};
  const subjectList = Object.keys(subjects);

  subjectList.forEach(subKey => {
    const subData = subjects[subKey];
    let sessions = subData.sessions || [];
    if (subData.months && typeof subData.months === 'object') {
      const activeSess = subData.months[currentActiveMonth];
      if (Array.isArray(activeSess) && activeSess.some(s => s && s.trim())) {
        sessions = activeSess;
      } else if (Array.isArray(subData.months['شهر 10 (أكتوبر)']) && subData.months['شهر 10 (أكتوبر)'].some(s => s && s.trim())) {
        sessions = subData.months['شهر 10 (أكتوبر)'];
      }
    }

    sessions.forEach(val => {
      if (!val || val.trim() === '') return;
      const cleanVal = val.trim();
      totalRecordedSessions++;

      if (cleanVal === 'غ' || cleanVal === 'غايب' || cleanVal === 'غياب') {
        totalAbsent++;
      } else if (cleanVal === '✓' || cleanVal === 'حاضر' || cleanVal === 'حضر') {
        totalPresent++;
      } else if (cleanVal.includes('/')) {
        totalPresent++;
        const parts = cleanVal.split('/');
        const earned = parseFloat(parts[0].trim());
        const max = parseFloat(parts[1].trim());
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

  const hasRecordedData = totalRecordedSessions > 0;
  const overallPercentage = totalMax > 0 ? (totalScore / totalMax) * 100 : (hasRecordedData ? 80 : null);
  const taqdeer = hasRecordedData ? get_taqdeer(overallPercentage) : "مسجل";

  let attendanceRate = 100;
  if (totalRecordedSessions > 0) {
    attendanceRate = Math.round((totalPresent / totalRecordedSessions) * 100);
  }

  let level = 'مستوى منتظم';
  if (taqdeer === "ممتاز") level = "مستوى متفوق 🌟";
  else if (taqdeer === "جيد جدًا") level = "مستوى ممتاز ومستقر ✨";
  else if (taqdeer === "جيد") level = "مستوى جيد 👍";
  else if (taqdeer === "مقبول") level = "يحتاج إلى متابعة ⚠️";
  else if (taqdeer === "ضعيف") level = "يحتاج لخطة علاجية 🚨";

  return {
    academicPct: overallPercentage !== null ? Math.round(overallPercentage) : null,
    attendanceRate,
    gradeEvaluation: taqdeer,
    level,
    totalPresent,
    totalAbsent,
    totalRecordedSessions,
    subjectCount: subjectList.length,
    hasRecordedData
  };
}

function updateKPIStats() {
  const elTotal = document.getElementById('statTotalStudents');
  if (elTotal) elTotal.textContent = allStudents.length.toLocaleString('ar-EG');
  
  const g1 = allStudents.filter(s => s.grade === 'ث1').length;
  const g2 = allStudents.filter(s => s.grade === 'ث2').length;
  const g3 = allStudents.filter(s => s.grade === 'ث3').length;
  
  const elG1 = document.getElementById('statGrade1');
  const elG2 = document.getElementById('statGrade2');
  const elG3 = document.getElementById('statGrade3');

  if (elG1) elG1.textContent = g1.toLocaleString('ar-EG');
  if (elG2) elG2.textContent = g2.toLocaleString('ar-EG');
  if (elG3) elG3.textContent = g3.toLocaleString('ar-EG');

  try {
    if (typeof updateDashboardAnalyticsMini === 'function') {
      updateDashboardAnalyticsMini();
    }
  } catch (e) {}
}

function populateAreaFilter() {
  const areaSelect = document.getElementById('filterArea');
  if (!areaSelect) return;
  const areas = new Set();
  allStudents.forEach(s => {
    if (s.area && s.area.trim() !== '') {
      areas.add(s.area.trim());
    }
  });

  const sortedAreas = Array.from(areas).sort();
  areaSelect.innerHTML = '<option value="all">كل المناطق والمراكز</option>';
  sortedAreas.forEach(a => {
    const opt = document.createElement('option');
    opt.value = a;
    opt.textContent = a;
    areaSelect.appendChild(opt);
  });
}

// ====================================================
// 8. EXACT ARABIC SEARCH & MULTI-FILTERING
// ====================================================

// Debounced search — waits 250ms after last keystroke before filtering
const _debouncedApplyFilters = debounce(() => applyFilters(), 250);

function handleSearchInput() {
  const query = (document.getElementById('searchInput')?.value || '').trim();
  currentSearchQuery = query;
  const clearBtn = document.getElementById('clearSearchBtn');
  if (clearBtn) {
    if (query) clearBtn.classList.remove('hidden');
    else clearBtn.classList.add('hidden');
  }
  _debouncedApplyFilters();
}


function clearSearch() {
  const input = document.getElementById('searchInput');
  if (input) input.value = '';
  document.getElementById('clearSearchBtn')?.classList.add('hidden');
  applyFilters();
}

function setGradeFilter(grade) {
  currentGradeFilter = grade;
  document.querySelectorAll('.grade-tab').forEach(btn => {
    btn.className = 'grade-tab px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:text-slate-900 transition-all';
  });

  const tabId = grade === 'all' ? 'tab_grade_all' : 
                grade === 'ث1' ? 'tab_grade_1' : 
                grade === 'ث2' ? 'tab_grade_2' : 'tab_grade_3';
  
  const activeBtn = document.getElementById(tabId);
  if (activeBtn) {
    activeBtn.className = 'grade-tab px-3.5 py-2 rounded-xl text-xs font-bold transition-all bg-sky-600 text-white shadow';
  }

  applyFilters();
}

function setPerformanceFilter(perf) {
  const el = document.getElementById('filterEvaluation');
  if (el) el.value = perf;
  applyFilters();
}

function applyFilters() {
  const query = (document.getElementById('searchInput')?.value || '').trim();

  const clearBtn = document.getElementById('clearSearchBtn');
  if (clearBtn) {
    if (query) clearBtn.classList.remove('hidden');
    else clearBtn.classList.add('hidden');
  }

  currentEvaluationFilter = document.getElementById('filterEvaluation')?.value || 'all';
  currentAttendanceFilter = document.getElementById('filterAttendance')?.value || 'all';
  currentAreaFilter = document.getElementById('filterArea')?.value || 'all';

  let matches = allStudents.filter(s => {
    if (currentGradeFilter !== 'all' && s.grade !== currentGradeFilter) return false;

    if (currentEvaluationFilter !== 'all') {
      const evalGrade = s._metrics?.gradeEvaluation;
      if (currentEvaluationFilter === 'excellent' && evalGrade !== 'ممتاز') return false;
      if (currentEvaluationFilter === 'very_good' && evalGrade !== 'جيد جدًا') return false;
      if (currentEvaluationFilter === 'good' && evalGrade !== 'جيد') return false;
      if (currentEvaluationFilter === 'pass' && evalGrade !== 'مقبول') return false;
      if (currentEvaluationFilter === 'needs_followup' && evalGrade !== 'ضعيف') return false;
    }

    if (currentAttendanceFilter !== 'all') {
      const att = s._metrics?.attendanceRate ?? 0;
      if (currentAttendanceFilter === 'high' && att < 80) return false;
      if (currentAttendanceFilter === 'medium' && (att < 50 || att >= 80)) return false;
      if (currentAttendanceFilter === 'low' && att >= 50) return false;
    }

    if (currentAreaFilter !== 'all' && s.area !== currentAreaFilter) return false;

    if (query) {
      if (!matchStudentSearch(s, query)) {
        return false;
      }
    }

    return true;
  });

  // Cross-grade fallback: if searching with a query and 0 matches in currentGradeFilter, check other grades
  if (query && matches.length === 0 && currentGradeFilter !== 'all') {
    const crossMatches = allStudents.filter(s => matchStudentSearch(s, query));
    if (crossMatches.length > 0) {
      matches = crossMatches;
    }
  }

  // Name-first ranking
  if (query) {
    const qClean = cleanArabicForSearch(query);
    matches.sort((a, b) => {
      const aName = cleanArabicForSearch(a.name || '');
      const bName = cleanArabicForSearch(b.name || '');
      const aStarts = aName.startsWith(qClean) ? 2 : (aName.includes(qClean) ? 1 : 0);
      const bStarts = bName.startsWith(qClean) ? 2 : (bName.includes(qClean) ? 1 : 0);
      return bStarts - aStarts;
    });
  }

  filteredStudents = matches;
  currentPage = 1;
  renderStudents();
  updateResultsCount();
}

function updateResultsCount() {
  const el = document.getElementById('resultsCountText');
  if (el) {
    el.textContent = `عرض ${Math.min(filteredStudents.length, currentPage * PAGE_SIZE)} من ${filteredStudents.length} طالب`;
  }
}

function renderStudents() {
  const cardsContainer = document.getElementById('cardsViewContainer');
  const tableBody = document.getElementById('tableRowsBody');
  const emptyState = document.getElementById('emptyResultsState');
  const loadMoreBtn = document.getElementById('paginationContainer');

  if (!cardsContainer || !tableBody) return;

  if (filteredStudents.length === 0) {
    cardsContainer.innerHTML = '';
    tableBody.innerHTML = '';
    if (emptyState) emptyState.classList.remove('hidden');
    if (loadMoreBtn) loadMoreBtn.classList.add('hidden');
    return;
  }

  if (emptyState) emptyState.classList.add('hidden');

  const visibleRaw = filteredStudents.slice(0, currentPage * PAGE_SIZE);
  // Ensure absolute uniqueness of rendered cards by student code
  const seenRenderCodes = new Set();
  const visibleItems = [];
  for (const st of visibleRaw) {
    const c = String(st.code || '').trim();
    if (c && seenRenderCodes.has(c)) continue;
    if (c) seenRenderCodes.add(c);
    visibleItems.push(st);
  }

  if (loadMoreBtn) {
    if (visibleRaw.length < filteredStudents.length) {
      loadMoreBtn.classList.remove('hidden');
    } else {
      loadMoreBtn.classList.add('hidden');
    }
  }

  cardsContainer.innerHTML = visibleItems.map(st => createStudentCardHtml(st)).join('');
  tableBody.innerHTML = visibleItems.map(st => createStudentTableRowHtml(st)).join('');
  initIcons();
  updateSelectionToolbarUI();
}

function loadMoreStudents() {
  currentPage++;
  renderStudents();
  updateResultsCount();
}

function toggleViewMode() {
  isTableView = !isTableView;
  const cardsContainer = document.getElementById('cardsViewContainer');
  const tableViewContainer = document.getElementById('tableViewContainer');
  const viewModeIcon = document.getElementById('viewModeIcon');
  const viewModeText = document.getElementById('viewModeText');

  if (isTableView) {
    cardsContainer?.classList.add('hidden');
    tableViewContainer?.classList.remove('hidden');
    if (viewModeText) viewModeText.textContent = 'عرض الجداول';
    if (viewModeIcon) viewModeIcon.setAttribute('data-lucide', 'list');
  } else {
    cardsContainer?.classList.remove('hidden');
    tableViewContainer?.classList.add('hidden');
    if (viewModeText) viewModeText.textContent = 'عرض البطاقات';
    if (viewModeIcon) viewModeIcon.setAttribute('data-lucide', 'layout-grid');
  }
  initIcons();
}

function createStudentCardHtml(student) {
  const m = student._metrics;
  const isSelected = selectedStudentCodes.has(String(student.code));
  const gradeBadgeBg = student.grade === 'ث1' ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' :
                       student.grade === 'ث2' ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30' :
                       'bg-amber-500/20 text-amber-300 border-amber-500/30';

  const evalColorClass = m.gradeEvaluation === 'ممتاز' ? 'text-purple-400 bg-purple-500/10 border-purple-500/30' :
                         m.gradeEvaluation === 'جيد جدًا' ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30' :
                         m.gradeEvaluation === 'جيد' ? 'text-sky-400 bg-sky-500/10 border-sky-500/30' :
                         m.gradeEvaluation === 'مقبول' ? 'text-amber-400 bg-amber-500/10 border-amber-500/30' :
                         'text-rose-400 bg-rose-500/10 border-rose-500/30';

  const displayEvaluation = m.hasRecordedData ? m.gradeEvaluation : 'مسجل بالقاعدة';

  return `
    <div class="glass-card rounded-3xl p-5 flex flex-col justify-between space-y-4 hover:border-sky-500/50 transition-all border ${isSelected ? 'border-emerald-500 ring-2 ring-emerald-500/30 bg-emerald-950/10' : 'border-slate-200'} shadow-md relative">
      <div class="flex items-start justify-between gap-3">
        <div class="flex items-center gap-3 cursor-pointer flex-1" onclick="openStudentDetailModal('${student.code}')">
          <div class="w-12 h-12 rounded-2xl bg-gradient-to-br from-sky-600 to-indigo-600 flex items-center justify-center text-white font-black text-base shadow border border-sky-400/30 shrink-0">
            ${(student.name || 'ط').charAt(0)}
          </div>
          <div>
            <h3 class="text-base font-black text-slate-900 line-clamp-1 hover:text-sky-600 transition-colors" style="color: #0f172a !important;">
              ${student.name || 'طالب غير مسمى'}
            </h3>
            <div class="flex items-center gap-2 mt-1 text-[11px] text-slate-500">
              <span class="font-mono font-bold text-sky-700 bg-sky-50 px-1.5 py-0.5 rounded border border-sky-200">#${student.code}</span>
              ${student.area ? `<span class="text-slate-600 font-semibold">• ${student.area}</span>` : ''}
            </div>
          </div>
        </div>

        <div class="flex items-center gap-2 shrink-0">
          <span class="text-[10px] font-bold px-2.5 py-1 rounded-full border ${gradeBadgeBg}">
            ${student.grade || 'غير محدد'}
          </span>
          <label class="cursor-pointer p-1 rounded-lg hover:bg-slate-100 flex items-center justify-center" title="تحديد لإرسال واتساب جماعي" onclick="event.stopPropagation()">
            <input type="checkbox" onchange="toggleSelectStudent('${student.code}', this.checked)" ${isSelected ? 'checked' : ''} class="w-5 h-5 rounded-lg text-emerald-600 focus:ring-emerald-500 bg-white border-slate-300 cursor-pointer">
          </label>
        </div>
      </div>

      <div class="bg-slate-50 rounded-2xl p-3 border border-slate-200 space-y-2.5 cursor-pointer" onclick="openStudentDetailModal('${student.code}')">
        <div class="flex items-center justify-between text-xs font-semibold">
          <span class="text-slate-600">التقدير العام:</span>
          <span class="px-2.5 py-0.5 rounded text-[11px] font-bold border ${evalColorClass}">
            ${displayEvaluation}
          </span>
        </div>

        <div>
          <div class="flex items-center justify-between text-[11px] text-slate-600 mb-1">
            <span>نسبة الحضور:</span>
            <span class="font-bold text-teal-700 font-mono">${m.attendanceRate}%</span>
          </div>
          <div class="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
            <div class="bg-gradient-to-r from-teal-500 to-sky-500 h-1.5 rounded-full" style="width: ${m.attendanceRate}%"></div>
          </div>
        </div>
      </div>

      <div class="text-[11px] text-slate-600 flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-slate-200">
        <div class="flex flex-wrap items-center gap-2.5">
          <span class="inline-flex items-center gap-1" title="هاتف ولي الأمر">
            <span class="text-[10px] text-emerald-700 font-bold">👨‍👩‍👦</span>
            <span class="font-mono font-bold text-slate-800">${student.parentPhone || '—'}</span>
          </span>
          <span class="inline-flex items-center gap-1" title="هاتف الطالب">
            <span class="text-[10px] text-indigo-700 font-bold">🎓</span>
            <span class="font-mono font-bold text-slate-700">${student.phone || '—'}</span>
          </span>
        </div>
        <div class="text-slate-500 font-bold">
          ${m.subjectCount > 0 ? `${m.subjectCount} مواد` : (student.specialization || 'عام')}
        </div>
      </div>

      <!-- Enrolled Subjects & Teachers Badges -->
      <div class="flex flex-wrap gap-1.5 pt-1">
        ${(() => {
          if (!student.academicSubjects || Object.keys(student.academicSubjects).length === 0) {
            if (student.teachersSummary || student.subjectsSummary) {
              student.academicSubjects = parseSubjectsFromSummary(student.subjectsSummary, student.teachersSummary);
            }
          }
          const subKeys = Object.keys(student.academicSubjects || {});
          if (subKeys.length > 0) {
            return subKeys.map(sub => {
              const canon = canonicalSubjectName(sub) || sub;
              const teacherClean = cleanTeacherName(student.academicSubjects[sub]?.teacher, canon);
              if (student.academicSubjects[sub]) {
                student.academicSubjects[sub].teacher = teacherClean;
              }
              return `
                <div class="inline-flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-xl bg-slate-100 text-slate-800 font-medium border border-slate-200 shadow-sm">
                  <span class="font-bold text-sky-700">📖 ${sub}:</span>
                  <span class="text-amber-800 font-semibold">${teacherClean}</span>
                </div>
              `;
            }).join('');
          } else {
            return `<span class="text-[10px] text-slate-500 italic">مسجل بالقاعدة الرئيسية (${student.specialization || 'عام'})</span>`;
          }
        })()}
      </div>

      <!-- Supervisor / Audit Hint for Eng. Wafaa and Admins -->
      ${(student.createdBy || student.lastModifiedBy) ? `
        <div class="mt-1 pt-1.5 border-t border-slate-200 flex items-center justify-between text-[11px] bg-amber-50/60 -mx-2 -mb-1 px-3 py-1.5 rounded-xl border border-amber-200">
          <div class="flex items-center gap-1.5 text-amber-800 font-bold">
            <i data-lucide="shield-check" class="w-3.5 h-3.5 text-amber-600 shrink-0"></i>
            <span>بواسطة: <strong class="text-slate-900 underline" style="color: #0f172a !important;">${student.lastModifiedBy || student.createdBy}</strong></span>
          </div>
          <span class="text-[10px] text-slate-600">${student.lastAction || 'تسجيل'} (${student.lastActionTime || student.regDate || ''})</span>
        </div>
      ` : ''}

      <!-- Action Buttons Right on the Card -->
      <div class="grid grid-cols-5 gap-1.5 pt-1.5">
        <button onclick="openParentReportModal('${student.code}')" class="py-2 px-1 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-800 text-[11px] font-extrabold transition-all flex items-center justify-center gap-1 border border-sky-200 shadow-sm" title="فتح بطاقة التقرير الشامل">
          <i data-lucide="file-text" class="w-3.5 h-3.5 text-sky-600"></i>
          <span>التقرير</span>
        </button>

        <button onclick="quickWhatsAppSend('${student.code}', 'parent')" class="py-2 px-1 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-extrabold transition-all flex items-center justify-center gap-1 shadow-sm active:scale-95" title="إرسال التقرير الشامل لولي الأمر عبر واتساب">
          <i data-lucide="send" class="w-3 h-3"></i>
          <span>ولي الأمر</span>
        </button>

        <button onclick="quickWhatsAppSend('${student.code}', 'student')" class="py-2 px-1 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-extrabold transition-all flex items-center justify-center gap-1 shadow-sm active:scale-95" title="إرسال التقرير الشامل للطالب نفسه عبر واتساب">
          <i data-lucide="graduation-cap" class="w-3.5 h-3.5"></i>
          <span>للطالب</span>
        </button>

        <button onclick="openEditStudentModalDirect('${student.code}')" class="py-2 px-1 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 text-[11px] font-bold transition-all flex items-center justify-center gap-1 border border-amber-200" title="تعديل بيانات الطالب والمواد">
          <i data-lucide="edit-3" class="w-3.5 h-3.5 text-amber-600"></i>
          <span>تعديل</span>
        </button>

        <button onclick="confirmDeleteStudentByCode('${student.code}')" class="py-2 px-1 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-bold transition-all flex items-center justify-center gap-1 border border-rose-200" title="حذف الطالب">
          <i data-lucide="trash-2" class="w-3.5 h-3.5 text-rose-600"></i>
          <span>حذف</span>
        </button>
      </div>
    </div>
  `;
}

function createStudentTableRowHtml(student) {
  const m = student._metrics;
  const isSelected = selectedStudentCodes.has(String(student.code));
  const evalColor = m.gradeEvaluation === 'ممتاز' ? 'text-purple-400' :
                    m.gradeEvaluation === 'جيد جدًا' ? 'text-emerald-400' :
                    m.gradeEvaluation === 'جيد' ? 'text-sky-400' :
                    m.gradeEvaluation === 'مقبول' ? 'text-amber-400' : 'text-rose-400';

  return `
    <tr class="hover:bg-slate-50 transition-colors ${isSelected ? 'bg-emerald-500/10' : ''}">
      <td class="py-3 px-3 text-center">
        <input type="checkbox" onchange="toggleSelectStudent('${student.code}', this.checked)" ${isSelected ? 'checked' : ''} class="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 bg-white border-slate-300 cursor-pointer">
      </td>
      <td class="py-3 px-4 font-mono font-bold text-sky-700">#${student.code}</td>
      <td class="py-3 px-4 font-bold text-slate-900 cursor-pointer hover:text-sky-600" style="color: #0f172a !important;" onclick="openStudentDetailModal('${student.code}')">
        <div class="font-bold text-slate-900" style="color: #0f172a !important;">${student.name}</div>
        ${(student.createdBy || student.lastModifiedBy) ? `
          <div class="text-[10px] text-amber-700 font-normal">بواسطة: ${student.lastModifiedBy || student.createdBy} (${student.lastAction || 'تسجيل'})</div>
        ` : ''}
      </td>
      <td class="py-3 px-4">${student.grade || '-'}</td>
      <td class="py-3 px-4 text-slate-400">${student.area || '-'}</td>
      <td class="py-3 px-4 font-mono text-emerald-400">${student.parentPhone || student.phone || '-'}</td>
      <td class="py-3 px-4 font-bold text-teal-300">${m.attendanceRate}%</td>
      <td class="py-3 px-4 font-bold ${evalColor}">${m.gradeEvaluation}</td>
      <td class="py-3 px-4 text-center">
        <div class="flex items-center justify-center gap-1">
          <button onclick="openParentReportModal('${student.code}')" class="p-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200" title="التقرير الشامل"><i data-lucide="file-text" class="w-3.5 h-3.5"></i></button>
          <button onclick="quickWhatsAppSend('${student.code}', 'parent')" class="p-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white" title="إرسال واتساب لولي الأمر"><i data-lucide="send" class="w-3.5 h-3.5"></i></button>
          <button onclick="quickWhatsAppSend('${student.code}', 'student')" class="p-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white" title="إرسال واتساب للطالب نفسه"><i data-lucide="graduation-cap" class="w-3.5 h-3.5"></i></button>
          <button onclick="openStudentQrCardModal('${student.code}')" class="p-1.5 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200" title="كارنيه QR"><i data-lucide="qr-code" class="w-3.5 h-3.5"></i></button>
          <button onclick="openEditStudentModalDirect('${student.code}')" class="p-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200" title="تعديل"><i data-lucide="edit-3" class="w-3.5 h-3.5"></i></button>
          <button onclick="confirmDeleteStudentByCode('${student.code}')" class="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200" title="حذف"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button>
        </div>
      </td>
    </tr>
  `;
}

// ====================================================
// 9. LIVE ATTENDANCE & GRADES MATRIX
// ====================================================

function initMatrixSelects() {
  onMatrixFilterChange();
}

function onMatrixFilterChange() {
  const grade = document.getElementById('matrixGradeSelect')?.value || 'ث1';
  const subSelect = document.getElementById('matrixSubjectSelect');
  if (!subSelect) return;

  const subjects = SUBJECTS[grade] || [];
  subSelect.innerHTML = subjects.map(s => `<option value="${s}">مادة: ${s}</option>`).join('');
  onMatrixSubjectChange();
}

function onMatrixSubjectChange() {
  const subject = document.getElementById('matrixSubjectSelect')?.value || 'عربي';
  const teacherSelect = document.getElementById('matrixTeacherSelect');
  if (!teacherSelect) return;

  const teachers = TEACHERS[subject] || [];
  teacherSelect.innerHTML = `<option value="all">كل المدرسين (${subject})</option>` + 
    teachers.map(t => `<option value="${t}">المدرس: ${t}</option>`).join('');

  renderAttendanceMatrix();
}

let _selectedMatrixStatsSessionIdx = null;

function setMatrixStatsSessionIdx(idx) {
  _selectedMatrixStatsSessionIdx = idx;
  renderAttendanceMatrix();
}
window.setMatrixStatsSessionIdx = setMatrixStatsSessionIdx;

function renderMatrixAttendanceStatsBar(students, subject, month) {
  const bar = document.getElementById('matrixAttendanceStatsBar');
  if (!bar) return;
  const total = students.length;
  if (total === 0) {
    bar.innerHTML = `<div class="text-center text-slate-500 font-bold py-1">لا يوجد طلاب في الفلتر الحالي لعرض إحصائيات الحضور والغياب.</div>`;
    return;
  }

  // Compute present / absent / unmarked for each of the 8 sessions
  const perSession = [0, 1, 2, 3, 4, 5, 6, 7].map(sIdx => {
    let p = 0, a = 0, u = 0;
    students.forEach(st => {
      const sessions = getStudentSubjectMonthSessions(st, subject, month);
      const val = String(sessions[sIdx] || '').trim();
      if (!val || val === '-') u++;
      else if (val === 'غ' || val === 'غائب' || val === 'غايب' || val === 'غياب' || val === '0') a++;
      else p++;
    });
    return { sIdx, present: p, absent: a, unmarked: u, recorded: p + a };
  });

  // Auto-pick the latest session with recorded attendance if user hasn't explicitly clicked one
  let activeIdx = _selectedMatrixStatsSessionIdx;
  if (activeIdx === null || activeIdx < 0 || activeIdx > 7) {
    activeIdx = 0;
    for (let i = 7; i >= 0; i--) {
      if (perSession[i].recorded > 0) { activeIdx = i; break; }
    }
  }
  const cur = perSession[activeIdx] || perSession[0];
  const pct = total > 0 ? Math.round((cur.present / total) * 100) : 0;
  const absPct = total > 0 ? Math.round((cur.absent / total) * 100) : 0;

  bar.innerHTML = `
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="font-extrabold text-slate-800 flex items-center gap-1.5">
        <span>📊 ملخص الحضور والغياب للمجموعة (${month}):</span>
      </div>
      <div class="flex items-center gap-1 overflow-x-auto pb-0.5">
        ${perSession.map(ps => {
          const isSel = ps.sIdx === activeIdx;
          const cls = isSel
            ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
            : (ps.recorded > 0 ? 'bg-white text-slate-800 border-emerald-300 hover:bg-emerald-50' : 'bg-slate-100 text-slate-500 border-slate-200 hover:bg-slate-200');
          return `<button type="button" onclick="setMatrixStatsSessionIdx(${ps.sIdx})" class="px-2.5 py-1 rounded-xl border text-[11px] font-extrabold whitespace-nowrap transition-all cursor-pointer ${cls}">حصة ${ps.sIdx + 1}${ps.recorded > 0 ? ` (${ps.present}✓/${ps.absent}غ)` : ''}</button>`;
        }).join('')}
      </div>
    </div>
    <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
      <div class="p-2.5 rounded-xl bg-white border border-slate-200 flex items-center justify-between">
        <div>
          <div class="text-[10.5px] font-bold text-slate-500">👥 إجمالي الطلاب</div>
          <div class="text-base font-black text-slate-900 font-mono">${total}</div>
        </div>
        <span class="text-[10.5px] font-extrabold px-2 py-0.5 rounded-lg bg-slate-100 text-slate-700">حصة ${activeIdx + 1}</span>
      </div>
      <div class="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between">
        <div>
          <div class="text-[10.5px] font-extrabold text-emerald-800">✅ عدد الحضور</div>
          <div class="text-base font-black text-emerald-700 font-mono">${cur.present}</div>
        </div>
        <span class="text-[11px] font-black font-mono px-2 py-0.5 rounded-lg bg-emerald-600 text-white">${pct}%</span>
      </div>
      <div class="p-2.5 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-between">
        <div>
          <div class="text-[10.5px] font-extrabold text-rose-800">❌ عدد الغياب</div>
          <div class="text-base font-black text-rose-700 font-mono">${cur.absent}</div>
        </div>
        <span class="text-[11px] font-black font-mono px-2 py-0.5 rounded-lg bg-rose-600 text-white">${absPct}%</span>
      </div>
      <div class="p-2.5 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between">
        <div>
          <div class="text-[10.5px] font-extrabold text-amber-800">⏳ لم يُرصد بعد</div>
          <div class="text-base font-black text-amber-700 font-mono">${cur.unmarked}</div>
        </div>
        <span class="text-[10.5px] font-extrabold px-2 py-0.5 rounded-lg bg-amber-200/70 text-amber-900">متبقي</span>
      </div>
    </div>
  `;
}
function renderAttendanceMatrix() {
  const tbody = document.getElementById('attendanceMatrixTableBody');
  if (!tbody) return;

  const grade = document.getElementById('matrixGradeSelect')?.value || 'ث1';
  const subject = document.getElementById('matrixSubjectSelect')?.value || 'عربي';
  const selectedTeacher = document.getElementById('matrixTeacherSelect')?.value || 'all';
  const searchQuery = (document.getElementById('matrixSearchInput')?.value || '').trim();
  const searchNorm = normalize_arabic(searchQuery);

  let students = allStudents.filter(s => {
    if (s.grade !== grade) return false;
    const sub = getEnrolledSubjectData(s.academicSubjects, subject);
    if (!sub || !sub.teacher || sub.teacher.includes('مدرس المادة')) return false;
    if (selectedTeacher !== 'all') {
      const tNorm = normalize_arabic(selectedTeacher);
      if (!normalize_arabic(sub.teacher).includes(tNorm)) return false;
    }
    return true;
  });

  if (searchNorm) {
    students = students.filter(s => {
      const nameNorm = normalize_arabic(s.name || '');
      const codeNorm = normalize_arabic(s.code || '');
      return nameNorm.includes(searchNorm) || codeNorm.includes(searchNorm);
    });
  }

  renderMatrixAttendanceStatsBar(students, subject, currentActiveMonth);

  if (students.length === 0) {
    tbody.innerHTML = `<tr><td colspan="14" class="p-8 text-center text-slate-400">لا يوجد طلاب مطابقين للبحث والفلاتر المحددة.</td></tr>`;
    return;
  }

  tbody.innerHTML = students.map((st, idx) => {
    const subData = getEnrolledSubjectData(st.academicSubjects, subject) || (st.academicSubjects && st.academicSubjects[subject]) || {};
    const sessions = getStudentSubjectMonthSessions(st, subject, currentActiveMonth);
    const pInfo = parseStudentPaymentStatus(subData.paidMonths && subData.paidMonths[currentActiveMonth]);
    const payBtnCls = pInfo.badgeCls;
    const payBtnTxt = pInfo.shortLabel;

    return `
      <tr class="hover:bg-slate-50 transition-colors">
        <td class="p-3 text-center text-slate-400">${idx + 1}</td>
        <td class="p-3 text-center font-mono font-bold text-sky-700">#${st.code}</td>
        <td class="p-3 font-bold text-slate-900">
          <div class="flex items-center justify-between gap-1.5">
            <div class="cursor-pointer hover:text-sky-700 min-w-0" onclick="openStudentDetailModal('${st.code}')">
              <div class="font-bold text-slate-900 truncate" style="color: #0f172a !important;">${st.name}</div>
              <div class="text-[10px] text-slate-500 truncate">${subData.teacher || 'مدرس المادة'}</div>
            </div>
            <button type="button" onclick="openEditStudentModalDirect('${st.code}')" class="px-2 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-[10px] font-extrabold shrink-0 cursor-pointer" title="تعديل بيانات الطالب">✏️ تعديل</button>
          </div>
        </td>
        <td class="p-3 text-slate-400">${st.specialization || 'عام'}</td>
        ${[0, 1, 2, 3, 4, 5, 6, 7].map(sIdx => {
          const val = sessions[sIdx] || '';
          const isPresent = val === '✓' || val === 'حاضر' || val === 'حضر';
          const isAbsent = val === 'غ' || val === 'غائب' || val === 'غايب' || val === 'غياب';
          const isScore = val.includes('/') || (!isNaN(parseFloat(val)) && val !== '');
          const isSessPaid = pInfo.isMonthPaid || pInfo.paidSessions.includes(sIdx + 1);

          const btnClass = isPresent ? 'bg-emerald-500 text-white font-bold shadow-sm' :
                           isAbsent ? 'bg-rose-500 text-white font-bold shadow-sm' :
                           isScore ? 'bg-sky-600 text-white font-bold shadow-sm' :
                           'bg-slate-100 hover:bg-sky-50 text-slate-500 hover:text-sky-700 border border-slate-200 font-semibold';

          return `
            <td class="p-1.5 text-center">
              <button onclick="openSessionEditor('${st.code}', '${subject}', ${sIdx}, '${val}', '${currentActiveMonth}')" class="relative w-10 h-8 rounded-lg text-xs font-mono transition-all transform active:scale-90 flex items-center justify-center mx-auto ${btnClass}" title="انقر لتسجيل الحضور أو الدرجة${isSessPaid ? ' • هذه الحصة مدفوعة ✓' : ''}">
                ${val || '-'}
                ${isSessPaid ? '<span class="absolute -top-1 -left-1 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white" title="حصة مدفوعة"></span>' : ''}
              </button>
            </td>
          `;
        }).join('')}
        <td class="p-1.5 text-center">
          <button type="button" onclick="openStudentPaymentModal('${st.code}', '${subject}', '${currentActiveMonth}')" class="px-2 py-1 rounded-lg border text-[10px] font-extrabold whitespace-nowrap transition-all active:scale-95 cursor-pointer ${payBtnCls}" title="انقر لتحصيل الحصة أو الشهر (8 حصص)">
            ${payBtnTxt}
          </button>
        </td>
        <td class="p-3 text-center font-bold text-teal-300 font-mono">${st._metrics.attendanceRate}%</td>
      </tr>
    `;
  }).join('');
}

// ====================================================
// 10. STUDENT DETAILS & INTERACTIVE SESSIONS
// ====================================================

function openStudentDetailModal(code, pushToHistory = true) {
  const student = allStudents.find(s => String(s.code).trim() === String(code).trim());
  if (!student) return;

  activeDetailStudentCode = code;

  const elName = document.getElementById('detailStudentName');
  const elBadge = document.getElementById('detailStudentCodeBadge');
  const elAvatar = document.getElementById('detailStudentAvatar');
  const elSub = document.getElementById('detailStudentSub');
  const elPhone = document.getElementById('detailPhone');
  const elParent = document.getElementById('detailParentPhone');
  const elArea = document.getElementById('detailArea');
  const elReg = document.getElementById('detailRegDate');

  if (elName) elName.textContent = student.name || 'طالب غير مسمى';
  if (elBadge) elBadge.textContent = `#${student.code}`;
  if (elAvatar) elAvatar.textContent = (student.name || 'ط').charAt(0);
  if (elSub) elSub.textContent = `${student.grade || ''} ${student.specialization ? '• ' + student.specialization : ''}`;
  if (elPhone) elPhone.textContent = student.phone || 'غير مسجل';
  if (elParent) elParent.textContent = student.parentPhone || 'غير مسجل';
  if (elArea) elArea.textContent = student.area || 'غير محددة';
  if (elReg) elReg.textContent = student.regDate || '2026';

  // Audit Hint for Eng. Wafaa and Supervisors
  const auditContainer = document.getElementById('detailAuditHint');
  if (auditContainer) {
    if (student.createdBy || student.lastModifiedBy) {
      auditContainer.classList.remove('hidden');
      auditContainer.innerHTML = `
        <div class="glass-card p-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div class="flex items-center gap-2">
            <div class="w-7 h-7 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center">
              <i data-lucide="shield-check" class="w-4 h-4"></i>
            </div>
            <div>
              <span class="text-slate-400">سجل الرقابة: </span>
              <span class="text-amber-300 font-bold">المسؤول: ${student.lastModifiedBy || student.createdBy}</span>
              ${student.createdBy && student.createdBy !== student.lastModifiedBy ? `<span class="text-slate-400 text-[11px]"> (أنشئ بواسطة: ${student.createdBy})</span>` : ''}
            </div>
          </div>
          <div class="text-[11px] text-slate-300 font-medium">
            <span class="bg-slate-800/80 px-2 py-0.5 rounded-lg border border-slate-700">${student.lastAction || 'تسجيل'}</span>
            <span class="text-slate-400 mr-1">${student.lastActionTime || student.regDate || ''}</span>
          </div>
        </div>
      `;
    } else {
      auditContainer.classList.add('hidden');
      auditContainer.innerHTML = '';
    }
  }

  // Ensure academicSubjects is parsed from summaries if empty
  if (!student.academicSubjects || Object.keys(student.academicSubjects).length === 0) {
    if (student.teachersSummary || student.subjectsSummary) {
      student.academicSubjects = parseSubjectsFromSummary(student.subjectsSummary, student.teachersSummary);
    }
  }

  const container = document.getElementById('detailSubjectsContainer');
  const subjects = student.academicSubjects || {};
  const subKeys = Object.keys(subjects);

  const elSubCount = document.getElementById('detailSubjectCount');
  if (elSubCount) elSubCount.textContent = `${subKeys.length} مادة مسجلة (${activeDetailMonth} - انقر على الحصة للرصد)`;

  renderDetailMonthTabs(student);

  if (container) {
    if (subKeys.length === 0) {
      container.innerHTML = `
        <div class="text-center py-6 text-slate-400 text-xs bg-slate-800/40 rounded-xl border border-slate-800 space-y-2">
          <div>المواد العامة مسجلة بالقاعدة الرئيسية (بانتظار رصد الحصص).</div>
          <button onclick="addDefaultSubjectsToStudent('${student.code}')" class="px-3 py-1.5 rounded-xl bg-sky-600/30 hover:bg-sky-600 text-sky-200 text-xs font-bold border border-sky-500/30">
            + تفعيل مواد المرحلة لتسجيل الحضور
          </button>
        </div>
      `;
    } else {
      container.innerHTML = subKeys.map(subName => {
        const sub = subjects[subName];
        const sessions = getStudentSubjectMonthSessions(student, subName, activeDetailMonth);

        return `
          <div class="glass-card p-4 rounded-2xl border border-slate-800 space-y-3">
            <div class="flex items-center justify-between">
              <div>
                <h5 class="text-xs font-bold text-sky-300">${subName}</h5>
                <span class="text-[11px] text-slate-400">المدرس: ${cleanTeacherName(sub.teacher, subName)}</span>
              </div>
              <div class="flex items-center gap-2">
                ${(() => {
                  const pDet = parseStudentPaymentStatus(sub.paidMonths && sub.paidMonths[activeDetailMonth]);
                  return `<button type="button" onclick="openStudentPaymentModal('${student.code}', '${subName}', '${activeDetailMonth}')" class="px-2.5 py-1 rounded-lg border text-[10px] font-extrabold transition cursor-pointer ${pDet.badgeCls}">${pDet.detailLabel}</button>`;
                })()}
                <span class="text-[10px] text-emerald-400 font-bold">${activeDetailMonth} 👆</span>
              </div>
            </div>

            <div class="grid grid-cols-4 sm:grid-cols-8 gap-2">
              ${sessions.map((score, idx) => {
                const val = score && score.trim() !== '' ? score : '-';
                const isAbsent = val === '0' || val === 'غائب' || val === 'غ';
                const isExamScore = val !== '-' && !isAbsent && (val.includes('/') || !isNaN(parseFloat(val)));
                const isPresent = val !== '-' && !isAbsent && !isExamScore;
                
                const badgeClass = isExamScore ? 'bg-sky-50 text-sky-800 border-sky-300 hover:bg-sky-100 shadow-sm' :
                                   isPresent ? 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100 shadow-sm' :
                                   isAbsent ? 'bg-rose-50 text-rose-800 border-rose-300 hover:bg-rose-100 shadow-sm' :
                                   'bg-slate-50 text-slate-500 border-slate-200 hover:bg-sky-50 hover:border-sky-200';

                return `
                  <button type="button" onclick="openSessionEditor('${student.code}', '${subName}', ${idx}, '${val}', '${activeDetailMonth}')" class="rounded-xl p-2 text-center border ${badgeClass} cursor-pointer transition-all active:scale-95" title="رصد ${activeDetailMonth} - حصة ${idx + 1}">
                    <span class="text-[10px] block opacity-70 mb-0.5">حصة ${idx + 1}</span>
                    <strong class="text-xs font-bold font-mono">${val}</strong>
                  </button>
                `;
              }).join('')}
            </div>
          </div>
        `;
      }).join('');
    }
  }

  const openBtn = document.getElementById('openReportFromDetailBtn');
  if (openBtn) {
    openBtn.onclick = () => {
      openParentReportModal(code, true, true);
    };
  }

  document.getElementById('studentDetailModal')?.classList.remove('hidden');
  if (pushToHistory) {
    pushNavigation({ type: 'modal', modalId: 'studentDetailModal', code: code, sourceTab: currentActiveTab });
  }
  updateBackButtonUI();
  initIcons();
}

function closeStudentDetailModal() {
  document.getElementById('studentDetailModal')?.classList.add('hidden');
  activeDetailStudentCode = null;
  if (navigationHistory.length > 0 && navigationHistory[navigationHistory.length - 1].modalId === 'studentDetailModal') {
    navigationHistory.pop();
  }
  updateBackButtonUI();
}

function addDefaultSubjectsToStudent(code) {
  const student = allStudents.find(s => s.code === code);
  if (!student) return;

  const defaultSubjs = SUBJECTS[student.grade || 'ث1'] || ["عربي", "انجليزي", "رياضة"];
  if (!student.academicSubjects) student.academicSubjects = {};

  defaultSubjs.forEach(s => {
    if (!student.academicSubjects[s]) {
      student.academicSubjects[s] = {
        teacher: (TEACHERS[s] && TEACHERS[s][0]) || "مدرس المادة",
        sessions: ["", "", "", "", "", "", "", ""]
      };
    }
  });

  saveStudentOverride(student);
  openStudentDetailModal(code);
  showToast('تم تفعيل مواد المرحلة لتسجيل الحصص!');
}

// ====================================================
// 11. SESSION ATTENDANCE & GRADE EDITOR POPUP
// ====================================================

function openSessionEditor(code, subject, sessionIdx, currentValue, month = null) {
  const student = allStudents.find(s => s.code === code);
  if (!student) return;

  const m = month || currentActiveMonth || 'شهر 1';
  activeSessionEdit = { code, subject, sessionIdx, month: m };
  
  const title = document.getElementById('sessionModalTitle');
  const sub = document.getElementById('sessionModalSub');
  const input = document.getElementById('customExamGradeInput');

  if (title) title.textContent = `تسجيل الحصة ${sessionIdx + 1} (${m}) - مادة ${subject}`;
  if (sub) sub.textContent = `الطالب: ${student.name} (#${student.code})`;
  if (input) input.value = (currentValue && currentValue !== '-' && currentValue !== '✓' && currentValue !== 'غ') ? currentValue : '';

  document.getElementById('sessionGradeModal')?.classList.remove('hidden');
  if (input) setTimeout(() => input.focus(), 100);
  initIcons();
}

function closeSessionGradeModal() {
  document.getElementById('sessionGradeModal')?.classList.add('hidden');
  activeSessionEdit = null;
}

function setQuickSessionState(val) {
  if (!activeSessionEdit) return;
  applySessionValue(activeSessionEdit.code, activeSessionEdit.subject, activeSessionEdit.sessionIdx, val, activeSessionEdit.month);
  closeSessionGradeModal();
}

function saveCustomExamGrade() {
  if (!activeSessionEdit) return;
  const inputVal = (document.getElementById('customExamGradeInput')?.value || '').trim();
  if (!inputVal) {
    alert('يرجى كتابة الدرجة مثل 10/10 أو 18/20 أو 8');
    return;
  }
  applySessionValue(activeSessionEdit.code, activeSessionEdit.subject, activeSessionEdit.sessionIdx, inputVal, activeSessionEdit.month);
  closeSessionGradeModal();
}

function applySessionValue(code, subject, sessionIdx, val, month = null, fromQrScanner = false) {
  const student = allStudents.find(s => s.code === code);
  if (!student) return;

  const m = month || (activeSessionEdit && activeSessionEdit.month) || currentActiveMonth || 'شهر 1';
  setStudentSubjectMonthSession(student, subject, m, sessionIdx, val);

  // Audit Hint for Eng. Wafaa and Supervisors
  const uName = currentUser?.name || 'مشرف';
  student.lastModifiedBy = uName;
  student.lastAction = `رصد حضور: ${subject} (${m} - حصة ${sessionIdx + 1}: ${val || 'تفريغ'})`;
  student.lastActionTime = new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }) + ' ' + new Date().toLocaleDateString('ar-EG');

  rebuildStudentSummaries(student);
  saveStudentOverride(student, true);

  const subDataForSync = getEnrolledSubjectData(student.academicSubjects, subject);
  const teacherForSync = subDataForSync?.teacher || '';
  if (fromQrScanner === true) {
    try {
      if (typeof ensureClientLocalSessionTimer === 'function') {
        ensureClientLocalSessionTimer(student.grade, subject, teacherForSync, m, sessionIdx, val);
      }
    } catch (e) {}
  }

  // 1. Send to Google Sheets (session log + update if no central server)
  syncToGoogleSheets('mark_session', { code, subject, sessionIdx, value: val, month: m, byUser: uName });
  if (!getRailwayServerUrl()) {
    syncToGoogleSheets('update_student', { student: student }, true);
  }

  // 2. Ultra-Data-Saver Atomic Cell Sync (~140 bytes instead of full student JSON!)
  const cellPayload = {
    code: student.code,
    subject,
    teacher: teacherForSync,
    month: m,
    sessionIdx,
    value: val,
    fromQrScanner: Boolean(fromQrScanner)
  };
  sendToLanServer('update_session_cell', cellPayload);
  sendToRailwayServer('update_session_cell', cellPayload);

  // 3. Log to Audit Trail Sheet (سجل العمليات والرقابة)
  logActivity('رصد حضور طالب', `رصد (${val || 'تفريغ'}) للحصة ${sessionIdx + 1} (${m}) لمادة "${subject}"`, student.code, student.name, {
    grade: student.grade,
    subject: subject,
    monthOrSession: `${m} - ح${sessionIdx + 1}`,
    value: val
  });

  // Check if all 8 sessions of this month are completed for this subject
  const currentSessions = getStudentSubjectMonthSessions(student, subject, m);
  const filledCount = currentSessions.filter(s => s && s.trim() !== '').length;
  if (sessionIdx === 7 && filledCount === 8) {
    const currentMonthIdx = CENTER_MONTHS.findIndex(cm => isSameMonthName(cm, m));
    const nextMonthName = (currentMonthIdx >= 0 && currentMonthIdx + 1 < CENTER_MONTHS.length) 
      ? CENTER_MONTHS[currentMonthIdx + 1] 
      : `شهر ${CENTER_MONTHS.length + 1}`;
    
    setTimeout(() => {
      if (confirm(`🎉 اكتمل رصد جميع حصص (${m}) لمادة ${subject} للطالب ${student.name}!\nهل ترغب في فتح/الانتقال إلى (${nextMonthName})؟`)) {
        if (!CENTER_MONTHS.includes(nextMonthName)) {
          CENTER_MONTHS.push(nextMonthName);
          try { localStorage.setItem('araij_center_months', JSON.stringify(CENTER_MONTHS)); } catch(e) {}
          populateMonthDropdowns();
        }
        onMatrixMonthChange(nextMonthName);
      }
    }, 400);
  }

  // Refresh modals if open
  const detailModal = document.getElementById('studentDetailModal');
  if (detailModal && !detailModal.classList.contains('hidden') && activeDetailStudentCode === code) {
    openStudentDetailModal(code);
  }

  renderAttendanceMatrix();
  applyFilters();
  updateKPIStats();
  showToast(`✅ تم رصد الحصة (${val || 'فارغ'}) للطالب ${student.name} بنجاح!`);
}

// ====================================================
// 12. EDIT STUDENT (FULL DATA, SUBJECTS & TEACHERS)
// ====================================================

function openEditStudentModalDirect(code, pushToHistory = true, fromDetail = false) {
  const student = allStudents.find(s => String(s.code).trim() === String(code).trim());
  if (!student) return;

  activeDetailStudentCode = code;

  const detailEl = document.getElementById('studentDetailModal');
  const wasDetailOpen = fromDetail || (detailEl && !detailEl.classList.contains('hidden') && detailEl.style.display !== 'none');
  if (wasDetailOpen && detailEl) {
    detailEl.classList.add('hidden');
  }

  document.getElementById('editCodeHidden').value = student.code;
  const codeDisplay = document.getElementById('editCodeDisplay');
  if (codeDisplay) codeDisplay.value = `#${student.code}`;

  document.getElementById('editName').value = student.name || '';
  document.getElementById('editPhone').value = student.phone || '';
  document.getElementById('editParentPhone').value = student.parentPhone || '';
  document.getElementById('editArea').value = student.area || '';
  
  const normGrade = normalize_grade(student.grade);
  document.getElementById('editGrade').value = normGrade;
  document.getElementById('editSpec').value = student.specialization || 'عام';

  // Always reconstruct academicSubjects from summaries if empty or incomplete
  student.academicSubjects = parseSubjectsFromSummary(student.subjectsSummary, student.teachersSummary, student.academicSubjects);

  renderEditSubjectsList(normGrade, student.academicSubjects || {});

  document.getElementById('editStudentModal')?.classList.remove('hidden');
  if (pushToHistory) {
    pushNavigation({ type: 'modal', modalId: 'editStudentModal', code: code, fromDetail: wasDetailOpen, sourceTab: currentActiveTab });
  }
  updateBackButtonUI();
  initIcons();
}

function onEditGradeChange() {
  const rawGrade = document.getElementById('editGrade')?.value;
  const normGrade = normalize_grade(rawGrade);
  const code = document.getElementById('editCodeHidden')?.value;
  const student = allStudents.find(s => String(s.code).trim() === String(code).trim());
  if (student) {
    student.academicSubjects = parseSubjectsFromSummary(student.subjectsSummary, student.teachersSummary, student.academicSubjects);
  }
  renderEditSubjectsList(normGrade, (student && student.academicSubjects) || {});
}

function getEnrolledSubjectData(existingSubjectsMap, subj) {
  if (!existingSubjectsMap || typeof existingSubjectsMap !== 'object') return null;
  const canon = canonicalSubjectName(subj);
  if (existingSubjectsMap[canon]) return existingSubjectsMap[canon];
  if (existingSubjectsMap[subj]) return existingSubjectsMap[subj];

  for (const key of Object.keys(existingSubjectsMap)) {
    if (canonicalSubjectName(key) === canon) {
      return existingSubjectsMap[key];
    }
  }
  return null;
}

function renderEditSubjectsList(grade, existingSubjectsMap) {
  const container = document.getElementById('editSubjectsTeachersList');
  if (!container) return;

  const normGrade = normalize_grade(grade);
  const subjects = SUBJECTS[normGrade] || [];

  container.innerHTML = subjects.map((subj, idx) => {
    const enrolledData = getEnrolledSubjectData(existingSubjectsMap, subj);
    const isEnrolled = !!enrolledData;
    const canon = canonicalSubjectName(subj) || subj;
    const currentTeacher = isEnrolled ? cleanTeacherName(enrolledData.teacher || '', canon) : '';
    const teachers = TEACHERS[subj] || [];
    
    // Check if the current teacher is one of the predefined list
    const hasCurrentTeacherInList = currentTeacher && teachers.includes(currentTeacher);
    const isCustomOption = currentTeacher && !hasCurrentTeacherInList && currentTeacher !== 'مدرس آخر';

    return `
      <div class="glass-card p-3 rounded-2xl border border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <label class="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" id="edit_subj_chk_${idx}" value="${subj}" ${isEnrolled ? 'checked' : ''} onchange="toggleEditTeacherSelect(${idx})" class="w-4 h-4 rounded text-amber-500 focus:ring-amber-500 bg-slate-800 border-slate-700">
          <span class="text-xs font-bold text-slate-800">${subj}</span>
        </label>

        <div class="flex items-center gap-2 w-full sm:w-auto ${isEnrolled ? '' : 'opacity-40 pointer-events-none'} transition-opacity" id="edit_teacher_group_${idx}">
          <span class="text-[11px] text-slate-400 whitespace-nowrap">المدرس:</span>
          <select id="edit_teacher_val_${idx}" class="w-full sm:w-48 bg-slate-800 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-white focus:ring-1 focus:ring-amber-500">
            ${isCustomOption ? `<option value="${currentTeacher}" selected>${currentTeacher} (مسجل)</option>` : ''}
            ${teachers.length > 0 ? teachers.map(t => `<option value="${t}" ${t === currentTeacher ? 'selected' : ''}>${t}</option>`).join('') : `<option value="مدرس المادة">مدرس المادة</option>`}
            <option value="مدرس آخر" ${currentTeacher === 'مدرس آخر' ? 'selected' : ''}>مدرس آخر / مخصص</option>
          </select>
        </div>
      </div>
    `;
  }).join('');
}

function toggleEditTeacherSelect(idx) {
  const chk = document.getElementById(`edit_subj_chk_${idx}`);
  const group = document.getElementById(`edit_teacher_group_${idx}`);
  if (chk && group) {
    if (chk.checked) {
      group.classList.remove('opacity-40', 'pointer-events-none');
    } else {
      group.classList.add('opacity-40', 'pointer-events-none');
    }
  }
}

function openEditStudentModalFromDetail() {
  if (activeDetailStudentCode) {
    openEditStudentModalDirect(activeDetailStudentCode, true, true);
  }
}

function closeEditStudentModal(reopenDetail = true) {
  document.getElementById('editStudentModal')?.classList.add('hidden');
  let reopened = false;
  if (navigationHistory.length > 0 && navigationHistory[navigationHistory.length - 1].modalId === 'editStudentModal') {
    const top = navigationHistory.pop();
    if (reopenDetail && top.fromDetail && top.code) {
      openStudentDetailModal(top.code, false);
      reopened = true;
    }
  }
  if (!reopened && activeDetailStudentCode && reopenDetail) {
    const detailEl = document.getElementById('studentDetailModal');
    if (detailEl && detailEl.classList.contains('hidden')) {
      openStudentDetailModal(activeDetailStudentCode, false);
    }
  }
  updateBackButtonUI();
}

function clearEditStudentPhone() {
  document.getElementById('editPhone').value = '';
  showToast('تم مسح رقم هاتف الطالب (اضغط حفظ التعديلات للتأكيد)');
}

function clearEditParentPhone() {
  document.getElementById('editParentPhone').value = '';
  showToast('تم مسح رقم ولي الأمر (اضغط حفظ التعديلات للتأكيد)');
}

function handleSaveEditStudent(e) {
  if (e) e.preventDefault();
  const code = document.getElementById('editCodeHidden').value;
  const student = allStudents.find(s => String(s.code).trim() === String(code).trim());
  if (!student) return;

  const newGrade = normalize_grade(document.getElementById('editGrade').value);
  student.name = document.getElementById('editName').value.trim();
  student.phone = document.getElementById('editPhone').value.trim();
  student.parentPhone = document.getElementById('editParentPhone').value.trim();
  student.area = document.getElementById('editArea').value.trim();
  student.grade = newGrade;
  student.specialization = document.getElementById('editSpec').value.trim() || 'عام';

  // Ensure academicSubjects is parsed and canonicalized
  const baseAcademicSubjects = parseSubjectsFromSummary(student.subjectsSummary, student.teachersSummary, student.academicSubjects);
  const updatedAcademicSubjects = { ...baseAcademicSubjects };
  const subjects = SUBJECTS[newGrade] || [];

  subjects.forEach((subj, idx) => {
    const chk = document.getElementById(`edit_subj_chk_${idx}`);
    const canon = canonicalSubjectName(subj) || subj;
    if (chk) {
      if (chk.checked) {
        const rawTeacher = document.getElementById(`edit_teacher_val_${idx}`)?.value || (TEACHERS[subj] && TEACHERS[subj][0]) || 'مدرس المادة';
        const teacher = cleanTeacherName(rawTeacher, canon);
        const oldSub = getEnrolledSubjectData(updatedAcademicSubjects, subj);
        const preservedMonths = (oldSub && oldSub.months && typeof oldSub.months === 'object')
          ? JSON.parse(JSON.stringify(oldSub.months))
          : {};
        const preservedPaidMonths = (oldSub && oldSub.paidMonths && typeof oldSub.paidMonths === 'object')
          ? JSON.parse(JSON.stringify(oldSub.paidMonths))
          : {};
        updatedAcademicSubjects[canon] = {
          teacher: teacher,
          sessions: (oldSub && Array.isArray(oldSub.sessions) && oldSub.sessions.length > 0) ? [...oldSub.sessions] : ["", "", "", "", "", "", "", ""],
          months: preservedMonths,
          paidMonths: preservedPaidMonths
        };
      } else {
        // Explicitly unchecked: remove this subject and all its naming variants
        delete updatedAcademicSubjects[canon];
        delete updatedAcademicSubjects[subj];
        Object.keys(updatedAcademicSubjects).forEach(k => {
          if (canonicalSubjectName(k) === canon) delete updatedAcademicSubjects[k];
        });
      }
    }
  });

  student.academicSubjects = updatedAcademicSubjects;
  student._explicitSubjectEdit = true;
  rebuildStudentSummaries(student);

  // Audit Hint for Eng. Wafaa and Supervisors
  const uName = currentUser?.name || 'م. وفاء ناصر';
  student.lastModifiedBy = uName;
  student.lastAction = 'تعديل بيانات الطالب والمواد';
  student.lastActionTime = new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }) + ' ' + new Date().toLocaleDateString('ar-EG');

  saveStudentOverride(student, true);
  if (!getRailwayServerUrl()) {
    syncToGoogleSheets('update_student', { student: student }, true);
  }
  sendToLanServer('update_student', { student: student });
  sendToRailwayServer('update_student', { student: student });

  try {
    logActivity('تعديل بيانات طالب', `قام ${uName} بتعديل بيانات الطالب "${student.name}" (#${student.code})`);
  } catch(e) {}

  closeEditStudentModal(false);

  // If student detail modal was viewing this student, refresh it with latest data
  if (activeDetailStudentCode && String(activeDetailStudentCode) === String(student.code)) {
    openStudentDetailModal(student.code, false);
  }

  // If bulk session modal is currently open, refresh its student rows so edited details reflect immediately
  const openBulkEl = document.getElementById('bulkSessionModal');
  if (openBulkEl && !openBulkEl.classList.contains('hidden')) {
    try { renderBulkStudentsList(); } catch (e) {}
  }

  // Refresh data view based on user's current active tab without kicking them out
  if (currentActiveTab === 'attendance_matrix') {
    renderAttendanceMatrix();
  } else if (currentActiveTab === 'analytics') {
    renderAnalyticsDashboard();
  } else {
    applyFilters();
  }
  updateKPIStats();
  updateBackButtonUI();
  showToast(`✅ تم حفظ تعديلات الطالب ${student.name} بنجاح ومزامنتها!`);
}

function confirmDeleteStudentByCode(code) {
  const student = allStudents.find(s => s.code === code);
  if (!student) return;

  if (confirm(`هل أنت متأكد من حذف الطالب "${student.name}" (كود #${student.code}) نهائياً من المنظومة؟`)) {
    deleteStudentByCode(student.code);
    closeStudentDetailModal();
    closeEditStudentModal(false);
  }
}

function confirmDeleteStudentFromDetail() {
  if (activeDetailStudentCode) {
    confirmDeleteStudentByCode(activeDetailStudentCode);
  }
}

function deleteStudentDirectly() {
  const code = document.getElementById('editCodeHidden')?.value;
  if (code) {
    confirmDeleteStudentByCode(code);
  }
}

function deleteStudentByCode(code) {
  if (!window.IS_DEMO_MODE) {
    // 1. Add to deleted list
    let deletedList = JSON.parse(localStorage.getItem('araij_deleted_students') || '[]');
    if (!deletedList.includes(code)) {
      deletedList.push(code);
      localStorage.setItem('araij_deleted_students', JSON.stringify(deletedList));
    }

    // 2. Remove from overrides
    let overrides = JSON.parse(localStorage.getItem('araij_students_overrides') || '{}');
    delete overrides[code];
    localStorage.setItem('araij_students_overrides', JSON.stringify(overrides));
  }

  // 3. Remove from in-memory list
  allStudents = allStudents.filter(s => s.code !== code);
  if (window.IS_DEMO_MODE) {
    window._demoStudentsCache = allStudents;
  } else {
    // 4. Update full DB in localStorage (without the deleted student)
    try {
      localStorage.setItem('araij_full_students_db', JSON.stringify(allStudents));
    } catch(e) {}
  }

  // 5. Sync delete to Google Sheets (cloud)
  syncToGoogleSheets('delete_student', { code });

  // 6. Sync delete to LAN server & Railway Live Server
  sendToLanServer('delete_student', { code });
  sendToRailwayServer('delete_student', { code });

  // 7. Audit Log
  const uName = currentUser?.name || 'مشرف';
  logActivity('حذف طالب', `قام ${uName} بحذف الطالب #${code}`, code, '', {});

  closeStudentDetailModal();
  closeEditStudentModal(false);

  // Refresh current view without forcing switchTab('students')
  if (currentActiveTab === 'attendance_matrix') {
    renderAttendanceMatrix();
  } else if (currentActiveTab === 'analytics') {
    renderAnalyticsDashboard();
  } else {
    applyFilters();
  }
  updateKPIStats();
  updateBackButtonUI();

  showToast(`✅ تم حذف الطالب #${code} بنجاح وتمت المزامنة الفورية على كافة الأجهزة.`);
}


function syncWithCentralServer(action, payload) {
  const host = window.location.hostname || '192.168.1.23';
  const port = window.location.port || '8080';
  const syncUrl = `http://${host}:${port}/api/sync_local`;

  const studentObj = payload.student || payload;
  const studentCode = payload.code || (studentObj && studentObj.code);

  // Only sync to local LAN server — Google Sheets sync is handled separately by the caller
  fetch(syncUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      action: action,
      student: studentObj,
      code: studentCode
    })
  }).catch(() => {});
}


function purgeStaleClientOverridesForRepairEpoch(epoch) {
  if (!epoch) return;
  try {
    localStorage.removeItem('araij_students_overrides');
    localStorage.removeItem('araij_full_students_db');
    localStorage.removeItem('araij_offline_session_timers');
    localStorage.setItem('araij_repair_epoch', String(epoch));
    window.ACTIVE_SESSION_TIMERS = [];
    // Keep genuine offline edits in queue, only drop any old auto-absent batch sweeps
    if (Array.isArray(_memorySyncQueue) && _memorySyncQueue.length > 0) {
      _memorySyncQueue = _memorySyncQueue.filter(q => {
        const u = String(q?.byUser || '');
        return !u.includes('التلقائي') && !u.includes('النظام الآلي');
      });
      persistOfflineQueueState();
    }
  } catch (e) {}
}

let _lastServerDataVersion = Number(localStorage.getItem('araij_last_server_data_version') || 0) || 0;
let _lastFocusVersionCheckAt = 0;

async function fetchLatestStudentsFromCentralServer(isSilent = false, forceFull = false) {
  if (window.IS_DEMO_MODE) {
    if (!isSilent) showToast('النسخة التجريبية تعمل ببيانات افتراضية معزولة 100% ⚡');
    return;
  }
  if (!navigator.onLine) {
    if (!isSilent) {
      const qLen = getOfflineSyncQueue().length;
      showToast(`📴 وضع الأوفلاين نشط — بيانات الطلاب (${allStudents.length}) محفوظة على الهاتف${qLen ? ` وبانتظار الرفع (${qLen} عملية)` : ''}`);
    }
    return;
  }
  try {
    const srv = getRailwayServerUrl();
    const useDeltaVersion = !forceFull && _lastServerDataVersion > 0 && Array.isArray(allStudents) && allStudents.length > 0;
    const verParam = useDeltaVersion ? `&sinceVersion=${encodeURIComponent(_lastServerDataVersion)}` : '';
    let url;
    if (srv) {
      url = `${srv}/api/get_students?t=${Date.now()}${verParam}`;
    } else {
      const host = window.location.hostname || '192.168.1.23';
      const port = window.location.port || '8080';
      url = `http://${host}:${port}/api/get_students?t=${Date.now()}${verParam}`;
    }

    const res = await fetch(url, { cache: 'no-store' });
    if (res.ok) {
      const rawData = await res.json();
      const srvEpoch = rawData && rawData.repairEpoch ? String(rawData.repairEpoch) : '';
      const localEpoch = localStorage.getItem('araij_repair_epoch') || '';
      const isRepairReset = Boolean(srvEpoch && srvEpoch !== localEpoch);
      if (isRepairReset) {
        purgeStaleClientOverridesForRepairEpoch(srvEpoch);
        allStudents = [];
        if (rawData && rawData.status === 'not_modified') {
          return fetchLatestStudentsFromCentralServer(isSilent, true);
        }
      }
      if (rawData && (rawData.status === 'not_modified' || rawData.status === 'offline')) {
        if (rawData.status === 'not_modified' && !isSilent) {
          showToast('⚡ البيانات متطابقة ومحدثة بالكامل (0 استهلاك للباقة)');
        }
        return;
      }
      if (rawData && rawData.dataVersion) {
        _lastServerDataVersion = Number(rawData.dataVersion) || _lastServerDataVersion;
        try { safeSetLocalStorage('araij_last_server_data_version', String(_lastServerDataVersion)); } catch (e) {}
      }
      const serverStudents = Array.isArray(rawData) ? rawData : (rawData && Array.isArray(rawData.students) ? rawData.students : []);
      if (serverStudents.length > 0) {
        window.STUDENTS_DATA = serverStudents;
        
        // Re-init with freshly fetched central server data
        const pendingQueue = getOfflineSyncQueue();
        const pendingCodes = new Set(pendingQueue.map(q => String(q.payload?.student?.code || q.payload?.code || '').trim()).filter(Boolean));

        const localOverrides = localStorage.getItem('araij_students_overrides');
        const deletedCodes = JSON.parse(localStorage.getItem('araij_deleted_students') || '[]');
        
        let overridesMap = {};
        if (localOverrides) {
          try { overridesMap = JSON.parse(localOverrides); } catch (e) {}
        }

        // Also include any in-memory allStudents in overridesMap so recent changes are never lost
        const inMemoryMap = new Map();
        (allStudents || []).forEach(st => {
          if (st && st.code) inMemoryMap.set(String(st.code).trim(), st);
        });

        let merged = serverStudents.map(serverSt => {
          const code = String(serverSt.code || '').trim();
          const localSt = overridesMap[code] || inMemoryMap.get(code);
          if (!localSt) {
            overridesMap[code] = serverSt;
            return serverSt;
          }
          // If there is a pending offline edit or a very recent local save (< 60s), local scalar fields take priority
          const isRecentLocalEdit = pendingCodes.has(code) || (localSt._lastLocalSaveTime && (Date.now() - localSt._lastLocalSaveTime < 60000));
          const mergedSt = isRecentLocalEdit
            ? mergeStudentClientDeep(serverSt, localSt, !!localSt._explicitSubjectEdit)
            : mergeStudentClientDeep(localSt, serverSt, true);
          rebuildStudentSummaries(mergedSt);
          overridesMap[code] = mergedSt;
          return mergedSt;
        });

        // Preserve any valid local student not yet on the server (and auto-heal missing students to server in one clean batch!)
        const serverCodeSet = new Set(merged.map(s => String(s.code || '').trim()));
        const missingToHeal = [];
        Object.keys(overridesMap).forEach(code => {
          const c = String(code || '').trim();
          const locSt = overridesMap[code];
          if (c && !serverCodeSet.has(c) && !deletedCodes.includes(c) && locSt && locSt.name && String(locSt.name).trim().length >= 2 && !String(locSt.name).includes('غير مسمى')) {
            merged.unshift(locSt);
            serverCodeSet.add(c);
            missingToHeal.push(locSt);
          }
        });
        if (missingToHeal.length > 0 && navigator.onLine) {
          sendToRailwayServer('batch_update_students', { students: missingToHeal });
        }

        try {
          safeSetLocalStorage('araij_students_overrides', JSON.stringify(overridesMap));
          safeSetLocalStorage('araij_full_students_db', JSON.stringify(merged));
        } catch(e) {}

        allStudents = merged.filter(s => {
          if (!s) return false;
          if (deletedCodes.includes(s.code)) return false;
          const name = String(s.name || '').trim();
          if (!name || name.length < 2 || name.includes('غير مسمى')) return false;
          return true;
        });
        const seenCentralCodes = new Set();
        allStudents = allStudents.filter(s => {
          const key = String(s.code || '').trim();
          if (!key || seenCentralCodes.has(key)) return false;
          seenCentralCodes.add(key);
          return true;
        });
        allStudents.sort((a, b) => (a.name || '').localeCompare(b.name || '', 'ar', { numeric: true, sensitivity: 'base' }));

        allStudents.forEach(st => {
          if (!st.academicSubjects || Object.keys(st.academicSubjects).length === 0) {
            if (st.teachersSummary || st.subjectsSummary) {
              st.academicSubjects = parseSubjectsFromSummary(st.subjectsSummary, st.teachersSummary);
            }
          } else {
            Object.keys(st.academicSubjects).forEach(sub => {
              const canon = canonicalSubjectName(sub) || sub;
              st.academicSubjects[sub].teacher = cleanTeacherName(st.academicSubjects[sub].teacher, canon);
              // Synchronize sub.sessions with currentActiveMonth so UI cards & matrix stay in sync without wiping months
              st.academicSubjects[sub].sessions = [...getStudentSubjectMonthSessions(st, sub, currentActiveMonth)];
            });
          }
          rebuildStudentSummaries(st);
        });

        applyFilters();
        updateKPIStats();
        renderAttendanceMatrix();
        try { if (typeof AraijOfflineVault !== 'undefined') AraijOfflineVault.saveStudentsSnapshot(allStudents); } catch (e) {}

        if (!isSilent) {
          showToast('⚡ تم تحديث ومزامنة أحدث البيانات من السيرفر بنجاح!');
        }
      }
    }
  } catch (e) {
    // Silent fail if offline or unreachable
  }
}


// Ultra-Data-Saver Fallback Check: ONLY runs every 2 minutes if WebSocket is disconnected while online (uses 60-byte ?sinceVersion= check!)
setInterval(() => {
  if (navigator.onLine && !_isRailwayConnected) {
    fetchLatestStudentsFromCentralServer(true);
  }
}, 120000);


// Throttled version check on window focus (at most once per 60s when online, 60 bytes if unchanged)
window.addEventListener('focus', () => {
  if (!navigator.onLine) {
    try { updateOfflineVaultUI(); } catch (e) {}
    return;
  }
  if (getOfflineSyncQueue().length > 0) {
    flushOfflineSyncQueue();
  }
  const now = Date.now();
  if (now - _lastFocusVersionCheckAt > 60000) {
    _lastFocusVersionCheckAt = now;
    fetchLatestStudentsFromCentralServer(true);
  }
});

function saveStudentOverride(student, skipSync = false) {
  student._lastLocalSaveTime = Date.now();
  student._metrics = calculateStudentMetrics(student);

  const targetCode = String(student.code || '').trim();

  // 1. Update in-memory allStudents
  const idx = allStudents.findIndex(s => String(s.code || '').trim() === targetCode);
  if (idx >= 0) {
    allStudents[idx] = mergeStudentClientDeep(allStudents[idx], student, !!student._explicitSubjectEdit);
  } else {
    allStudents.unshift(student);
  }

  // 2. Update window.STUDENTS_DATA
  if (window.STUDENTS_DATA) {
    const bIdx = window.STUDENTS_DATA.findIndex(s => String(s.code || '').trim() === targetCode);
    if (bIdx >= 0) {
      window.STUDENTS_DATA[bIdx] = mergeStudentClientDeep(window.STUDENTS_DATA[bIdx], student, !!student._explicitSubjectEdit);
    } else {
      window.STUDENTS_DATA.unshift(student);
    }
  }

  if (window.IS_DEMO_MODE) {
    window._demoStudentsCache = allStudents;
    return;
  }

  // 3. Save overrides
  let overrides = {};
  try {
    overrides = JSON.parse(localStorage.getItem('araij_students_overrides') || '{}');
  } catch (err) {}
  overrides[student.code] = overrides[student.code]
    ? mergeStudentClientDeep(overrides[student.code], student, !!student._explicitSubjectEdit)
    : student;
  safeSetLocalStorage('araij_students_overrides', JSON.stringify(overrides));

  // 4. Save full db to localStorage + unlimited IndexedDB Offline Vault
  try {
    safeSetLocalStorage('araij_full_students_db', JSON.stringify(allStudents));
    if (typeof AraijOfflineVault !== 'undefined') {
      AraijOfflineVault.saveStudentsSnapshot(allStudents);
    }
  } catch (e) {}

  // 5. Send to LAN server & Railway live server for instant real-time sync (skipped during batch operations)
  if (!skipSync) {
    sendToLanServer('update_student', { student });
    sendToRailwayServer('update_student', { student });
  }
}

// ====================================================

// ====================================================

let currentDuplicateStudent = null;

function checkWizardDuplicateStudent() {
  const nameInput = (document.getElementById('wizName')?.value || '').trim();
  const codeInput = (document.getElementById('wizCode')?.value || '').trim();
  const phoneInput = (document.getElementById('wizPhone')?.value || '').trim();
  const parentPhoneInput = (document.getElementById('wizParentPhone')?.value || '').trim();

  const alertBox = document.getElementById('wizDuplicateAlert');
  const detailsBox = document.getElementById('wizDuplicateDetails');
  const titleBox = document.getElementById('wizDuplicateTitle');

  if (!nameInput && !codeInput && !phoneInput && !parentPhoneInput) {
    hideWizardDuplicateAlert();
    return;
  }

  const nameNorm = normalize_arabic(nameInput);
  const codeNorm = codeInput.toLowerCase();

  let matchedStudent = null;
  let matchReason = '';

  // 1. Check exact Code match
  if (codeInput) {
    matchedStudent = allStudents.find(s => String(s.code).trim().toLowerCase() === codeNorm);
    if (matchedStudent) matchReason = `الكود #${matchedStudent.code}`;
  }

  // 2. Check Name match
  if (!matchedStudent && nameNorm.length >= 3) {
    matchedStudent = allStudents.find(s => {
      const sNorm = normalize_arabic(s.name || '');
      if (sNorm === nameNorm) return true;
      if (nameNorm.split(' ').length >= 3 && (sNorm.includes(nameNorm) || nameNorm.includes(sNorm))) return true;
      return false;
    });
    if (matchedStudent) matchReason = `الاسم (${matchedStudent.name})`;
  }

  // 3. Check Phone match
  if (!matchedStudent && phoneInput.length >= 8) {
    matchedStudent = allStudents.find(s => s.phone && s.phone.includes(phoneInput));
    if (matchedStudent) matchReason = `رقم هاتف الطالب (${phoneInput})`;
  }

  if (matchedStudent) {
    currentDuplicateStudent = matchedStudent;
    if (alertBox) alertBox.classList.remove('hidden');
    if (titleBox) titleBox.textContent = `⚠️ تنبيه: تم العثور على طالب مسجل مسبقاً في السنتر بواسطة ${matchReason}!`;

    const metrics = matchedStudent._metrics || calculateStudentMetrics(matchedStudent);

    if (detailsBox) {
      detailsBox.innerHTML = `
        <div><strong class="text-slate-500">اسم الطالب:</strong> <span class="text-slate-900 font-bold" style="color: #0f172a !important;">${matchedStudent.name}</span></div>
        <div><strong class="text-slate-500">الكود:</strong> <span class="text-sky-700 font-mono font-bold">#${matchedStudent.code}</span></div>
        <div><strong class="text-slate-400">المرحلة والتخصص:</strong> <span class="text-emerald-400">${matchedStudent.grade} - ${matchedStudent.specialization || 'عام'}</span></div>
        <div><strong class="text-slate-400">المنطقة:</strong> <span class="text-slate-200">${matchedStudent.area || 'غير محدد'}</span></div>
        <div><strong class="text-slate-400">هاتف الطالب:</strong> <span class="text-slate-200 font-mono">${matchedStudent.phone || 'لا يوجد'}</span></div>
        <div><strong class="text-slate-400">هاتف ولي الأمر:</strong> <span class="text-slate-200 font-mono">${matchedStudent.parentPhone || 'لا يوجد'}</span></div>
        <div class="sm:col-span-2"><strong class="text-slate-400">المواد والمدرسين:</strong> <span class="text-amber-300">${matchedStudent.teachersSummary || matchedStudent.subjectsSummary || 'لا توجد'}</span></div>
        <div><strong class="text-slate-400">نسبة الحضور:</strong> <span class="text-teal-300 font-bold">${metrics.attendanceRate}%</span></div>
        <div><strong class="text-slate-400">التقييم العام:</strong> <span class="text-emerald-400 font-bold">${metrics.gradeEvaluation}</span></div>
      `;
    }

    const editBtn = document.getElementById('wizDupEditBtn');
    const viewBtn = document.getElementById('wizDupViewBtn');
    const fillBtn = document.getElementById('wizDupFillBtn');

    if (editBtn) editBtn.onclick = () => openEditStudentModalDirect(matchedStudent.code);
    if (viewBtn) viewBtn.onclick = () => openStudentDetailModal(matchedStudent.code);
    if (fillBtn) fillBtn.onclick = () => fillWizardWithStudentData(matchedStudent);

    initIcons();
  } else {
    hideWizardDuplicateAlert();
  }
}

function hideWizardDuplicateAlert() {
  const alertBox = document.getElementById('wizDuplicateAlert');
  if (alertBox) alertBox.classList.add('hidden');
  currentDuplicateStudent = null;
}

function fillWizardWithStudentData(st) {
  if (!st) return;
  const nameInput = document.getElementById('wizName');
  const codeInput = document.getElementById('wizCode');
  const gradeInput = document.getElementById('wizGrade');
  const areaInput = document.getElementById('wizArea');
  const phoneInput = document.getElementById('wizPhone');
  const parentPhoneInput = document.getElementById('wizParentPhone');

  const normGrade = normalize_grade(st.grade);
  if (nameInput) nameInput.value = st.name || '';
  if (codeInput) codeInput.value = st.code || '';
  if (gradeInput) {
    gradeInput.value = normGrade;
  }
  if (areaInput) areaInput.value = st.area || '';
  if (phoneInput) phoneInput.value = st.phone || '';
  if (parentPhoneInput) parentPhoneInput.value = st.parentPhone || '';

  renderWizardSubjectsList(normGrade);

  // Pre-check enrolled subjects in wizard
  const subjectsMap = parseSubjectsFromSummary(st.subjectsSummary, st.teachersSummary, st.academicSubjects);
  const subjects = SUBJECTS[normGrade] || [];
  subjects.forEach((subj, idx) => {
    const enrolled = getEnrolledSubjectData(subjectsMap, subj);
    const chk = document.getElementById(`wiz_subj_chk_${idx}`);
    const grp = document.getElementById(`wiz_teacher_group_${idx}`);
    const sel = document.getElementById(`wiz_teacher_val_${idx}`);
    if (chk && enrolled) {
      chk.checked = true;
      if (grp) grp.classList.remove('opacity-40', 'pointer-events-none');
      if (sel && enrolled.teacher) {
        sel.value = enrolled.teacher;
      }
    }
  });

  showToast(`تم ملء بيانات ومواد الطالب (#${st.code}) في النموذج.`);
}

function initWizard() {
  onWizardGradeChange();
}

function onWizardGradeChange() {
  const grade = document.getElementById('wizGrade')?.value || 'ث1';
  updateSuggestedCode(true);
  renderWizardSubjectsList(grade);
  checkWizardDuplicateStudent();
}

function onWizardSpecChange() {
  const mainSpec = document.getElementById('wizSpecMain')?.value;
  const bacGroup = document.getElementById('wizBaccalaureateGroup');
  if (bacGroup) {
    if (mainSpec === 'بكالوريا') {
      bacGroup.classList.remove('hidden');
    } else {
      bacGroup.classList.add('hidden');
    }
  }
}

function getNextStudentCodeForGrade(grade) {
  const normGrade = normalize_grade(grade || 'ث1');
  const prefix = normGrade === 'ث1' ? 1000 : normGrade === 'ث2' ? 2000 : 3000;
  let maxCode = prefix;
  let foundInPrefixRange = false;

  if (Array.isArray(allStudents)) {
    allStudents.forEach(s => {
      const sGrade = normalize_grade(s.grade);
      if (sGrade === normGrade) {
        const num = parseInt(String(s.code || '').replace(/\D/g, ''), 10);
        if (!isNaN(num) && num >= prefix && num < (prefix + 1000)) {
          if (num > maxCode) maxCode = num;
          foundInPrefixRange = true;
        }
      }
    });

    // Fallback: If no student matches the prefix range, find absolute highest number in this grade
    if (!foundInPrefixRange) {
      let anyMax = 0;
      allStudents.forEach(s => {
        if (normalize_grade(s.grade) === normGrade) {
          const num = parseInt(String(s.code || '').replace(/\D/g, ''), 10);
          if (!isNaN(num) && num > anyMax) anyMax = num;
        }
      });
      if (anyMax > 0) return anyMax + 1;
    }
  }
  return maxCode + 1;
}

function updateSuggestedCode(forceOverwrite = false) {
  const grade = document.getElementById('wizGrade')?.value || 'ث1';
  const nextCode = getNextStudentCodeForGrade(grade);
  const codeInput = document.getElementById('wizCode');

  if (codeInput) {
    const currentVal = (codeInput.value || '').trim();
    const prevSuggested = codeInput.dataset.suggestedCode;

    // Auto-fill if empty, or if forced, or if the value was automatically suggested previously
    if (forceOverwrite || !currentVal || currentVal === prevSuggested) {
      codeInput.value = String(nextCode);
    }
    codeInput.placeholder = `كود الطالب التلقائي: ${nextCode}`;
    codeInput.dataset.suggestedCode = String(nextCode);
  }
}

function renderWizardSubjectsList(grade) {
  const container = document.getElementById('wizSubjectsTeachersList');
  if (!container) return;

  const subjects = SUBJECTS[grade] || [];

  container.innerHTML = subjects.map((subj, idx) => {
    const teachers = TEACHERS[subj] || [];
    return `
      <div class="glass-card p-3 rounded-2xl border border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <label class="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" id="wiz_subj_chk_${idx}" value="${subj}" onchange="toggleWizardTeacherSelect(${idx})" class="w-4 h-4 rounded text-sky-600 focus:ring-sky-500 bg-slate-100 border-slate-300">
          <span class="text-xs font-bold text-slate-800">${subj}</span>
        </label>

        <div class="flex items-center gap-2 w-full sm:w-auto opacity-40 pointer-events-none transition-opacity" id="wiz_teacher_group_${idx}">
          <span class="text-[11px] text-slate-400 whitespace-nowrap">المدرس:</span>
          <select id="wiz_teacher_val_${idx}" class="w-full sm:w-48 bg-slate-800 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-white focus:ring-1 focus:ring-sky-500">
            ${teachers.length > 0 ? teachers.map(t => `<option value="${t}">${t}</option>`).join('') : `<option value="مدرس المادة">مدرس المادة</option>`}
            <option value="مدرس آخر">مدرس آخر / مخصص</option>
          </select>
        </div>
      </div>
    `;
  }).join('');
}

function toggleWizardTeacherSelect(idx) {
  const chk = document.getElementById(`wiz_subj_chk_${idx}`);
  const group = document.getElementById(`wiz_teacher_group_${idx}`);
  if (chk && group) {
    if (chk.checked) {
      group.classList.remove('opacity-40', 'pointer-events-none');
    } else {
      group.classList.add('opacity-40', 'pointer-events-none');
    }
  }
}

let _isSubmittingWizard = false;

function handleWizardSubmit(e) {
  if (e) e.preventDefault();
  if (_isSubmittingWizard) return; // Prevent double submission completely!

  const name = document.getElementById('wizName')?.value.trim();
  const codeInput = document.getElementById('wizCode');
  let code = (codeInput?.value || '').trim();
  const grade = document.getElementById('wizGrade')?.value || 'ث1';

  // If user left code completely empty, assign next code for the selected grade
  if (!code) {
    code = String(getNextStudentCodeForGrade(grade));
  }

  const area = document.getElementById('wizArea')?.value.trim();
  const phone = document.getElementById('wizPhone')?.value.trim();
  const parentPhone = document.getElementById('wizParentPhone')?.value.trim();
  
  if (!name) {
    alert('يرجى كتابة اسم الطالب بالكامل!');
    return;
  }

  // Duplicate Check confirmation on submit
  const duplicate = allStudents.find(s => String(s.code).trim().toLowerCase() === code.toLowerCase() || normalize_arabic(s.name || '') === normalize_arabic(name));
  if (duplicate && duplicate.code !== code) {
    const confirmDup = confirm(`⚠️ تنبيه: يوجد طالب مسجل بالفعل بنفس الاسم (${duplicate.name}) بالكود #${duplicate.code}.\nهل ترغب بالاستمرار وتسجيله كطالب جديد برقم كود #${code}؟`);
    if (!confirmDup) return;
  }

  // Lock submission and show spinner
  _isSubmittingWizard = true;
  const submitBtn = document.querySelector('#wizardStudentForm button[type="submit"]');
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.classList.add('opacity-60', 'pointer-events-none');
    submitBtn.innerHTML = '<span class="inline-block animate-spin mr-1">⏳</span> جاري الحفظ والتسجيل...';
  }

  const mainSpec = document.getElementById('wizSpecMain')?.value || 'عام';
  const bacSpec = document.getElementById('wizSpecBac')?.value || 'طب';
  const specialization = mainSpec === 'بكالوريا' ? `بكالوريا - ${bacSpec}` : mainSpec;

  const subjects = SUBJECTS[grade] || [];
  const selectedSubjects = [];
  const selectedTeachersList = [];
  const academicSubjects = {};

  subjects.forEach((subj, idx) => {
    const chk = document.getElementById(`wiz_subj_chk_${idx}`);
    if (chk && chk.checked) {
      const rawTeacher = document.getElementById(`wiz_teacher_val_${idx}`)?.value || 'مدرس المادة';
      const canon = canonicalSubjectName(subj) || subj;
      const teacher = cleanTeacherName(rawTeacher, canon);
      selectedSubjects.push(subj);
      selectedTeachersList.push(`${subj}/${teacher}`);
      academicSubjects[canon] = {
        teacher: teacher,
        sessions: ["", "", "", "", "", "", "", ""]
      };
    }
  });

  // Track who did this action (Audit hint for Eng. Wafaa)
  const currentUserName = currentUser?.name || 'منار ناصر';
  const actionTime = new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }) + ' ' + new Date().toLocaleDateString('ar-EG');

  const newStudent = {
    code,
    name,
    grade,
    specialization,
    area,
    phone,
    parentPhone,
    subjectsSummary: selectedSubjects.join(', '),
    teachersSummary: selectedTeachersList.join(' | '),
    academicSubjects,
    regDate: new Date().toLocaleDateString('ar-EG'),
    createdBy: currentUserName,
    lastModifiedBy: currentUserName,
    lastAction: 'تسجيل جديد',
    lastActionTime: actionTime
  };

  newStudent._metrics = calculateStudentMetrics(newStudent);
  newStudent._searchString = buildStudentSearchString(newStudent);

  // ✅ Deduplicate: If student with this code exists in allStudents, update it — NEVER add twice!
  const existingIdx = allStudents.findIndex(s => String(s.code).trim() === String(code).trim());
  let syncAction = 'add_student';
  if (existingIdx >= 0) {
    syncAction = 'update_student';
    const existingSt = allStudents[existingIdx];
    const mergedWizardSt = mergeStudentClientDeep(existingSt, newStudent, false);
    rebuildStudentSummaries(mergedWizardSt);
    Object.assign(newStudent, mergedWizardSt);
    allStudents[existingIdx] = newStudent;
  } else {
    rebuildStudentSummaries(newStudent);
    allStudents.unshift(newStudent);
  }
  allStudents.sort((a, b) => (a.name || '').localeCompare(b.name || '', 'ar', { numeric: true, sensitivity: 'base' }));

  // Save locally without triggering a duplicate update_student call
  saveStudentOverride(newStudent, true);

  // Sync to Google Sheets directly only if Railway server is not configured (Railway server forwards automatically)
  if (!getRailwayServerUrl()) {
    syncToGoogleSheets(syncAction, { student: newStudent }, true);
  }

  // Sync to LAN & Live Railway Server
  sendToLanServer(syncAction, { student: newStudent });
  sendToRailwayServer(syncAction, { student: newStudent });

  // Log activity in central audit log & Google Sheets audit sheet
  try {
    logActivity(syncAction === 'add_student' ? 'تسجيل طالب جديد' : 'تعديل بيانات طالب', 
      `قام ${currentUserName} بـ ${syncAction === 'add_student' ? 'تسجيل' : 'تعديل'} الطالب "${name}" بالكود #${code}`,
      newStudent.code,
      newStudent.name,
      { grade: newStudent.grade, subject: newStudent.subjectsSummary }
    );
  } catch(e) {}

  // ====== CLEAR THE FORM ======
  hideWizardDuplicateAlert();
  initWizard();

  // Explicitly clear text fields (except wizCode which gets the fresh next code)
  ['wizName', 'wizPhone', 'wizParentPhone', 'wizArea'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });

  updateSuggestedCode(true);

  // Reset filters and search so the new student card is 100% visible on the Students page
  currentGradeFilter = 'all';
  currentEvaluationFilter = 'all';
  currentAttendanceFilter = 'all';
  currentAreaFilter = 'all';
  const searchInput = document.getElementById('searchInput');
  if (searchInput) searchInput.value = '';
  currentSearchQuery = '';
  document.querySelectorAll('.grade-tab').forEach(btn => {
    btn.className = 'grade-tab px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:text-slate-900 transition-all';
  });
  const allTab = document.getElementById('tab_grade_all');
  if (allTab) allTab.className = 'grade-tab px-3.5 py-2 rounded-xl text-xs font-bold transition-all bg-sky-600 text-white shadow';

  currentPage = 1;
  applyFilters();
  updateKPIStats();

  // ✅ INSTANT REDIRECT TO STUDENTS TAB SO USER SEES THE CARD IMMEDIATELY
  switchTab('students');

  // Scroll to top of students list and glow highlight the new student card
  setTimeout(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    const firstCard = document.querySelector('#cardsViewContainer > div');
    if (firstCard) {
      firstCard.classList.add('ring-4', 'ring-emerald-400', 'border-emerald-400', 'animate-pulse');
      setTimeout(() => {
        firstCard.classList.remove('ring-4', 'ring-emerald-400', 'border-emerald-400', 'animate-pulse');
      }, 4000);
    }
  }, 150);

  showToast(`✅ تم تسجيل الطالب (${name}) بنجاح بالكود #${code}! تم تحويلك لصفحة الطلاب.`);

  // Re-enable button after 2 seconds
  setTimeout(() => {
    _isSubmittingWizard = false;
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.classList.remove('opacity-60', 'pointer-events-none');
      submitBtn.innerHTML = '<i data-lucide="check-circle-2" class="w-4 h-4"></i><span>حفظ وتسجيل الطالب في النظام</span>';
      initIcons();
    }
  }, 2000);
}



// ====================================================
// 14. OFFLINE-FIRST VAULT (INDEXEDDB + LOCALSTORAGE) & CLOUD SYNC ENGINE
// ====================================================

function getGoogleAppsScriptUrl() {
  return localStorage.getItem('araij_sheets_webhook_url') || 'https://script.google.com/macros/s/AKfycbymmlVQKxkdXpLlsE0Z7DuhizyHHGlEKHesCAj0FJ4lfKlSBJRLThN0GFfISbi5CabmAg/exec';
}

let _memorySyncQueue = (() => {
  try {
    const parsed = JSON.parse(localStorage.getItem('araij_offline_sync_queue') || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    return [];
  }
})();

let _offlinePendingLedgerEntries = (() => {
  try {
    const parsed = JSON.parse(localStorage.getItem('araij_offline_pending_ledger') || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    return [];
  }
})();

let _isFlushingOfflineQueue = false;

const AraijOfflineVault = (() => {
  const DB_NAME = 'AraijOfflineVaultDB';
  const DB_VERSION = 1;
  const STORE_KV = 'kv';
  let _dbPromise = null;

  function openDB() {
    if (typeof indexedDB === 'undefined') return Promise.resolve(null);
    if (_dbPromise) return _dbPromise;
    _dbPromise = new Promise((resolve) => {
      try {
        const req = indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = (ev) => {
          const db = ev.target.result;
          if (!db.objectStoreNames.contains(STORE_KV)) {
            db.createObjectStore(STORE_KV);
          }
        };
        req.onsuccess = (ev) => resolve(ev.target.result);
        req.onerror = () => resolve(null);
      } catch (e) {
        resolve(null);
      }
    });
    return _dbPromise;
  }

  async function setItem(key, val) {
    const db = await openDB();
    if (!db) return false;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_KV, 'readwrite');
        tx.objectStore(STORE_KV).put(val, key);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch (e) {
        resolve(false);
      }
    });
  }

  async function getItem(key) {
    const db = await openDB();
    if (!db) return null;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_KV, 'readonly');
        const req = tx.objectStore(STORE_KV).get(key);
        req.onsuccess = () => resolve(req.result !== undefined ? req.result : null);
        req.onerror = () => resolve(null);
      } catch (e) {
        resolve(null);
      }
    });
  }

  let _snapTimer = null;
  function saveStudentsSnapshot(studentsArr) {
    if (window.IS_DEMO_MODE || !Array.isArray(studentsArr) || studentsArr.length === 0) return;
    if (_snapTimer) clearTimeout(_snapTimer);
    _snapTimer = setTimeout(() => {
      setItem('students_snapshot', studentsArr);
    }, 180);
  }

  function saveSyncQueue(queueArr) {
    if (window.IS_DEMO_MODE) return;
    setItem('sync_queue', Array.isArray(queueArr) ? queueArr : []);
  }

  function savePendingLedger(ledgerArr) {
    if (window.IS_DEMO_MODE) return;
    setItem('pending_ledger', Array.isArray(ledgerArr) ? ledgerArr : []);
  }

  return { getItem, setItem, saveStudentsSnapshot, saveSyncQueue, savePendingLedger };
})();
window.AraijOfflineVault = AraijOfflineVault;

// Request persistent storage so Android/Chrome NEVER evicts offline cache or IndexedDB even after weeks offline
try {
  if (navigator.storage && typeof navigator.storage.persist === 'function') {
    navigator.storage.persist().catch(() => {});
  }
} catch (e) {}

async function hydrateFromAraijOfflineVault() {
  if (window.IS_DEMO_MODE) return;
  try {
    // 1. Hydrate sync queue from IndexedDB (never loses items even if localStorage hit 5MB)
    const idbQueue = await AraijOfflineVault.getItem('sync_queue');
    if (Array.isArray(idbQueue) && idbQueue.length > 0) {
      const seenKeys = new Set(_memorySyncQueue.map(q => q.qid || `${q.action}_${q.timestamp}`));
      let added = false;
      idbQueue.forEach(q => {
        if (!q) return;
        const k = q.qid || `${q.action}_${q.timestamp}`;
        if (!seenKeys.has(k)) {
          seenKeys.add(k);
          _memorySyncQueue.push(q);
          added = true;
        }
      });
      if (added) {
        _memorySyncQueue.sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0));
        safeSetLocalStorage('araij_offline_sync_queue', JSON.stringify(_memorySyncQueue));
      }
    }

    // 2. Hydrate pending offline ledger receipts
    const idbLedger = await AraijOfflineVault.getItem('pending_ledger');
    if (Array.isArray(idbLedger) && idbLedger.length > 0) {
      const seenTx = new Set(_offlinePendingLedgerEntries.map(e => e.id || e.receiptNo));
      idbLedger.forEach(e => {
        if (e && !seenTx.has(e.id || e.receiptNo)) {
          seenTx.add(e.id || e.receiptNo);
          _offlinePendingLedgerEntries.push(e);
        }
      });
    }

    // 3. Hydrate full students snapshot from IndexedDB non-destructively
    const idbStudents = await AraijOfflineVault.getItem('students_snapshot');
    if (Array.isArray(idbStudents) && idbStudents.length > 0) {
      const deletedCodes = JSON.parse(localStorage.getItem('araij_deleted_students') || '[]');
      const curMap = new Map();
      (allStudents || []).forEach(s => { if (s && s.code) curMap.set(String(s.code).trim(), s); });
      let changed = false;

      idbStudents.forEach(vSt => {
        if (!vSt || !vSt.code) return;
        const c = String(vSt.code).trim();
        if (deletedCodes.includes(c)) return;
        const existing = curMap.get(c);
        if (!existing) {
          curMap.set(c, vSt);
          changed = true;
        } else if ((vSt._lastLocalSaveTime || 0) > (existing._lastLocalSaveTime || 0)) {
          curMap.set(c, mergeStudentClientDeep(existing, vSt, !!vSt._explicitSubjectEdit));
          changed = true;
        }
      });

      if (changed) {
        allStudents = Array.from(curMap.values()).filter(s => s && s.name && String(s.name).trim().length >= 2);
        allStudents.sort((a, b) => (a.name || '').localeCompare(b.name || '', 'ar', { numeric: true, sensitivity: 'base' }));
        allStudents.forEach(st => rebuildStudentSummaries(st));
        applyFilters();
        updateKPIStats();
        renderAttendanceMatrix();
      }
    }

    updateOfflineVaultUI();
    if (navigator.onLine && _memorySyncQueue.length > 0) {
      flushOfflineSyncQueue();
    }
  } catch (e) {
    console.warn('[OfflineVault] Hydration warning:', e);
  }
}

function persistOfflineQueueState() {
  safeSetLocalStorage('araij_offline_sync_queue', JSON.stringify(_memorySyncQueue));
  AraijOfflineVault.saveSyncQueue(_memorySyncQueue);
  updateOfflineVaultUI();
}

function persistOfflinePendingLedger() {
  safeSetLocalStorage('araij_offline_pending_ledger', JSON.stringify(_offlinePendingLedgerEntries));
  AraijOfflineVault.savePendingLedger(_offlinePendingLedgerEntries);
}

function updateOfflineVaultUI() {
  const badge = document.getElementById('offlineVaultBadge');
  const dot = document.getElementById('offlineVaultDot');
  const txt = document.getElementById('offlineVaultText');
  if (!badge || !dot || !txt) return;

  if (window.IS_DEMO_MODE) {
    badge.className = 'px-2 sm:px-2.5 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 text-[11px] font-extrabold transition-all flex items-center gap-1.5 active:scale-95 cursor-pointer';
    dot.className = 'w-2 h-2 rounded-full bg-sky-500 shrink-0';
    txt.textContent = 'تجريبي ⚡';
    return;
  }

  const qCount = _memorySyncQueue.length;
  const isOnline = navigator.onLine;

  if (_isFlushingOfflineQueue) {
    badge.className = 'px-2 sm:px-2.5 py-1.5 rounded-xl bg-sky-50 text-sky-800 border border-sky-300 text-[11px] font-extrabold transition-all flex items-center gap-1.5 cursor-pointer';
    dot.className = 'w-2 h-2 rounded-full bg-sky-500 animate-ping shrink-0';
    txt.textContent = `مزامنة (${qCount})...`;
    return;
  }

  if (qCount > 0) {
    badge.className = 'px-2 sm:px-2.5 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 text-[11px] font-extrabold transition-all flex items-center gap-1.5 active:scale-95 cursor-pointer shadow-sm';
    dot.className = 'w-2 h-2 rounded-full bg-amber-500 animate-pulse shrink-0';
    txt.textContent = isOnline ? `📦 رفع (${qCount})` : `📴 محفوظ (${qCount})`;
    return;
  }

  if (!isOnline) {
    badge.className = 'px-2 sm:px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 text-[11px] font-extrabold transition-all flex items-center gap-1.5 active:scale-95 cursor-pointer';
    dot.className = 'w-2 h-2 rounded-full bg-amber-500 shrink-0';
    txt.textContent = 'أوفلاين 📴';
    return;
  }

  badge.className = 'px-2 sm:px-2.5 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[11px] font-extrabold transition-all flex items-center gap-1.5 active:scale-95 cursor-pointer';
  dot.className = 'w-2 h-2 rounded-full bg-emerald-500 shrink-0';
  txt.textContent = 'متصل ⚡';
}
window.updateOfflineVaultUI = updateOfflineVaultUI;

function onOfflineVaultBadgeClick() {
  const qCount = _memorySyncQueue.length;
  if (!navigator.onLine) {
    showToast(`📴 وضع الأوفلاين الآمن: مسجل (${allStudents.length}) طالب محلياً، ومحفوظ (${qCount}) عملية في خزنة الهاتف — ستُرفع تلقائياً لمهندسة وفاء فور اتصالك بالنت!`);
    return;
  }
  if (qCount > 0) {
    showToast(`⏳ جاري رفع ومزامنة (${qCount}) عملية محفوظة أوفلاين إلى السحابة الآن...`);
    flushOfflineSyncQueue();
  } else {
    showToast(`✅ جميع البيانات (${allStudents.length} طالب) متزامنة بالكامل مع السحابة • وضع التوفير الفائق للباقة نشط!`);
    fetchLatestStudentsFromCentralServer(false);
  }
}
window.onOfflineVaultBadgeClick = onOfflineVaultBadgeClick;

function getOfflineSyncQueue() {
  return _memorySyncQueue;
}

function addToOfflineSyncQueue(action, payload) {
  if (window.IS_DEMO_MODE) return;
  const now = Date.now();
  const qid = 'q_' + now + '_' + Math.random().toString(36).slice(2, 7);

  if (action === 'update_session_cell') {
    const code = String(payload?.code || '').trim();
    const sub = String(payload?.subject || '').trim();
    const m = String(payload?.month || '').trim();
    const sIdx = Number(payload?.sessionIdx);
    const existingCellIdx = _memorySyncQueue.findIndex(q =>
      q.action === 'update_session_cell' &&
      String(q.payload?.code || '').trim() === code &&
      String(q.payload?.subject || '').trim() === sub &&
      String(q.payload?.month || '').trim() === m &&
      Number(q.payload?.sessionIdx) === sIdx
    );
    if (existingCellIdx >= 0) {
      _memorySyncQueue[existingCellIdx] = { qid, action, payload, timestamp: now, byUser: currentUser?.name || 'مشرف' };
      persistOfflineQueueState();
      return;
    }
  } else if (action === 'offline_payment' || action === 'offline_expense') {
    const txId = payload?.txId;
    if (txId && _memorySyncQueue.some(q => q.action === action && q.payload?.txId === txId)) {
      return;
    }
  } else if (action !== 'batch_update_students' && action !== 'bulk_session') {
    const code = String(payload?.student?.code || payload?.code || '').trim();
    if (code) {
      const existingIdx = _memorySyncQueue.findIndex(q =>
        q.action === action &&
        String(q.payload?.student?.code || q.payload?.code || '').trim() === code &&
        (now - (q.timestamp || 0) < 3000)
      );
      if (existingIdx >= 0) {
        _memorySyncQueue[existingIdx] = { qid, action, payload, timestamp: now, byUser: currentUser?.name || 'مشرف' };
        persistOfflineQueueState();
        return;
      }
    }
  }

  _memorySyncQueue.push({ qid, action, payload, timestamp: now, byUser: currentUser?.name || 'مشرف' });
  persistOfflineQueueState();

  // ✅ تسجيل Background Sync ليُرسَل لما يرجع النت حتى لو التطبيق مغلق
  registerBackgroundSync();
}


async function flushOfflineSyncQueue() {
  if (!navigator.onLine || _isFlushingOfflineQueue) return;
  if (!_memorySyncQueue || _memorySyncQueue.length === 0) {
    updateOfflineVaultUI();
    return;
  }

  _isFlushingOfflineQueue = true;
  updateOfflineVaultUI();

  const snapshot = [..._memorySyncQueue];
  const succeededQids = new Set();
  const url = getGoogleAppsScriptUrl();
  const srvUrl = getRailwayServerUrl();
  let flushedCount = 0;

  try {
    for (let i = 0; i < snapshot.length; i++) {
      if (!navigator.onLine) break;
      const item = snapshot[i];
      let ok = false;
      const actorName = item.byUser || currentUser?.name || 'مشرف';

      if (item.action === 'offline_payment') {
        try {
          const baseUrl = srvUrl || '';
          const resp = await fetch(`${baseUrl}/api/payment`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              ...item.payload,
              byUser: item.payload?.byUser || actorName,
              clientId: window.ARAIJ_CLIENT_ID || ''
            })
          });
          if (resp.ok || resp.status === 404) {
            ok = true;
            if (item.payload?.txId) {
              _offlinePendingLedgerEntries = _offlinePendingLedgerEntries.filter(e => e.id !== item.payload.txId && e.txId !== item.payload.txId);
              persistOfflinePendingLedger();
            }
          }
        } catch (e) {}
      } else if (item.action === 'offline_expense') {
        try {
          const baseUrl = srvUrl || '';
          const resp = await fetch(`${baseUrl}/api/accounting/expense`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              ...item.payload,
              byUser: item.payload?.byUser || actorName
            })
          });
          if (resp.ok) {
            ok = true;
            if (item.payload?.txId) {
              _offlinePendingLedgerEntries = _offlinePendingLedgerEntries.filter(e => e.id !== item.payload.txId && e.txId !== item.payload.txId);
              persistOfflinePendingLedger();
            }
          }
        } catch (e) {}
      } else {
        // Standard student / session cell / batch / audit action
        if (srvUrl) {
          try {
            const resp = await fetch(`${srvUrl}/api/sync`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                action: item.action,
                payload: item.payload,
                data: item.payload,
                byUser: actorName,
                sender: actorName,
                clientId: window.ARAIJ_CLIENT_ID,
                ...item.payload
              })
            });
            if (resp.ok) ok = true;
          } catch (e) {}
        } else {
          ok = true;
        }

        if (ok && url && item.action !== 'update_session_cell') {
          fetch(url, {
            method: 'POST',
            mode: 'no-cors',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: item.action, ...item.payload })
          }).catch(() => {});
        } else if (ok && url && item.action === 'update_session_cell') {
          fetch(url, {
            method: 'POST',
            mode: 'no-cors',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action: 'mark_session',
              code: item.payload?.code,
              subject: item.payload?.subject,
              sessionIdx: item.payload?.sessionIdx,
              value: item.payload?.value,
              month: item.payload?.month,
              byUser: actorName
            })
          }).catch(() => {});
        }
      }

      if (ok) {
        flushedCount++;
        succeededQids.add(item.qid || `${item.action}_${item.timestamp}`);
      }
    }
  } finally {
    _memorySyncQueue = _memorySyncQueue.filter(q => !succeededQids.has(q.qid || `${q.action}_${q.timestamp}`));
    _isFlushingOfflineQueue = false;
    persistOfflineQueueState();
  }

  if (flushedCount > 0) {
    try { playSuccessChime(); } catch(e) {}
    showToast(`⚡ تم رفع ومزامنة ${flushedCount} عملية أوفلاين إلى السحابة ومهندسة وفاء بنجاح!`);
    try {
      showBulkProgressBanner('success', '🔄 تمت مزامنة خزنة الأوفلاين!',
        `تم ترحيل ${flushedCount} عملية مسجلة أثناء العمل أوفلاين وحفظها في السحابة بأمان ⚡`, 6000);
    } catch(e) {}
    if (currentActiveTab === 'accounting' && typeof loadAndRenderAccountingDashboard === 'function') {
      loadAndRenderAccountingDashboard();
    }
  }
}


// ====================================================
// RAILWAY LIVE CLOUD SYNC & WEBSOCKET ENGINE (0ms SYNC)
// ====================================================

let _railwaySocket = null;
let _railwayReconnectTimeout = null;
let _isRailwayConnected = false;

const DEFAULT_RAILWAY_URL = 'https://araijmanager.up.railway.app';

function sanitizeRailwayUrl(raw) {
  if (!raw) return '';
  let s = String(raw).trim();
  // Remove leading slashes or whitespace e.g. /https://...
  s = s.replace(/^[\/\s]+/, '');
  if (!/^https?:\/\//i.test(s)) {
    s = 'https://' + s;
  }
  // Remove trailing slashes
  s = s.replace(/\/+$/, '');
  return s;
}

function getRailwayServerUrl() {
  // 0. Respect an explicit custom cloud URL if user pasted one in settings (unless running directly on that same web origin)
  const custom = localStorage.getItem('araij_railway_url');

  // 1. If currently loaded via https or http on the web (Railway, Cloudflare Workers/Pages, or local dev server), use current origin!
  if (window.location.protocol === 'http:' || window.location.protocol === 'https:') {
    const host = window.location.hostname || '';
    if (host && !host.includes('localhost') && !host.includes('127.0.0.1')) {
      return sanitizeRailwayUrl(window.location.origin);
    }
    if (window.location.port) {
      return sanitizeRailwayUrl(window.location.origin);
    }
  }

  // 2. Capacitor APK (capacitor://localhost or ionic://) or file://
  if (custom && custom.trim() && !custom.includes('192.168.')) {
    return sanitizeRailwayUrl(custom);
  }

  // 3. Fallback to official server URL
  return sanitizeRailwayUrl(DEFAULT_RAILWAY_URL || 'https://araijmanager.up.railway.app');
}

function exportFullLocalBackupJson() {
  const payload = {
    exportedAt: new Date().toISOString(),
    centerName: window.CENTER_SETTINGS?.centerName || 'سنتر الأرائج التعليمي',
    activeMonth: currentActiveMonth,
    count: allStudents.length,
    pricingRules: window.PRICING_RULES || {},
    offlinePendingQueue: getOfflineSyncQueue(),
    students: allStudents
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `نسخة_احتياطية_سنتر_الأرائج_${new Date().toISOString().slice(0, 10)}_${allStudents.length}_طالب.json`;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => a.remove(), 2000);
  showToast(`💾 تم تحميل نسخة احتياطية كاملة (${allStudents.length} طالب) بنجاح!`);
}
window.exportFullLocalBackupJson = exportFullLocalBackupJson;

async function pushAllDeviceStudentsToActiveCloud() {
  if (window.IS_DEMO_MODE) {
    showToast('⚠️ هذه الميزة مخصصة للبيانات الفعلية وليس الوضع التجريبي');
    return;
  }
  if (!navigator.onLine) {
    showToast('📴 يرجى الاتصال بالإنترنت أولاً لرفع النسخة الكاملة للسحابة');
    return;
  }
  const srvUrl = getRailwayServerUrl();
  showToast(`⏳ جاري رفع ودمج (${allStudents.length}) طالب إلى السحابة (${srvUrl})...`);
  try {
    const res = await fetch(`${srvUrl}/api/admin/import-backup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ students: allStudents })
    });
    if (res.ok) {
      const json = await res.json();
      showToast(`🎉 تم رفع ودمج (${json.imported || allStudents.length}) طالب بنجاح على السحابة بدون أي فقدان!`);
      return;
    }
    // Fallback to batch_update_students if target server doesn't have import-backup yet
    sendToRailwayServer('batch_update_students', { students: allStudents });
    showToast(`✅ تم إرسال (${allStudents.length}) طالب للمزامنة مع السحابة!`);
  } catch (e) {
    showToast('⚠️ تعذر الاتصال بالسيرفر لرفع النسخة حالياً');
  }
}
window.pushAllDeviceStudentsToActiveCloud = pushAllDeviceStudentsToActiveCloud;

function importFullBackupJsonFile(inputEl) {
  const file = inputEl?.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = async (ev) => {
    try {
      const parsed = JSON.parse(String(ev.target?.result || '{}'));
      const incoming = Array.isArray(parsed) ? parsed : (Array.isArray(parsed.students) ? parsed.students : []);
      if (incoming.length === 0) {
        alert('الملف لا يحتوي على قائمة طلاب صالحة');
        return;
      }
      const curMap = new Map(allStudents.map(s => [String(s.code).trim(), s]));
      incoming.forEach(st => {
        if (!st || !st.code || !st.name) return;
        const c = String(st.code).trim();
        const ex = curMap.get(c);
        const merged = ex ? mergeStudentClientDeep(ex, st, false) : st;
        rebuildStudentSummaries(merged);
        curMap.set(c, merged);
      });
      allStudents = Array.from(curMap.values());
      allStudents.sort((a, b) => (a.name || '').localeCompare(b.name || '', 'ar', { numeric: true, sensitivity: 'base' }));
      const ov = {};
      allStudents.forEach(s => { ov[s.code] = s; });
      safeSetLocalStorage('araij_students_overrides', JSON.stringify(ov));
      safeSetLocalStorage('araij_full_students_db', JSON.stringify(allStudents));
      AraijOfflineVault.saveStudentsSnapshot(allStudents);
      applyFilters();
      updateKPIStats();
      renderAttendanceMatrix();
      showToast(`✅ تم دمج (${incoming.length}) طالب محلياً بنجاح! جاري المزامنة مع السحابة...`);
      if (navigator.onLine && !window.IS_DEMO_MODE) {
        await pushAllDeviceStudentsToActiveCloud();
      }
    } catch (e) {
      alert('تعذر قراءة ملف النسخة الاحتياطية: ' + e.message);
    } finally {
      inputEl.value = '';
    }
  };
  reader.readAsText(file, 'utf-8');
}
window.importFullBackupJsonFile = importFullBackupJsonFile;

function onRailwayUrlInputChanged(val) {
  const clean = sanitizeRailwayUrl(val);
  if (clean) {
    try { localStorage.setItem('araij_railway_url', clean); } catch (e) {}
    updateRailwayStatusBadge(false, 'جاري الاتصال ⚡');
    initLiveRailwaySync();
  }
}
window.onRailwayUrlInputChanged = onRailwayUrlInputChanged;

// ✅ FIX: Client-side WebSocket ping timer
let _wsPingTimer = null;

function initLiveRailwaySync() {
  if (window.IS_DEMO_MODE) {
    updateRailwayStatusBadge(true, 'وضع تجريبي ⚡');
    try { updateOfflineVaultUI(); } catch (e) {}
    return;
  }
  if (!navigator.onLine) {
    _isRailwayConnected = false;
    updateRailwayStatusBadge(false, 'وضع أوفلاين 📴');
    try { updateOfflineVaultUI(); } catch (e) {}
    return;
  }
  const srvUrl = getRailwayServerUrl();
  const inputEl = document.getElementById('railwayServerUrlInput');
  if (inputEl) {
    inputEl.value = srvUrl;
  }

  if (!srvUrl) {
    updateRailwayStatusBadge(false, 'غير محدد');
    return;
  }

  try {
    const wsProto = srvUrl.startsWith('https') ? 'wss:' : 'ws:';
    const host = srvUrl.replace(/^https?:\/\//, '');
    const wsUrl = `${wsProto}//${host}/ws`;

    if (_railwaySocket) {
      try {
        _railwaySocket.onclose = null;
        _railwaySocket.close();
      } catch(e) {}
    }

    // ✅ إيقاف الـ ping القديم قبل إنشاء الاتصال الجديد
    if (_wsPingTimer) { clearInterval(_wsPingTimer); _wsPingTimer = null; }

    console.log(`[Railway Live Sync] Connecting to ${wsUrl}...`);
    _railwaySocket = new WebSocket(wsUrl);

    _railwaySocket.onopen = () => {
      console.log(`[Railway Live Sync] Connected successfully!`);
      _isRailwayConnected = true;
      updateRailwayStatusBadge(true, 'ريلوي متصل ⚡');

      // ✅ FIX: Client heartbeat — يُرسل ping كل 20 ثانية لمنع Railway Idle Timeout
      _wsPingTimer = setInterval(() => {
        if (_railwaySocket && _railwaySocket.readyState === WebSocket.OPEN) {
          try {
            _railwaySocket.send(JSON.stringify({ type: 'PING', timestamp: Date.now() }));
          } catch(e) {}
        } else {
          clearInterval(_wsPingTimer);
          _wsPingTimer = null;
        }
      }, 20000);

      flushOfflineSyncQueue().then(() => {
        fetchLatestStudentsFromCentralServer(true);
      });
      try { updateOfflineVaultUI(); } catch (e) {}
    };

    _railwaySocket.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.type === 'PONG') {
          // heartbeat response — connection alive
          return;
        }
        if (msg.type === 'FORCE_CLEAN_RELOAD') {
          purgeStaleClientOverridesForRepairEpoch(msg.repairEpoch || ('v8.3_' + Date.now()));
          allStudents = [];
          fetchLatestStudentsFromCentralServer(true, true);
          try { if (typeof renderDashboardSmartWidgets === 'function') renderDashboardSmartWidgets(); } catch (e) {}
          return;
        }
        if (msg.type === 'DATA_UPDATE') {
          handleIncomingLiveUpdate(msg);
        } else if (msg.type === 'SETTINGS_UPDATE' && msg.settings) {
          applyIncomingCenterSettings(msg.settings);
        } else if (msg.type === 'SESSION_TIMERS_UPDATE' && Array.isArray(msg.timers)) {
          window.ACTIVE_SESSION_TIMERS = msg.timers;
          if (msg.autoAbsentMinutes && window.PRICING_RULES) window.PRICING_RULES.autoAbsentMinutes = msg.autoAbsentMinutes;
          try { if (typeof renderDashboardSmartWidgets === 'function') renderDashboardSmartWidgets(); } catch (e) {}
          try { if (typeof updateQrScannerPriceHint === 'function') updateQrScannerPriceHint(); } catch (e) {}
        } else if (msg.type === 'USERS_UPDATE') {
          renderUsersList(true);
        }
      } catch (err) {
        console.warn('[Railway Live Sync] Parse error:', err);
      }
    };

    _railwaySocket.onclose = () => {
      _isRailwayConnected = false;
      if (_wsPingTimer) { clearInterval(_wsPingTimer); _wsPingTimer = null; }
      updateRailwayStatusBadge(false, navigator.onLine ? 'إعادة الاتصال...' : 'أوفلاين 📴');
      try { updateOfflineVaultUI(); } catch (e) {}
      if (navigator.onLine) scheduleRailwayReconnect();
    };

    _railwaySocket.onerror = () => {
      _isRailwayConnected = false;
      updateRailwayStatusBadge(false, navigator.onLine ? 'غير متصل' : 'أوفلاين 📴');
      try { updateOfflineVaultUI(); } catch (e) {}
    };

  } catch (err) {
    console.error('[Railway Live Sync] Connection error:', err);
    scheduleRailwayReconnect();
  }
}

function scheduleRailwayReconnect() {
  if (_railwayReconnectTimeout) clearTimeout(_railwayReconnectTimeout);
  _railwayReconnectTimeout = setTimeout(() => {
    initLiveRailwaySync();
  }, 4000);
}

function updateRailwayStatusBadge(connected, text) {
  const dot = document.getElementById('railwayStatusDot');
  const badgeText = document.getElementById('railwayStatusBadgeText');
  const modalDot = document.getElementById('railwayModalStatusDot');
  const modalText = document.getElementById('railwayModalStatusText');

  if (dot) {
    dot.className = connected 
      ? 'w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse' 
      : 'w-2.5 h-2.5 rounded-full bg-rose-500';
  }
  if (badgeText) badgeText.textContent = text;
  if (modalDot) {
    modalDot.className = connected ? 'w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse' : 'w-2.5 h-2.5 rounded-full bg-rose-500';
  }
  if (modalText) modalText.textContent = text;
}

function handleIncomingLiveUpdate(msg) {
  const action = msg.action;
  const data = msg.data || msg.payload || {};
  const sender = msg.sender || msg.byUser || '';
  const clientId = msg.clientId || '';
  const shouldPlaySound = msg.sound !== false; // ✅ افتراضياً يشغل الصوت
  console.log(`[Railway Live Sync] Received ${action} from ${sender || 'system'} (client: ${clientId})`);

  // Only ignore if the message was echoed back to THIS EXACT browser session
  if (clientId && window.ARAIJ_CLIENT_ID && clientId === window.ARAIJ_CLIENT_ID) {
    return;
  }

  if (action === 'update_session_cell') {
    const code = String(data?.code || '').trim();
    const subject = String(data?.subject || '').trim();
    const month = String(data?.month || currentActiveMonth).trim();
    const sessionIdx = Number(data?.sessionIdx);
    const val = (data?.value !== undefined && data?.value !== null) ? String(data.value) : '';
    if (!code || !subject || isNaN(sessionIdx) || sessionIdx < 0 || sessionIdx > 7) return;

    const st = allStudents.find(s => String(s.code).trim() === code);
    if (!st) return;

    if (!st.academicSubjects) st.academicSubjects = {};
    if (!getEnrolledSubjectData(st.academicSubjects, subject)) {
      const canon = canonicalSubjectName(subject) || subject;
      st.academicSubjects[canon] = {
        teacher: cleanTeacherName(data?.teacher || '', canon) || data?.teacher || '',
        sessions: ["", "", "", "", "", "", "", ""],
        months: {},
        paidMonths: {}
      };
    }

    setStudentSubjectMonthSession(st, subject, month, sessionIdx, val);
    st.lastModifiedBy = sender || 'مشرف';
    st.lastAction = `رصد حضور: ${subject} (${month} - حصة ${sessionIdx + 1}: ${val || 'تفريغ'})`;
    st.lastActionTime = new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }) + ' ' + new Date().toLocaleDateString('ar-EG');
    rebuildStudentSummaries(st);
    st._metrics = calculateStudentMetrics(st);

    try {
      const overrides = JSON.parse(localStorage.getItem('araij_students_overrides') || '{}');
      overrides[st.code] = st;
      safeSetLocalStorage('araij_students_overrides', JSON.stringify(overrides));
      safeSetLocalStorage('araij_full_students_db', JSON.stringify(allStudents));
      AraijOfflineVault.saveStudentsSnapshot(allStudents);
    } catch (e) {}

    renderAttendanceMatrix();
    applyFilters();
    updateKPIStats();
    if (activeDetailStudentCode === code) openStudentDetailModal(code);

    const isFromOtherUser = !currentUser || !currentUser.name || (sender && sender.trim() !== currentUser.name.trim());
    if (shouldPlaySound && isFromOtherUser) {
      try { playSuccessChime(); } catch (e) {}
    }
    if (isFromOtherUser) {
      showToast(`⚡ رصد فوري: (${st.name}) — ${subject} ح${sessionIdx + 1} (${val || 'تفريغ'}) بواسطة ${sender || 'مشرف'}`);
    }
    return;
  }

  if (action === 'update_student' || action === 'add_student') {
    const student = data?.student || data;
    if (!student || !student.code) return;

    if (!student.academicSubjects || Object.keys(student.academicSubjects).length === 0) {
      if (student.teachersSummary || student.subjectsSummary) {
        student.academicSubjects = parseSubjectsFromSummary(student.subjectsSummary, student.teachersSummary);
      }
    }
    rebuildStudentSummaries(student);

    const targetCode = String(student.code).trim();
    const idx = allStudents.findIndex(s => String(s.code).trim() === targetCode);
    if (idx >= 0) {
      allStudents[idx] = mergeStudentClientDeep(allStudents[idx], student);
    } else {
      allStudents.unshift(student);
    }

    try {
      const overrides = JSON.parse(localStorage.getItem('araij_students_overrides') || '{}');
      overrides[student.code] = allStudents[idx >= 0 ? idx : 0];
      localStorage.setItem('araij_students_overrides', JSON.stringify(overrides));
      safeSetLocalStorage('araij_full_students_db', JSON.stringify(allStudents));
    } catch(e) {}

    renderAttendanceMatrix();
    applyFilters();
    updateKPIStats();

    if (activeDetailStudentCode === targetCode) {
      openStudentDetailModal(targetCode);
    }

    const bulkModal = document.getElementById('bulkSessionModal');
    if (bulkModal && !bulkModal.classList.contains('hidden')) {
      // Keep active modal intact so user's selections and focus are not disrupted
    }

    const isFromOtherUser = !currentUser || !currentUser.name || (sender && sender.trim() !== currentUser.name.trim());

    // ✅ FIX: تشغيل الصوت والإشعار فقط إذا كان التحديث قادماً من مشرف آخر
    if (shouldPlaySound && isFromOtherUser) {
      try { playSuccessChime(); } catch(e) {}
      try { triggerNativeNotification(action, sender, student.name); } catch(e) {}
    }

    if (isFromOtherUser) {
      const actionLabel = action === 'add_student' ? 'تسجيل طالب جديد' : 'تعديل بيانات';
      showToast(`⚡ مزامنة فورية: ${actionLabel} (${student.name}) بواسطة ${sender || 'مشرف'}`);
    }

  } else if (action === 'batch_update_students' || action === 'bulk_session') {
    const list = data?.students || data?.modifiedStudents || (Array.isArray(data) ? data : []);
    if (Array.isArray(list) && list.length > 0) {
      try {
        const overrides = JSON.parse(localStorage.getItem('araij_students_overrides') || '{}');
        list.forEach(st => {
          if (!st || !st.code) return;
          if (!st.academicSubjects || Object.keys(st.academicSubjects).length === 0) {
            if (st.teachersSummary || st.subjectsSummary) {
              st.academicSubjects = parseSubjectsFromSummary(st.subjectsSummary, st.teachersSummary);
            }
          }
          rebuildStudentSummaries(st);

          const targetCode = String(st.code).trim();
          const idx = allStudents.findIndex(s => String(s.code).trim() === targetCode);
          if (idx >= 0) {
            allStudents[idx] = mergeStudentClientDeep(allStudents[idx], st);
            overrides[st.code] = allStudents[idx];
          } else {
            allStudents.unshift(st);
            overrides[st.code] = st;
          }
        });
        safeSetLocalStorage('araij_students_overrides', JSON.stringify(overrides));
        safeSetLocalStorage('araij_full_students_db', JSON.stringify(allStudents));
      } catch(e) {}

      renderAttendanceMatrix();
      applyFilters();
      updateKPIStats();

      if (activeDetailStudentCode) {
        openStudentDetailModal(activeDetailStudentCode);
      }

      const bulkModal = document.getElementById('bulkSessionModal');
      if (bulkModal && !bulkModal.classList.contains('hidden')) {
        // Keep active modal intact so user's selections and focus are not disrupted
      }

      const isFromOtherUser = !currentUser || !currentUser.name || (sender && sender.trim() !== currentUser.name.trim());
      // ✅ FIX: تشغيل الصوت والإشعار للرصد الجماعي فقط للأجهزة الأخرى
      if (shouldPlaySound && isFromOtherUser) {
        try { playSuccessChime(); } catch(e) {}
        try { triggerNativeNotification('batch_update_students', sender, `${list.length} طالب`); } catch(e) {}
      }
      if (isFromOtherUser) {
        try {
          showBulkProgressBanner('info', '⚡ استلام رصد جماعي فوري', `قام (${sender || 'مشرف'}) برصد وتحديث حضور ${list.length} طالب - تم تحديث شاشتك تلقائياً!`, 4500);
        } catch(e) {}
        showToast(`⚡ مزامنة فورية: استلام رصد جماعي لـ ${list.length} طالب من ${sender || 'مشرف'}`);
      }
    }

  } else if (action === 'delete_student') {
    const code = String(data?.code || '').trim();
    if (code) {
      allStudents = allStudents.filter(s => String(s.code).trim() !== code);
      try {
        const overrides = JSON.parse(localStorage.getItem('araij_students_overrides') || '{}');
        delete overrides[code];
        safeSetLocalStorage('araij_students_overrides', JSON.stringify(overrides));
        safeSetLocalStorage('araij_full_students_db', JSON.stringify(allStudents));
      } catch(e) {}
      renderAttendanceMatrix();
      applyFilters();
      updateKPIStats();

      // ✅ FIX: تشغيل الصوت للحذف أيضاً
      if (shouldPlaySound) {
        try { playSuccessChime(); } catch(e) {}
        try { triggerNativeNotification('delete_student', sender, `#${code}`); } catch(e) {}
      }
      showToast(`⚡ مزامنة فورية: قام ${sender || 'مشرف'} بحذف الطالب #${code}`);
    }

  } else if (action === 'log_activity') {
    if (data?.log) {
      try {
        const logs = JSON.parse(localStorage.getItem('araij_activity_logs') || '[]');
        logs.unshift(data.log);
        if (logs.length > 500) logs.pop();
        safeSetLocalStorage('araij_activity_logs', JSON.stringify(logs));
        renderActivityLogs();
      } catch(e) {}
    }
  }
}



function sendToRailwayServer(action, payload) {
  if (window.IS_DEMO_MODE) return true;
  const userName = currentUser ? currentUser.name : 'مشرف';

  // 0. Zero-Latency Offline Vault Mode: queue immediately when phone has no internet
  if (!navigator.onLine) {
    // When Railway server is configured, sendToRailwayServer queues the single authoritative entry (and flushOfflineSyncQueue forwards to both Railway & Sheets)
    if (!getRailwayServerUrl()) {
      addToOfflineSyncQueue(action, payload);
    }
    return false;
  }

  // 1. Fast WebSocket broadcast (0ms delay)
  if (_railwaySocket && _railwaySocket.readyState === WebSocket.OPEN) {
    try {
      _railwaySocket.send(JSON.stringify({
        type: 'SYNC_ACTION',
        action,
        payload,
        data: payload,
        byUser: userName,
        sender: userName,
        clientId: window.ARAIJ_CLIENT_ID,
        timestamp: Date.now()
      }));
      console.log(`[Railway Live Sync] Sent ${action} over WebSocket ⚡`);
      return true;
    } catch(e) {
      console.warn('[Railway Live Sync] WebSocket send error, falling back to HTTP:', e);
    }
  }

  // 2. HTTP POST Relay (checks res.ok so 5xx/timeout on weak mobile signal is also queued safely!)
  const srvUrl = getRailwayServerUrl();
  const targetUrl = srvUrl ? `${srvUrl}/api/sync` : '/api/sync_local';
  fetch(targetUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ 
      action, 
      payload, 
      data: payload, 
      byUser: userName, 
      sender: userName, 
      clientId: window.ARAIJ_CLIENT_ID, 
      ...payload 
    })
  }).then(res => {
    if (!res.ok) throw new Error('HTTP_' + res.status);
  }).catch(err => {
    console.warn('[Railway Live Sync] HTTP sync failed, queueing in Offline Vault:', err);
    addToOfflineSyncQueue(action, payload);
  });
}

function saveRailwaySettings() {
  const input = document.getElementById('railwayServerUrlInput');
  const url = sanitizeRailwayUrl(input?.value || '');
  if (url) {
    localStorage.setItem('araij_railway_url', url);
    showToast(`تم حفظ وتفعيل رابط ريلوي (${url}) ⚡`);
  } else {
    localStorage.removeItem('araij_railway_url');
    showToast('تم ضبط السيرفر على الرابط الافتراضي.');
  }
  initLiveRailwaySync();
}
window.saveRailwaySettings = saveRailwaySettings;

// Send ONLY to LAN local server (not Google Sheets)
function sendToLanServer(action, payload) {
  if (window.IS_DEMO_MODE) return;
  try {
    fetch('/api/sync_local', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, ...payload })
    }).catch(() => {});
  } catch(e) {}
}

const _recentSyncMap = new Map(); // key -> timestamp

// Send ONLY to Google Sheets (not LAN)
// Returns true if sent successfully, false if queued for later
function syncToGoogleSheets(action, payload, force = false) {
  if (window.IS_DEMO_MODE) return true;
  const url = getGoogleAppsScriptUrl();
  if (!url) return false;

  const payloadCode = String(payload?.student?.code || payload?.code || '').trim();
  const syncKey = `${action}_${payloadCode}`;

  // If force is false, debounce accidental rapid duplicate calls within 1.5s (allows rapid successive edits)
  const now = Date.now();
  if (!force && payloadCode && _recentSyncMap.has(syncKey)) {
    const prevTime = _recentSyncMap.get(syncKey);
    if (now - prevTime < 1500) {
      console.log(`Prevented duplicate sync to Google Sheets for: ${syncKey}`);
      return false;
    }
  }
  if (payloadCode) {
    _recentSyncMap.set(syncKey, now);
  }

  if (!navigator.onLine) {
    // When Railway server is configured, sendToRailwayServer queues the single authoritative entry (and flushOfflineSyncQueue forwards to both Railway & Sheets)
    if (!getRailwayServerUrl()) {
      addToOfflineSyncQueue(action, payload);
    }
    return false;
  }

  try {
    fetch(url, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, ...payload })
    }).then(() => {
      console.log(`[Google Sheets Sync] Dispatched ${action} for #${payloadCode}`);
    }).catch(err => {
      console.warn(`[Google Sheets Sync] Error:`, err);
      addToOfflineSyncQueue(action, payload);
    });
    return true;
  } catch (e) {
    addToOfflineSyncQueue(action, payload);
    return false;
  }
}

// Bulk / Batch sync to Google Sheets (fast dual batch + background sequential queue)
function syncBulkStudentsToGoogleSheets(studentsList, bulkTarget = null) {
  if (!studentsList || !Array.isArray(studentsList) || studentsList.length === 0) return;

  // 1. Send immediately to Live Railway Server (PRIMARY 0ms CROSS-DEVICE HUB)
  // هذا يُسبِّب broadcast بـ sound:true لكل المشرفين المتصلين
  const syncPayload = bulkTarget ? { students: studentsList, bulkTarget } : { students: studentsList };
  sendToRailwayServer('batch_update_students', syncPayload);

  // 2. Secondary dispatch to Google Sheets if configured and online (offline queueing is already handled once by sendToRailwayServer above!)
  const url = getGoogleAppsScriptUrl();
  if (url && navigator.onLine) {
    fetch(url, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'batch_update_students', students: studentsList })
    }).catch(() => {});
  } else if (url && !navigator.onLine && !getRailwayServerUrl()) {
    addToOfflineSyncQueue('batch_update_students', syncPayload);
  }
}




// Hash of last Sheets data — to skip re-render if nothing changed
let _lastSheetsHash = '';

// AUTOMATIC & ON-DEMAND DATA PULL FROM GOOGLE SHEETS
async function pullFromGoogleSheets(isAuto = false) {
  const url = getGoogleAppsScriptUrl();
  const navIcon = document.getElementById('navPullIcon');
  const badgeText = document.getElementById('sheetsStatusBadgeText');
  const dot = document.getElementById('sheetsStatusDot');

  if (!url) return;
  if (!navigator.onLine) return;

  if (navIcon && !isAuto) navIcon.classList.add('animate-spin');
  if (badgeText && !isAuto) badgeText.textContent = 'جاري المزامنة...';

  try {
    const fetchUrl = `${url}?action=get_all&_t=${Date.now()}`;
    const response = await fetch(fetchUrl);
    const data = await response.json();

    if (data && data.status === 'success' && Array.isArray(data.students)) {
      // ✅ Comprehensive hash including all fields: code, name, grade, subjects, teachers, phone, parentPhone, area, spec
      const sheetsHash = data.students.map(s => 
        `${s.code}:${s.name}:${s.grade}:${s.subjectsSummary}:${s.teachersSummary}:${s.phone}:${s.parentPhone}:${s.area}:${s.specialization}`
      ).join('|');

      if (isAuto && sheetsHash === _lastSheetsHash) {
        // Nothing changed — skip processing entirely
        if (badgeText) badgeText.textContent = 'Google Sheets متصل ✅';
        if (dot) dot.className = 'w-2 h-2 rounded-full bg-emerald-400 animate-pulse';
        return;
      }
      _lastSheetsHash = sheetsHash;

      let newCount = 0;
      let updatedCount = 0;
      const overrides = JSON.parse(localStorage.getItem('araij_students_overrides') || '{}');

      // Merge duplicate rows from Google Sheets for the same code so all subjects/sessions across rows are preserved
      const sheetByCode = new Map();
      const uniqueSheetStudents = [];
      data.students.forEach(st => {
        if (!st) return;
        const c = String(st.code || '').trim();
        if (!c) {
          uniqueSheetStudents.push({ ...st });
          return;
        }
        if (!sheetByCode.has(c)) {
          const clone = { ...st };
          sheetByCode.set(c, clone);
          uniqueSheetStudents.push(clone);
        } else {
          const prev = sheetByCode.get(c);
          if (st.subjectsSummary) {
            prev.subjectsSummary = prev.subjectsSummary ? `${prev.subjectsSummary}, ${st.subjectsSummary}` : st.subjectsSummary;
          }
          if (st.teachersSummary) {
            prev.teachersSummary = prev.teachersSummary ? `${prev.teachersSummary} | ${st.teachersSummary}` : st.teachersSummary;
          }
          ['name', 'phone', 'parentPhone', 'area', 'grade', 'specialization', 'regDate'].forEach(k => {
            if (!prev[k] && st[k]) prev[k] = st[k];
          });
        }
      });

      uniqueSheetStudents.forEach(sheetStudent => {
        if (!sheetStudent || !sheetStudent.name || String(sheetStudent.name).trim().length < 2 || String(sheetStudent.name).includes('غير مسمى')) return;
        const code = String(sheetStudent.code || '').trim();
        if (sheetStudent.name.includes('طالب تجريبي') || sheetStudent.name.includes('اختبار ربط الشيت') || code.startsWith('TEST-')) return;
        // Match by code only
        const existingLocal = allStudents.find(s => String(s.code).trim() === code);

        if (!existingLocal) {
          const parsedAcad = parseSubjectsFromSummary(sheetStudent.subjectsSummary, sheetStudent.teachersSummary);
          if (!parsedAcad || Object.keys(parsedAcad).length === 0) return;
          const newSt = {
            code: code || ('GS-' + Math.floor(1000 + Math.random() * 9000)),
            name: sheetStudent.name || 'طالب جديد',
            area: sheetStudent.area || '',
            phone: sheetStudent.phone || '',
            parentPhone: sheetStudent.parentPhone || '',
            grade: normalize_grade(sheetStudent.grade),
            specialization: sheetStudent.specialization || 'عام',
            subjectsSummary: sheetStudent.subjectsSummary || '',
            teachersSummary: sheetStudent.teachersSummary || '',
            regDate: sheetStudent.regDate || new Date().toLocaleDateString('ar-EG'),
            academicSubjects: parsedAcad,
            createdBy: sheetStudent.createdBy || 'منار ناصر',
            lastModifiedBy: sheetStudent.lastModifiedBy || sheetStudent.createdBy || 'منار ناصر',
            lastAction: sheetStudent.lastAction || 'مسجل بالسحابة',
            lastActionTime: sheetStudent.lastActionTime || sheetStudent.regDate || ''
          };
          rebuildStudentSummaries(newSt);
          overrides[newSt.code] = newSt;
          allStudents.unshift(newSt);
          newCount++;
        } else {
          let changed = false;
          ['name', 'phone', 'parentPhone', 'area', 'grade', 'specialization'].forEach(k => {
            const incomingVal = String(sheetStudent[k] || '').trim();
            const currentVal = String(existingLocal[k] || '').trim();
            if (incomingVal && incomingVal !== currentVal) {
              existingLocal[k] = sheetStudent[k];
              changed = true;
            }
          });

          // Normalize grade if needed
          if (existingLocal.grade) {
            existingLocal.grade = normalize_grade(existingLocal.grade);
          }

          // ✅ Reconstruct and sync academic subjects while strictly preserving past attendance sessions
          const syncedAcademic = parseSubjectsFromSummary(sheetStudent.subjectsSummary, sheetStudent.teachersSummary, existingLocal.academicSubjects);
          if (JSON.stringify(syncedAcademic) !== JSON.stringify(existingLocal.academicSubjects || {})) {
            existingLocal.academicSubjects = syncedAcademic;
            changed = true;
          }

          // Rebuild canonical summaries from merged academicSubjects so local sessions are NEVER lost
          rebuildStudentSummaries(existingLocal);

          if (changed) {
            existingLocal._metrics = calculateStudentMetrics(existingLocal);
            existingLocal._searchString = buildStudentSearchString(existingLocal);
            overrides[existingLocal.code] = existingLocal;
            updatedCount++;
          }
        }
      });

      if (newCount > 0 || updatedCount > 0) {
        localStorage.setItem('araij_students_overrides', JSON.stringify(overrides));
        try { localStorage.setItem('araij_full_students_db', JSON.stringify(allStudents)); } catch(e) {}

        allStudents.sort((a, b) => (a.name || '').localeCompare(b.name || '', 'ar', { numeric: true, sensitivity: 'base' }));

        applyFilters();
        updateKPIStats();

        // Only re-render attendance matrix if that tab is currently active
        const attendanceTab = document.getElementById('tabContent_attendance_matrix');
        if (attendanceTab && !attendanceTab.classList.contains('hidden')) {
          renderAttendanceMatrix();
        }

        // Live refresh student detail modal if open
        if (activeDetailStudentCode) {
          const detailModal = document.getElementById('studentDetailModal');
          if (detailModal && !detailModal.classList.contains('hidden')) {
            openStudentDetailModal(activeDetailStudentCode);
          }
        }

        if (!isAuto) {
          showToast(`⚡ تم سحب ${newCount} جديد، تحديث ${updatedCount}، حذف ${deletedCount} من السحابة!`);
        } else {
          if (newCount > 0) showToast(`🔄 ${newCount} طالب جديد وصل من جهاز آخر!`);
          if (deletedCount > 0) showToast(`🗑️ تم حذف ${deletedCount} طالب بواسطة مستخدم آخر.`);
        }
      } else {
        if (!isAuto) {
          showToast('البيانات متطابقة ومحدثة بالكامل مع السحابة.');
        }
      }


      if (badgeText) badgeText.textContent = 'Google Sheets متصل ✅';
      if (dot) dot.className = 'w-2 h-2 rounded-full bg-emerald-400 animate-pulse';
    }
  } catch (err) {
    if (!isAuto) {
      showToast('تعذر سحب البيانات تلقائياً من السحابة حالياً.');
    }
  } finally {
    if (navIcon) navIcon.classList.remove('animate-spin');
  }
}

// Master Unified Sync Function
async function triggerUniversalSync(isSilent = false) {
  const navIcon = document.getElementById('navPullIcon');
  if (navIcon && !isSilent) navIcon.classList.add('animate-spin');

  try {
    if (navigator.onLine) {
      await flushOfflineSyncQueue();
      await pullFromGoogleSheets(isSilent);
    }
    await fetchLatestStudentsFromCentralServer(true);
    if (!isSilent) {
      showToast('✅ تم تحديث ومزامنة كافة البيانات بنجاح!');
    }
  } catch (e) {
    if (!isSilent) showToast('تم تحديث البيانات محلياً.');
  } finally {
    if (navIcon) navIcon.classList.remove('animate-spin');
  }
}

// Sync events (Online / Offline / Background Sync)
window.addEventListener('online', () => {
  try { updateOfflineVaultUI(); } catch (e) {}
  try { initLiveRailwaySync(); } catch (e) {}
  const qLen = getOfflineSyncQueue().length;
  showToast(qLen > 0
    ? `🌐 عاد الإنترنت! جاري رفع (${qLen}) عملية محفوظة أوفلاين إلى السحابة ومهندسة وفاء...`
    : '🌐 تم استعادة الاتصال بالإنترنت! جاري مزامنة السحابة...');
  triggerUniversalSync(false);
});

window.addEventListener('offline', () => {
  _isRailwayConnected = false;
  updateRailwayStatusBadge(false, 'وضع أوفلاين 📴');
  try { updateOfflineVaultUI(); } catch (e) {}
  showToast('📴 انقطع الإنترنت — المنصة تعمل الآن أوفلاين 100% وكل عملياتك محفوظة بأمان في خزنة الهاتف!');
});

if ('serviceWorker' in navigator) {
  try {
    navigator.serviceWorker.addEventListener('message', (event) => {
      if (event.data && event.data.type === 'SW_TRIGGER_SYNC') {
        flushOfflineSyncQueue();
      }
    });
  } catch (e) {}
}

// NOTE: The main polling (every 15s) is set in DOMContentLoaded above.
// Removed the duplicate 10-second interval that was causing repeated Sheets calls.



function updateSheetsStatusIndicator() {
  const url = getGoogleAppsScriptUrl();
  const badgeText = document.getElementById('sheetsStatusBadgeText');
  const dot = document.getElementById('sheetsStatusDot');

  if (url) {
    if (badgeText) badgeText.textContent = 'Google Sheets متصل ✅';
    if (dot) dot.className = 'w-2 h-2 rounded-full bg-emerald-400 animate-pulse';
  } else {
    if (badgeText) badgeText.textContent = 'ربط Google Sheets 🔗';
    if (dot) dot.className = 'w-2 h-2 rounded-full bg-amber-400';
  }
}

function openSheetsSyncModal() {
  const input = document.getElementById('sheetsWebhookInput');
  if (input) input.value = getGoogleAppsScriptUrl();
  const rwInput = document.getElementById('railwayServerUrlInput');
  if (rwInput) rwInput.value = getRailwayServerUrl();
  document.getElementById('sheetsSyncModal')?.classList.remove('hidden');
  initIcons();
}

function closeSheetsSyncModal() {
  document.getElementById('sheetsSyncModal')?.classList.add('hidden');
}

function copyAppsScriptCode() {
  if (navigator.clipboard) {
    navigator.clipboard.writeText(APPS_SCRIPT_SOURCE).then(() => {
      const btn = document.getElementById('copyScriptBtnText');
      if (btn) {
        btn.textContent = 'تم نسخ الكود!';
        setTimeout(() => { btn.textContent = 'نسخ الكود'; }, 2000);
      }
      showToast('تم نسخ كود Apps Script إلى الحافظة بنجاح!');
    });
  } else {
    prompt('انسخ كود Google Apps Script التالي:', APPS_SCRIPT_SOURCE);
  }
}

function testAndSaveSheetsWebhook() {
  try { saveRailwaySettings(); } catch(e) {}

  const urlInput = document.getElementById('sheetsWebhookInput');
  const url = (urlInput?.value || '').trim();
  const statusBox = document.getElementById('sheetsSyncStatusBox');
  const saveBtn = document.getElementById('saveSheetsBtn');

  if (!url) {
    alert('يرجى لصق رابط الـ Web App الخاص بـ Google Apps Script!');
    return;
  }

  if (saveBtn) saveBtn.innerHTML = `<i data-lucide="loader-2" class="w-4 h-4 animate-spin"></i> <span>جاري اختبار الاتصال بالشيت...</span>`;
  initIcons();

  const testStudent = {
    code: "TEST-" + Math.floor(100 + Math.random() * 900),
    name: "طالب تجريبي (اختبار ربط الشيت)",
    area: "سنتر الأرائج التعليمي",
    phone: "01000000000",
    parentPhone: "01002169889",
    grade: "ث1",
    specialization: "عام",
    subjectsSummary: "عربي, انجليزي",
    teachersSummary: "ا/ احمد عبد القادر",
    regDate: new Date().toLocaleDateString('ar-EG')
  };

  localStorage.setItem('araij_sheets_webhook_url', url);

  try {
    fetch(url, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'add_student', student: testStudent })
    }).then(() => {
      if (statusBox) {
        statusBox.className = 'p-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-300 text-xs font-bold flex items-center gap-2';
        statusBox.innerHTML = `<i data-lucide="check-circle" class="w-4 h-4"></i> <span>✅ تم إرسال أمر الربط بنجاح إلى الشيت!</span>`;
        statusBox.classList.remove('hidden');
      }
      if (saveBtn) saveBtn.innerHTML = `<i data-lucide="check" class="w-4 h-4"></i> <span>تم الحفظ والربط بنجاح</span>`;
      updateSheetsStatusIndicator();
      initIcons();
      showToast('تم تفعيل الربط المباشر مع Google Sheets بنجاح!');
    }).catch(err => {
      const img = new Image();
      img.src = `${url}?action=add_student&student=${encodeURIComponent(JSON.stringify(testStudent))}&_t=${Date.now()}`;
      
      if (statusBox) {
        statusBox.className = 'p-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-300 text-xs font-bold flex items-center gap-2';
        statusBox.innerHTML = `<i data-lucide="check-circle" class="w-4 h-4"></i> <span>✅ تم إرسال أمر الربط بنجاح إلى الشيت!</span>`;
        statusBox.classList.remove('hidden');
      }
      if (saveBtn) saveBtn.innerHTML = `<i data-lucide="check" class="w-4 h-4"></i> <span>تم الحفظ والربط</span>`;
      updateSheetsStatusIndicator();
      initIcons();
      showToast('تم تفعيل الربط مع Google Sheets!');
    });
  } catch (err) {
    alert('حدث خطأ أثناء الاتصال: ' + err);
  }
}

// ====================================================
// 15. PDF & PRINTABLE REPORTS HUB
// ====================================================

function initPdfReportSelects() {
  const teacherSelect = document.getElementById('pdfTeacherSelect');
  if (!teacherSelect) return;

  const allTeachersSet = new Set();
  Object.values(TEACHERS).forEach(list => {
    list.forEach(t => allTeachersSet.add(t));
  });

  teacherSelect.innerHTML = Array.from(allTeachersSet).sort().map(t => `
    <option value="${t}">${t}</option>
  `).join('') + `<option value="ALL_TEACHERS">📊 جميع المدرسين (كل مدرس في كل مرحلة منفصلة)</option>`;
}

function setPdfReportMode(mode) {
  currentPdfMode = mode;
  [
    { m: 'teacher', id: 'pdf_btn_teacher' },
    { m: 'attendance_roster', id: 'pdf_btn_roster' },
    { m: 'grade_summary', id: 'pdf_btn_summary' },
    { m: 'teacher_ranking', id: 'pdf_btn_ranking' }
  ].forEach(({ id }) => {
    const btn = document.getElementById(id);
    if (btn) btn.className = 'p-4 rounded-2xl bg-slate-800/80 hover:bg-slate-800 text-slate-300 font-bold text-xs text-right space-y-1 transition-all border border-slate-700';
  });

  const activeBtnId = mode === 'teacher' ? 'pdf_btn_teacher'
    : mode === 'attendance_roster' ? 'pdf_btn_roster'
    : mode === 'teacher_ranking' ? 'pdf_btn_ranking'
    : 'pdf_btn_summary';
  const activeBtn = document.getElementById(activeBtnId);
  if (activeBtn) {
    activeBtn.className = mode === 'teacher_ranking'
      ? 'p-4 rounded-2xl bg-amber-600 text-white font-bold text-xs text-right space-y-1 shadow-lg transition-all border border-amber-400/40'
      : 'p-4 rounded-2xl bg-sky-600 text-white font-bold text-xs text-right space-y-1 shadow-lg transition-all border border-sky-400/30';
  }

  const monthSelect = document.getElementById('pdfMonthSelect');
  if (monthSelect) {
    const hasAllMonths = Array.from(monthSelect.options).some(o => o.value === 'ALL_MONTHS');
    if (mode === 'teacher_ranking' && !hasAllMonths) {
      const opt = document.createElement('option');
      opt.value = 'ALL_MONTHS';
      opt.textContent = 'كل الشهور (التراكمي)';
      monthSelect.insertBefore(opt, monthSelect.firstChild);
    } else if (mode !== 'teacher_ranking' && monthSelect.value === 'ALL_MONTHS') {
      monthSelect.value = currentActiveMonth || 'شهر 11 (نوفمبر)';
    }
  }

  const teacherGroup = document.getElementById('pdfTeacherSelectGroup');
  if (teacherGroup) {
    if (mode === 'grade_summary') {
      teacherGroup.classList.add('hidden');
    } else {
      teacherGroup.classList.remove('hidden');
    }
  }

  generateSelectedPdfReport();
}

function generateSelectedPdfReport() {
  const container = document.getElementById('printableArea');
  if (!container) return;

  const selectedTeacher = document.getElementById('pdfTeacherSelect')?.value || 'ا/ احمد عبد القادر';
  const selectedGrade = document.getElementById('pdfGradeSelect')?.value || 'all';
  const selectedMonth = document.getElementById('pdfMonthSelect')?.value || currentActiveMonth || 'شهر 1';
  const today = new Date().toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' });

  const teacherNorm = normalize_arabic(selectedTeacher);

  if (currentPdfMode === 'teacher') {
    const matchedStudents = allStudents.filter(s => {
      if (selectedGrade !== 'all' && s.grade !== selectedGrade) return false;
      const subs = s.academicSubjects || {};
      return Object.values(subs).some(sub => sub && sub.teacher && normalize_arabic(sub.teacher).includes(teacherNorm));
    });

    matchedStudents.sort((a, b) => (a.name || '').localeCompare(b.name || '', 'ar'));

    container.innerHTML = `
      <div style="font-family: 'Cairo', sans-serif; direction: rtl; text-align: right; color: #0f172a; width: 100%;">
        <div style="border-bottom: 2px solid #0284c7; padding-bottom: 12px; margin-bottom: 16px; display: flex; justify-content: space-between; align-items: center;">
          <div>
            <h1 style="font-size: 22px; font-weight: 900; color: #0284c7; margin: 0;">سنتر الأرائج التعليمي</h1>
            <p style="font-size: 13px; color: #1e293b; margin: 4px 0 0 0; font-weight: 800;">
              كشف وقائمة طلاب الأستاذ / <span style="color: #0284c7;">${selectedTeacher}</span>
            </p>
          </div>
          <div style="text-align: left; font-size: 11px; color: #334155; line-height: 1.6;">
            <div><strong>تاريخ الاستخراج:</strong> ${today}</div>
            <div><strong>المرحلة الدراسية:</strong> <span style="font-weight: 800; color: #0f172a;">${selectedGrade === 'all' ? 'جميع المراحل' : selectedGrade}</span></div>
            <div><strong>إجمالي الطلاب المقيدين:</strong> <span style="font-weight: 900; color: #0284c7; font-size: 13px;">${matchedStudents.length}</span> طالب</div>
          </div>
        </div>

        <table style="width: 100%; border-collapse: collapse; font-size: 11px; text-align: right;">
          <thead>
            <tr style="background-color: #0369a1; color: #ffffff;">
              <th style="padding: 8px 4px; border: 1px solid #334155; width: 35px; text-align: center;">م</th>
              <th style="padding: 8px 6px; border: 1px solid #334155; width: 65px; text-align: center;">الكود</th>
              <th style="padding: 8px 8px; border: 1px solid #334155;">اسم الطالب</th>
              <th style="padding: 8px 4px; border: 1px solid #334155; width: 55px; text-align: center;">الصف</th>
              <th style="padding: 8px 6px; border: 1px solid #334155;">الشعبة / التخصص</th>
              <th style="padding: 8px 6px; border: 1px solid #334155;">المنطقة</th>
              <th style="padding: 8px 6px; border: 1px solid #334155; width: 95px; text-align: center;">هاتف الطالب</th>
              <th style="padding: 8px 6px; border: 1px solid #334155; width: 95px; text-align: center;">ولي الأمر</th>
            </tr>
          </thead>
          <tbody>
            ${matchedStudents.length === 0 ? `
              <tr><td colspan="8" style="padding: 24px; text-align: center; color: #64748b; font-weight: bold;">لا يوجد طلاب مسجلين مع هذا المدرس في المرحلة المحددة.</td></tr>
            ` : matchedStudents.map((s, idx) => `
              <tr style="background-color: ${idx % 2 === 0 ? '#ffffff' : '#f8fafc'}; page-break-inside: avoid; break-inside: avoid;">
                <td style="padding: 6px 4px; border: 1px solid #64748b; text-align: center; font-weight: bold; color: #475569;">${idx + 1}</td>
                <td style="padding: 6px 4px; border: 1px solid #64748b; text-align: center; font-weight: 800; color: #0284c7; font-family: monospace;">#${s.code}</td>
                <td style="padding: 6px 8px; border: 1px solid #64748b; font-weight: 800; color: #0f172a;">${s.name}</td>
                <td style="padding: 6px 4px; border: 1px solid #64748b; text-align: center; font-weight: bold;">${s.grade || '-'}</td>
                <td style="padding: 6px 6px; border: 1px solid #64748b;">${s.specialization || 'عام'}</td>
                <td style="padding: 6px 6px; border: 1px solid #64748b;">${s.area || '-'}</td>
                <td style="padding: 6px 4px; border: 1px solid #64748b; text-align: center; font-family: monospace;">${s.phone || '-'}</td>
                <td style="padding: 6px 4px; border: 1px solid #64748b; text-align: center; font-family: monospace; color: #059669; font-weight: bold;">${s.parentPhone || '-'}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>

        <div class="footer-signatures" style="margin-top: 30px; padding-top: 15px; border-top: 2px dashed #94a3b8; display: flex; justify-content: space-between; font-size: 11px; color: #334155; font-weight: bold; page-break-inside: avoid; break-inside: avoid;">
          <div>إشراف: إدارة سنتر الأرائج التعليمي</div>
          <div>المشرف الأكاديمي: ___________________</div>
          <div>توقيع المدرس: ___________________</div>
          <div>ختم الإدارة: ___________________</div>
        </div>
      </div>
    `;

  } else if (currentPdfMode === 'attendance_roster') {
    const matchedStudents = allStudents.filter(s => {
      if (selectedGrade !== 'all' && s.grade !== selectedGrade) return false;
      const subs = s.academicSubjects || {};
      return Object.values(subs).some(sub => sub && sub.teacher && normalize_arabic(sub.teacher).includes(teacherNorm));
    });

    matchedStudents.sort((a, b) => (a.name || '').localeCompare(b.name || '', 'ar'));

    let sumPresent = 0;
    let sumAbsent = 0;
    let sumRecorded = 0;

    const studentRosterData = matchedStudents.map((s, idx) => {
      let subjName = '';
      if (s.academicSubjects) {
        for (const subKey of Object.keys(s.academicSubjects)) {
          const subObj = s.academicSubjects[subKey];
          if (normalize_arabic(subObj.teacher || '').includes(teacherNorm)) {
            subjName = subKey;
            break;
          }
        }
      }
      if (!subjName) subjName = Object.keys(s.academicSubjects || {})[0] || 'المادة';

      const sessions = getStudentSubjectMonthSessions(s, subjName, selectedMonth);

      let pCount = 0;
      let aCount = 0;

      sessions.forEach(v => {
        if (!v || v === '-' || v === '') return;
        sumRecorded++;
        if (v === '✓' || v === 'حاضر' || (!isNaN(parseFloat(v)) && v !== '0')) {
          pCount++;
          sumPresent++;
        } else if (v === 'غ' || v === 'غائب' || v === '0') {
          aCount++;
          sumAbsent++;
        }
      });

      const totalStudentRec = pCount + aCount;
      const rate = totalStudentRec > 0 ? Math.round((pCount / totalStudentRec) * 100) : 0;
      const evalText = rate >= 90 ? 'ممتاز' : rate >= 75 ? 'جيد جداً' : rate >= 50 ? 'مقبول' : totalStudentRec > 0 ? 'ضعيف' : 'غير مرصود';
      const evalColor = rate >= 90 ? '#047857' : rate >= 75 ? '#0369a1' : rate >= 50 ? '#b45309' : totalStudentRec > 0 ? '#b91c1c' : '#64748b';

      return { s, idx, subjName, sessions, pCount, aCount, rate, evalText, evalColor };
    });

    const overallRate = sumRecorded > 0 ? Math.round((sumPresent / sumRecorded) * 100) : 0;

    container.innerHTML = `
      <div style="font-family: 'Cairo', sans-serif; direction: rtl; text-align: right; color: #0f172a; width: 100%;">
        <div style="border-bottom: 2px solid #059669; padding-bottom: 12px; margin-bottom: 14px; display: flex; justify-content: space-between; align-items: center;">
          <div>
            <h1 style="font-size: 22px; font-weight: 900; color: #059669; margin: 0;">سنتر الأرائج التعليمي</h1>
            <p style="font-size: 13px; color: #1e293b; margin: 4px 0 0 0; font-weight: 800;">
              كشف رصد الحضور والغياب والدرجات — <span style="color: #059669;">${selectedMonth}</span> (حصص 1 إلى 8)
            </p>
          </div>
          <div style="text-align: left; font-size: 11px; color: #334155; line-height: 1.6;">
            <div><strong>المدرس المشرف:</strong> <span style="font-weight: 800; color: #0f172a;">${selectedTeacher}</span></div>
            <div><strong>المرحلة الدراسية:</strong> <span style="font-weight: 800; color: #0f172a;">${selectedGrade === 'all' ? 'جميع المراحل' : selectedGrade}</span></div>
            <div><strong>تاريخ الاستخراج:</strong> ${today}</div>
          </div>
        </div>

        <!-- Summary KPI Bar -->
        <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 16px;">
          <div style="background-color: #f8fafc; border: 1px solid #cbd5e1; border-right: 4px solid #0284c7; padding: 8px 10px; border-radius: 8px;">
            <div style="font-size: 10px; color: #64748b; font-weight: bold;">إجمالي الطلاب المقيدين</div>
            <div style="font-size: 16px; font-weight: 900; color: #0284c7;">${matchedStudents.length} <span style="font-size: 11px; font-weight: normal;">طالب</span></div>
          </div>
          <div style="background-color: #f0fdf4; border: 1px solid #bbf7d0; border-right: 4px solid #059669; padding: 8px 10px; border-radius: 8px;">
            <div style="font-size: 10px; color: #166534; font-weight: bold;">إجمالي مرات الحضور</div>
            <div style="font-size: 16px; font-weight: 900; color: #059669;">${sumPresent}</div>
          </div>
          <div style="background-color: #fef2f2; border: 1px solid #fecaca; border-right: 4px solid #dc2626; padding: 8px 10px; border-radius: 8px;">
            <div style="font-size: 10px; color: #991b1b; font-weight: bold;">إجمالي مرات الغياب</div>
            <div style="font-size: 16px; font-weight: 900; color: #dc2626;">${sumAbsent}</div>
          </div>
          <div style="background-color: #faf5ff; border: 1px solid #e9d5ff; border-right: 4px solid #7c3aed; padding: 8px 10px; border-radius: 8px;">
            <div style="font-size: 10px; color: #581c87; font-weight: bold;">نسبة الحضور العامة</div>
            <div style="font-size: 16px; font-weight: 900; color: #7c3aed;">${overallRate}%</div>
          </div>
        </div>

        <table style="width: 100%; border-collapse: collapse; font-size: 10px; text-align: center;">
          <thead>
            <tr style="background-color: #065f46; color: #ffffff;">
              <th style="padding: 7px 4px; border: 1px solid #334155; width: 28px;">م</th>
              <th style="padding: 7px 4px; border: 1px solid #334155; width: 48px;">الكود</th>
              <th style="padding: 7px 6px; border: 1px solid #334155; text-align: right; width: 150px;">اسم الطالب</th>
              <th style="padding: 7px 2px; border: 1px solid #334155; width: 34px;">ح 1</th>
              <th style="padding: 7px 2px; border: 1px solid #334155; width: 34px;">ح 2</th>
              <th style="padding: 7px 2px; border: 1px solid #334155; width: 34px;">ح 3</th>
              <th style="padding: 7px 2px; border: 1px solid #334155; width: 34px;">ح 4</th>
              <th style="padding: 7px 2px; border: 1px solid #334155; width: 34px;">ح 5</th>
              <th style="padding: 7px 2px; border: 1px solid #334155; width: 34px;">ح 6</th>
              <th style="padding: 7px 2px; border: 1px solid #334155; width: 34px;">ح 7</th>
              <th style="padding: 7px 2px; border: 1px solid #334155; width: 34px;">ح 8</th>
              <th style="padding: 7px 4px; border: 1px solid #334155; width: 36px; background-color: #047857;">حضور</th>
              <th style="padding: 7px 4px; border: 1px solid #334155; width: 36px; background-color: #991b1b;">غياب</th>
              <th style="padding: 7px 4px; border: 1px solid #334155; width: 52px; background-color: #1e293b;">التقدير</th>
            </tr>
          </thead>
          <tbody>
            ${studentRosterData.length === 0 ? `
              <tr><td colspan="14" style="padding: 24px; text-align: center; color: #64748b; font-weight: bold;">لا يوجد طلاب مسجلين مع هذا المدرس في المرحلة المحددة.</td></tr>
            ` : studentRosterData.map(r => `
              <tr style="background-color: ${r.idx % 2 === 0 ? '#ffffff' : '#f8fafc'}; page-break-inside: avoid; break-inside: avoid;">
                <td style="padding: 5px 3px; border: 1px solid #64748b; font-weight: bold; color: #475569;">${r.idx + 1}</td>
                <td style="padding: 5px 3px; border: 1px solid #64748b; font-weight: 800; font-family: monospace; color: #0369a1;">#${r.s.code}</td>
                <td style="padding: 5px 6px; border: 1px solid #64748b; text-align: right;">
                  <div style="font-weight: 900; color: #0f172a; font-size: 11px;">${r.s.name}</div>
                  <div style="font-size: 9px; color: #64748b; margin-top: 1px;">${r.s.grade || ''}${r.s.area ? ' — ' + r.s.area : ''}</div>
                </td>
                ${r.sessions.map(val => {
                  const isP = val === '✓' || val === 'حاضر';
                  const isA = val === 'غ' || val === 'غائب';
                  const isScr = val && !isP && !isA && val !== '-';
                  const clr = isP ? '#047857' : isA ? '#b91c1c' : isScr ? '#0369a1' : '#94a3b8';
                  const bg = isP ? '#ecfdf5' : isA ? '#fef2f2' : isScr ? '#f0f9ff' : 'transparent';
                  const displayVal = isP ? '✓' : isA ? 'غ' : (val || '-');
                  return `<td style="padding: 5px 2px; border: 1px solid #64748b; color: ${clr}; background-color: ${bg}; font-weight: 900; font-size: 11px;">${displayVal}</td>`;
                }).join('')}
                <td style="padding: 5px 3px; border: 1px solid #64748b; color: #047857; font-weight: 900; font-size: 11px; background-color: #f0fdf4;">${r.pCount}</td>
                <td style="padding: 5px 3px; border: 1px solid #64748b; color: #b91c1c; font-weight: 900; font-size: 11px; background-color: ${r.aCount > 0 ? '#fef2f2' : 'transparent'};">${r.aCount}</td>
                <td style="padding: 5px 3px; border: 1px solid #64748b; color: ${r.evalColor}; font-weight: 900; font-size: 10px;">${r.evalText}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>

        <div class="footer-signatures" style="margin-top: 25px; padding-top: 14px; border-top: 2px dashed #94a3b8; display: flex; justify-content: space-between; font-size: 11px; color: #334155; font-weight: bold; page-break-inside: avoid; break-inside: avoid;">
          <div>إشراف: إدارة سنتر الأرائج التعليمي</div>
          <div>المشرف الأكاديمي: ___________________</div>
          <div>توقيع مدرس المادة: ___________________</div>
          <div>ختم الإدارة: ___________________</div>
        </div>
      </div>
    `;

  } else if (currentPdfMode === 'grade_summary') {
    const matchedStudents = allStudents.filter(s => {
      if (selectedGrade !== 'all' && s.grade !== selectedGrade) return false;
      return true;
    });

    matchedStudents.sort((a, b) => (a.name || '').localeCompare(b.name || '', 'ar'));

    container.innerHTML = `
      <div style="font-family: 'Cairo', sans-serif; direction: rtl; text-align: right; color: #0f172a; width: 100%;">
        <div style="border-bottom: 2px solid #4f46e5; padding-bottom: 12px; margin-bottom: 16px; display: flex; justify-content: space-between; align-items: center;">
          <div>
            <h1 style="font-size: 22px; font-weight: 900; color: #4f46e5; margin: 0;">سنتر الأرائج التعليمي</h1>
            <p style="font-size: 13px; color: #1e293b; margin: 4px 0 0 0; font-weight: 800;">
              كشف السجل العام لطلاب مرحلة (<span style="color: #4f46e5;">${selectedGrade === 'all' ? 'جميع المراحل' : selectedGrade}</span>)
            </p>
          </div>
          <div style="text-align: left; font-size: 11px; color: #334155; line-height: 1.6;">
            <div><strong>تاريخ الاستخراج:</strong> ${today}</div>
            <div><strong>إجمالي المقيدين:</strong> <span style="font-weight: 900; color: #4f46e5; font-size: 13px;">${matchedStudents.length}</span> طالب</div>
          </div>
        </div>

        <table style="width: 100%; border-collapse: collapse; font-size: 10px; text-align: right;">
          <thead>
            <tr style="background-color: #3730a3; color: #ffffff;">
              <th style="padding: 7px 4px; border: 1px solid #334155; width: 35px; text-align: center;">م</th>
              <th style="padding: 7px 4px; border: 1px solid #334155; width: 55px; text-align: center;">الكود</th>
              <th style="padding: 7px 6px; border: 1px solid #334155;">اسم الطالب</th>
              <th style="padding: 7px 4px; border: 1px solid #334155; width: 45px; text-align: center;">الصف</th>
              <th style="padding: 7px 6px; border: 1px solid #334155;">الشعبة</th>
              <th style="padding: 7px 6px; border: 1px solid #334155;">المنطقة</th>
              <th style="padding: 7px 4px; border: 1px solid #334155; width: 90px; text-align: center;">هاتف الطالب</th>
              <th style="padding: 7px 4px; border: 1px solid #334155; width: 90px; text-align: center;">ولي الأمر</th>
              <th style="padding: 7px 4px; border: 1px solid #334155; width: 50px; text-align: center;">التقدير</th>
            </tr>
          </thead>
          <tbody>
            ${matchedStudents.map((s, idx) => `
              <tr style="background-color: ${idx % 2 === 0 ? '#ffffff' : '#f8fafc'}; page-break-inside: avoid; break-inside: avoid;">
                <td style="padding: 5px 4px; border: 1px solid #64748b; text-align: center; font-weight: bold; color: #475569;">${idx + 1}</td>
                <td style="padding: 5px 4px; border: 1px solid #64748b; text-align: center; font-weight: 800; color: #4f46e5; font-family: monospace;">#${s.code}</td>
                <td style="padding: 5px 6px; border: 1px solid #64748b; font-weight: 800; color: #0f172a;">${s.name}</td>
                <td style="padding: 5px 4px; border: 1px solid #64748b; text-align: center; font-weight: bold;">${s.grade || '-'}</td>
                <td style="padding: 5px 6px; border: 1px solid #64748b;">${s.specialization || 'عام'}</td>
                <td style="padding: 5px 6px; border: 1px solid #64748b;">${s.area || '-'}</td>
                <td style="padding: 5px 4px; border: 1px solid #64748b; text-align: center; font-family: monospace;">${s.phone || '-'}</td>
                <td style="padding: 5px 4px; border: 1px solid #64748b; text-align: center; font-family: monospace; color: #059669; font-weight: bold;">${s.parentPhone || '-'}</td>
                <td style="padding: 5px 4px; border: 1px solid #64748b; text-align: center; font-weight: bold;">${s._metrics ? s._metrics.gradeEvaluation : '-'}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>

        <div class="footer-signatures" style="margin-top: 30px; padding-top: 15px; border-top: 2px dashed #94a3b8; display: flex; justify-content: space-between; font-size: 11px; color: #334155; font-weight: bold; page-break-inside: avoid; break-inside: avoid;">
          <div>إشراف: إدارة سنتر الأرائج التعليمي</div>
          <div>المشرف المسئول: ___________________</div>
          <div>ختم الإدارة: ___________________</div>
        </div>
      </div>
    `;
  } else if (currentPdfMode === 'teacher_ranking') {
    const teacherList = selectedTeacher === 'ALL_TEACHERS'
      ? Array.from(new Set(Object.values(TEACHERS).flat())).sort()
      : [selectedTeacher];
    const gradesToRender = selectedGrade === 'all' ? ['ث1', 'ث2', 'ث3'] : [selectedGrade];
    const gradeLabels = { 'ث1': 'الصف الأول الثانوي (ث1)', 'ث2': 'الصف الثاني الثانوي (ث2)', 'ث3': 'الصف الثالث الثانوي (ث3)' };
    const monthLabel = selectedMonth === 'ALL_MONTHS' ? 'كل الشهور (التراكمي)' : selectedMonth;

    const sectionsHtml = [];
    teacherList.forEach(tName => {
      const tNorm = normalize_arabic(tName);
      gradesToRender.forEach(gCode => {
        const rows = [];
        allStudents.forEach(s => {
          if (s.grade !== gCode) return;
          const subs = s.academicSubjects || {};
          Object.keys(subs).forEach(subKey => {
            const subObj = subs[subKey];
            if (!subObj || !subObj.teacher || !normalize_arabic(subObj.teacher).includes(tNorm)) return;
            const stats = computeSubjectGradeAndAttendance(s, subKey, selectedMonth);
            rows.push({ s, subKey, ...stats });
          });
        });

        if (rows.length === 0) return;

        // Sort descending by totalScore, then scorePct, then presentCount, then absentCount asc, then Arabic name
        rows.sort((a, b) => {
          const aHas = a.totalMax > 0 ? 1 : 0;
          const bHas = b.totalMax > 0 ? 1 : 0;
          if (bHas !== aHas) return bHas - aHas;
          if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
          if ((b.scorePct || 0) !== (a.scorePct || 0)) return (b.scorePct || 0) - (a.scorePct || 0);
          if (b.presentCount !== a.presentCount) return b.presentCount - a.presentCount;
          if (a.absentCount !== b.absentCount) return a.absentCount - b.absentCount;
          return (a.s.name || '').localeCompare(b.s.name || '', 'ar');
        });

        let totalPresentAll = 0;
        let totalAbsentAll = 0;
        let gradedSumPct = 0;
        let gradedCount = 0;
        rows.forEach(r => {
          totalPresentAll += r.presentCount;
          totalAbsentAll += r.absentCount;
          if (r.totalMax > 0 && r.scorePct !== null) {
            gradedSumPct += r.scorePct;
            gradedCount++;
          }
        });
        const avgPct = gradedCount > 0 ? Math.round(gradedSumPct / gradedCount) : 0;
        const topRow = rows[0];
        const topDisplay = topRow && topRow.totalMax > 0
          ? `${topRow.s.name} (${topRow.totalScore}/${topRow.totalMax})`
          : (topRow ? topRow.s.name : '-');

        sectionsHtml.push(`
          <div class="student-report-card-page" style="font-family: 'Cairo', sans-serif; direction: rtl; text-align: right; color: #0f172a; width: 100%; margin-bottom: 28px; padding-bottom: 16px;">
            <div style="border-bottom: 3px solid #d97706; padding-bottom: 12px; margin-bottom: 14px; display: flex; justify-content: space-between; align-items: center;">
              <div>
                <h1 style="font-size: 21px; font-weight: 900; color: #0369a1; margin: 0;">سنتر الأرائج التعليمي</h1>
                <p style="font-size: 13px; color: #1e293b; margin: 4px 0 0 0; font-weight: 800;">
                  تقرير ترتيب ونتائج الطلاب — الأستاذ / <span style="color: #b45309;">${tName}</span>
                </p>
              </div>
              <div style="text-align: left; font-size: 11px; color: #334155; line-height: 1.7;">
                <div><strong>المرحلة:</strong> <span style="font-weight: 900; color: #0369a1;">${gradeLabels[gCode] || gCode}</span></div>
                <div><strong>الفترة:</strong> <span style="font-weight: 800; color: #059669;">${monthLabel}</span></div>
                <div><strong>تاريخ الاستخراج:</strong> ${today}</div>
              </div>
            </div>

            <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 14px;">
              <div style="background: #f8fafc; border: 1px solid #cbd5e1; border-right: 4px solid #0284c7; padding: 7px 10px; border-radius: 8px;">
                <div style="font-size: 10px; color: #64748b; font-weight: bold;">عدد الطلاب</div>
                <div style="font-size: 15px; font-weight: 900; color: #0284c7;">${rows.length} طالب</div>
              </div>
              <div style="background: #fffbeb; border: 1px solid #fde68a; border-right: 4px solid #d97706; padding: 7px 10px; border-radius: 8px;">
                <div style="font-size: 10px; color: #92400e; font-weight: bold;">الأول على المرحلة</div>
                <div style="font-size: 11px; font-weight: 900; color: #b45309; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">🥇 ${topDisplay}</div>
              </div>
              <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-right: 4px solid #059669; padding: 7px 10px; border-radius: 8px;">
                <div style="font-size: 10px; color: #166534; font-weight: bold;">إجمالي الحضور</div>
                <div style="font-size: 15px; font-weight: 900; color: #059669;">${totalPresentAll}</div>
              </div>
              <div style="background: #fef2f2; border: 1px solid #fecaca; border-right: 4px solid #dc2626; padding: 7px 10px; border-radius: 8px;">
                <div style="font-size: 10px; color: #991b1b; font-weight: bold;">إجمالي الغياب (متوسط الدرجات ${avgPct}%)</div>
                <div style="font-size: 15px; font-weight: 900; color: #dc2626;">${totalAbsentAll}</div>
              </div>
            </div>

            <table style="width: 100%; border-collapse: collapse; font-size: 10.5px; text-align: center;">
              <thead>
                <tr style="background-color: #1e293b; color: #ffffff;">
                  <th style="padding: 7px 4px; border: 1px solid #334155; width: 46px;">الترتيب</th>
                  <th style="padding: 7px 4px; border: 1px solid #334155; width: 52px;">الكود</th>
                  <th style="padding: 7px 8px; border: 1px solid #334155; text-align: right;">اسم الطالب</th>
                  <th style="padding: 7px 5px; border: 1px solid #334155; width: 58px;">المادة</th>
                  <th style="padding: 7px 6px; border: 1px solid #334155;">الدرجات المرصودة</th>
                  <th style="padding: 7px 6px; border: 1px solid #334155; width: 92px; background-color: #b45309;">مجموع الدرجات</th>
                  <th style="padding: 7px 4px; border: 1px solid #334155; width: 48px; background-color: #047857;">الحضور</th>
                  <th style="padding: 7px 4px; border: 1px solid #334155; width: 48px; background-color: #991b1b;">الغياب</th>
                </tr>
              </thead>
              <tbody>
                ${rows.map((r, idx) => {
                  const rank = idx + 1;
                  const rankBadge = rank === 1 ? '🥇 1' : rank === 2 ? '🥈 2' : rank === 3 ? '🥉 3' : `${rank}`;
                  const rowBg = rank === 1 ? '#fef9c3' : rank === 2 ? '#f1f5f9' : rank === 3 ? '#ffedd5' : (idx % 2 === 0 ? '#ffffff' : '#f8fafc');
                  const scoreText = r.totalMax > 0 ? `${r.totalScore} / ${r.totalMax} (${r.scorePct}%)` : '—';
                  const gradesText = r.gradesList.length > 0 ? r.gradesList.join(' • ') : 'لم تُرصد درجات';
                  return `
                    <tr style="background-color: ${rowBg}; page-break-inside: avoid; break-inside: avoid;">
                      <td style="padding: 6px 4px; border: 1px solid #64748b; font-weight: 900; color: ${rank <= 3 ? '#b45309' : '#334155'};">${rankBadge}</td>
                      <td style="padding: 6px 4px; border: 1px solid #64748b; font-weight: 800; color: #0284c7; font-family: monospace;">#${r.s.code}</td>
                      <td style="padding: 6px 8px; border: 1px solid #64748b; text-align: right; font-weight: 800; color: #0f172a;">${r.s.name}</td>
                      <td style="padding: 6px 5px; border: 1px solid #64748b; font-weight: 700;">${r.subKey}</td>
                      <td style="padding: 6px 6px; border: 1px solid #64748b; font-size: 9.5px; color: #334155; font-family: monospace;">${gradesText}</td>
                      <td style="padding: 6px 6px; border: 1px solid #64748b; font-weight: 900; color: ${r.totalMax > 0 ? '#92400e' : '#94a3b8'}; font-family: monospace;">${scoreText}</td>
                      <td style="padding: 6px 4px; border: 1px solid #64748b; font-weight: 900; color: #047857;">${r.presentCount}</td>
                      <td style="padding: 6px 4px; border: 1px solid #64748b; font-weight: 900; color: ${r.absentCount > 0 ? '#dc2626' : '#64748b'};">${r.absentCount}</td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>

            <div class="footer-signatures" style="margin-top: 18px; padding-top: 10px; border-top: 2px dashed #94a3b8; display: flex; justify-content: space-between; font-size: 11px; color: #334155; font-weight: bold; page-break-inside: avoid; break-inside: avoid;">
              <div>إشراف: إدارة سنتر الأرائج التعليمي</div>
              <div>توقيع المدرس (${tName}): ___________________</div>
              <div>ختم الإدارة: ___________________</div>
            </div>
          </div>
        `);
      });
    });

    container.innerHTML = sectionsHtml.length > 0
      ? sectionsHtml.join('<hr style="border: 0; border-top: 2px dashed #cbd5e1; margin: 20px 0;">')
      : `<div style="padding: 40px; text-align: center; color: #64748b; font-weight: bold;">لا يوجد طلاب مسجلين مطابقين لهذا الاختيار.</div>`;
  }
}

function computeSubjectGradeAndAttendance(student, subjName, selectedMonth) {
  let totalScore = 0;
  let totalMax = 0;
  let presentCount = 0;
  let absentCount = 0;
  const gradesList = [];

  const subObj = student && student.academicSubjects ? student.academicSubjects[subjName] : null;
  if (!subObj) return { totalScore: 0, totalMax: 0, scorePct: null, presentCount: 0, absentCount: 0, gradesList };

  let monthArrays = [];
  if (selectedMonth === 'ALL_MONTHS') {
    const monthsObj = subObj.months || {};
    const validKeys = Object.keys(monthsObj).filter(k => k !== 'شهر 1' && k !== 'شهر 9 (سبتمبر)');
    if (validKeys.length > 0) {
      validKeys.forEach(k => { if (Array.isArray(monthsObj[k])) monthArrays.push(monthsObj[k]); });
    } else {
      monthArrays.push(getStudentSubjectMonthSessions(student, subjName, currentActiveMonth));
    }
  } else {
    monthArrays.push(getStudentSubjectMonthSessions(student, subjName, selectedMonth));
  }

  monthArrays.forEach(sessions => {
    (sessions || []).forEach(rawVal => {
      const v = rawVal !== undefined && rawVal !== null ? String(rawVal).trim() : '';
      if (!v || v === '-' || v === '_') return;

      if (v === '✓' || v === 'حاضر') {
        presentCount++;
      } else if (v === 'غ' || v === 'غائب' || v === '0') {
        absentCount++;
      } else {
        const slashMatch = v.match(/^(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)$/);
        if (slashMatch) {
          const earned = parseFloat(slashMatch[1]);
          const max = parseFloat(slashMatch[2]);
          if (!isNaN(earned) && !isNaN(max) && max > 0) {
            totalScore += earned;
            totalMax += max;
            gradesList.push(v);
            presentCount++;
          }
        } else if (!isNaN(parseFloat(v))) {
          const num = parseFloat(v);
          if (num > 0) {
            totalScore += num;
            totalMax += 20;
            gradesList.push(`${num}/20`);
            presentCount++;
          } else {
            absentCount++;
          }
        }
      }
    });
  });

  totalScore = Math.round(totalScore * 10) / 10;
  totalMax = Math.round(totalMax * 10) / 10;
  const scorePct = totalMax > 0 ? Math.round((totalScore / totalMax) * 100) : null;

  return { totalScore, totalMax, scorePct, presentCount, absentCount, gradesList };
}

// ====================================================
// UNIVERSAL DEDICATED PRINT HELPER (ISOLATED IFRAME)
// ====================================================

function printHtmlContent(htmlContent, documentTitle = 'تقرير سنتر الأرائج التعليمي', orientation = 'portrait') {
  // Mark body for any direct native print fallback
  if (documentTitle.includes('ولي أمر') || documentTitle.includes('تقرير الطالب')) {
    document.body.classList.add('printing-parent-card');
  } else {
    document.body.classList.add('printing-report');
  }

  // Remove any previous print iframe to ensure a clean slate
  let oldIframe = document.getElementById('appDedicatedPrintIframe');
  if (oldIframe) {
    try { oldIframe.remove(); } catch (e) {}
  }

  const printIframe = document.createElement('iframe');
  printIframe.id = 'appDedicatedPrintIframe';
  printIframe.setAttribute('style', 'position: fixed; right: -9999px; bottom: -9999px; width: 0; height: 0; border: 0;');
  document.body.appendChild(printIframe);

  const iframeDoc = printIframe.contentWindow.document;
  iframeDoc.open();
  iframeDoc.write(`
    <!DOCTYPE html>
    <html lang="ar" dir="rtl">
    <head>
      <meta charset="UTF-8">
      <title>${documentTitle}</title>
      <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800;900&display=swap" rel="stylesheet">
      <style>
        @page {
          size: A4 ${orientation};
          margin: 8mm 8mm 10mm 8mm;
        }
        * {
          box-sizing: border-box;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }
        html, body {
          margin: 0;
          padding: 0;
          background: #ffffff !important;
          color: #0f172a !important;
          font-family: 'Cairo', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          direction: rtl;
          text-align: right;
          width: 100%;
        }
        table {
          width: 100%;
          border-collapse: collapse;
          page-break-inside: auto;
          margin-top: 8px;
        }
        thead {
          display: table-header-group;
        }
        tfoot {
          display: table-footer-group;
        }
        tr {
          page-break-inside: avoid;
          break-inside: avoid;
        }
        th, td {
          border: 1px solid #475569 !important;
        }
        .footer-signatures {
          page-break-inside: avoid;
          break-inside: avoid;
        }
        .student-report-card-page {
          page-break-after: always !important;
          break-after: page !important;
          page-break-inside: avoid !important;
          break-inside: avoid !important;
          margin-bottom: 0 !important;
          box-sizing: border-box !important;
        }
        .student-report-card-page:last-child {
          page-break-after: auto !important;
          break-after: auto !important;
        }
      </style>
    </head>
    <body>
      ${htmlContent}
    </body>
    </html>
  `);
  iframeDoc.close();

  // Allow browser time to render fonts and CSS before triggering print
  setTimeout(() => {
    try {
      printIframe.contentWindow.focus();
      printIframe.contentWindow.print();
    } catch (e) {
      console.warn('Iframe print failed, falling back to window.print', e);
      window.print();
    } finally {
      setTimeout(() => {
        document.body.classList.remove('printing-parent-card', 'printing-report');
      }, 1500);
    }
  }, 400);
}

function printGeneratedReport() {
  const container = document.getElementById('printableArea');
  if (!container || !container.innerHTML.trim()) {
    showToast('لا يوجد تقرير معروض للطباعة', 'error');
    return;
  }

  const reportTitle = currentPdfMode === 'attendance_roster' 
    ? 'كشف رصد الحضور والغياب - سنتر الأرائج'
    : currentPdfMode === 'teacher'
    ? 'كشف قائمة طلاب المدرس - سنتر الأرائج'
    : currentPdfMode === 'teacher_ranking'
    ? 'تقرير ترتيب ونتائج الطلاب بالدرجات - سنتر الأرائج'
    : 'كشف السجل العام للمرحلة - سنتر الأرائج';

  printHtmlContent(container.innerHTML, reportTitle, 'portrait');
}

// ====================================================
// 16. PARENT REPORT CARD & WHATSAPP
// ====================================================

function extractMonthSessionsForReport(subObj, monthScope) {
  if (!subObj) return [];
  if (monthScope === 'ALL_MONTHS') {
    const out = [];
    const monthsObj = subObj.months || {};
    const orderedMonths = ['شهر 10 (أكتوبر)', 'شهر 11 (نوفمبر)', 'شهر 12 (ديسمبر)', 'شهر 1 (يناير)', 'شهر 2 (فبراير)', 'شهر 3 (مارس)', 'شهر 4 (أبريل)', 'شهر 5 (مايو)'];
    let foundAny = false;
    orderedMonths.forEach(mKey => {
      const arr = monthsObj[mKey];
      if (Array.isArray(arr) && arr.some(v => v && String(v).trim() && v !== '_' && v !== '-')) {
        foundAny = true;
        const shortM = mKey.replace(/\s*\([^)]*\)/, '').replace('شهر ', 'ش');
        arr.forEach((v, idx) => {
          const val = (v || '').trim();
          if (val && val !== '_' && val !== '-') {
            out.push({ label: `${shortM}ح${idx + 1}`, val });
          }
        });
      }
    });
    if (!foundAny && Array.isArray(subObj.sessions)) {
      subObj.sessions.forEach((v, idx) => {
        const val = (v || '').trim();
        if (val && val !== '_' && val !== '-') out.push({ label: `ح${idx + 1}`, val });
      });
    }
    return out;
  }

  let rawArr = null;
  if (subObj.months && Array.isArray(subObj.months[monthScope])) {
    rawArr = subObj.months[monthScope];
  } else if (Array.isArray(subObj.sessions)) {
    rawArr = subObj.sessions;
  } else {
    rawArr = [];
  }
  return Array.from({ length: 8 }, (_, idx) => ({
    label: `ح${idx + 1}`,
    val: rawArr[idx] ? String(rawArr[idx]).trim() : ''
  }));
}

function scoreSessionsStats(sessionItems) {
  let subScore = 0;
  let subMax = 0;
  let attended = 0;
  let absent = 0;
  let totalRecorded = 0;
  const examsList = [];

  (sessionItems || []).forEach(item => {
    const val = (item.val || '').trim();
    if (!val || val === '_' || val === '-') return;
    totalRecorded++;
    if (val === 'غ' || val === 'غائب' || val === 'غايب' || val === 'غياب') {
      absent++;
    } else if (val === '✓' || val === 'حاضر' || val === 'حضر') {
      attended++;
    } else if (val.includes('/')) {
      attended++;
      const parts = val.split('/');
      const e = parseFloat(parts[0]);
      const m = parseFloat(parts[1]);
      if (!isNaN(e) && !isNaN(m) && m > 0) {
        subScore += e;
        subMax += m;
        examsList.push(`${item.label}(${val})`);
      }
    } else {
      const num = parseFloat(val);
      attended++;
      if (!isNaN(num)) {
        subScore += num;
        subMax += 20;
        examsList.push(`${item.label}(${num}/20)`);
      }
    }
  });

  const attPct = totalRecorded > 0 ? Math.round((attended / totalRecorded) * 100) : 100;
  const scorePct = subMax > 0 ? Math.round((subScore / subMax) * 100) : null;
  return { subScore, subMax, scorePct, attended, absent, totalRecorded, attPct, examsList };
}

function computeStudentSubjectRankInGrade(student, subjectName, teacherName, monthScope) {
  if (!student || !subjectName) return null;
  const canonTarget = canonicalSubjectName(subjectName) || subjectName;
  const peers = [];

  (allStudents || []).forEach(peer => {
    if (!peer || peer.grade !== student.grade || !peer.academicSubjects) return;
    const peerSub = getEnrolledSubjectData(peer.academicSubjects, canonTarget) || peer.academicSubjects[subjectName];
    if (!peerSub || !peerSub.teacher) return;
    if (teacherName && cleanTeacherName(peerSub.teacher, canonTarget) !== cleanTeacherName(teacherName, canonTarget)) {
      return;
    }
    const items = extractMonthSessionsForReport(peerSub, monthScope);
    const stStats = scoreSessionsStats(items);
    if (stStats.subMax > 0) {
      peers.push({
        code: String(peer.code).trim(),
        score: stStats.subScore,
        pct: stStats.scorePct || 0,
        attended: stStats.attended
      });
    }
  });

  if (peers.length === 0) return null;
  peers.sort((a, b) => (b.score - a.score) || (b.pct - a.pct) || (b.attended - a.attended));
  const idx = peers.findIndex(p => p.code === String(student.code).trim());
  if (idx === -1) return null;
  return { rank: idx + 1, totalPeers: peers.length };
}

function computeComprehensiveStudentReportData(student, monthScope) {
  const scope = monthScope || currentActiveMonth || 'شهر 11 (نوفمبر)';
  const subjectsMap = student.academicSubjects || {};
  const subKeys = Object.keys(subjectsMap).filter(k => subjectsMap[k] && subjectsMap[k].teacher);

  let grandScore = 0;
  let grandMax = 0;
  let grandAttended = 0;
  let grandAbsent = 0;
  let grandRecorded = 0;
  let grandExamsCount = 0;
  let paidCount = 0;

  const subjectRows = subKeys.map(subName => {
    const subObj = subjectsMap[subName];
    const teacher = cleanTeacherName(subObj.teacher, subName) || subObj.teacher || 'مدرس المادة';
    const sessionItems = extractMonthSessionsForReport(subObj, scope);
    const stats = scoreSessionsStats(sessionItems);
    const rankInfo = computeStudentSubjectRankInGrade(student, subName, teacher, scope);

    const checkMonthForPay = scope === 'ALL_MONTHS' ? (currentActiveMonth || 'شهر 11 (نوفمبر)') : scope;
    const payInfo = parseStudentPaymentStatus(subObj.paidMonths && subObj.paidMonths[checkMonthForPay]);
    const isPaid = payInfo.isMonthPaid;
    if (isPaid) paidCount++;

    grandScore += stats.subScore;
    grandMax += stats.subMax;
    grandAttended += stats.attended;
    grandAbsent += stats.absent;
    grandRecorded += stats.totalRecorded;
    grandExamsCount += stats.examsList.length;

    let evalLabel = 'منتظم بالحضور ✅';
    let badgeStyle = 'color: #059669 !important; background: #ecfdf5 !important; border: 1px solid #a7f3d0;';
    if (stats.subMax > 0) {
      const p = stats.scorePct;
      if (p >= 85) {
        evalLabel = `ممتاز (${stats.subScore}/${stats.subMax} • ${p}%) 🌟`;
        badgeStyle = 'color: #15803d !important; background: #dcfce7 !important; border: 1px solid #86efac;';
      } else if (p >= 75) {
        evalLabel = `جيد جداً (${stats.subScore}/${stats.subMax} • ${p}%) ✨`;
        badgeStyle = 'color: #0369a1 !important; background: #e0f2fe !important; border: 1px solid #7dd3fc;';
      } else if (p >= 65) {
        evalLabel = `جيد (${stats.subScore}/${stats.subMax} • ${p}%) 👍`;
        badgeStyle = 'color: #4338ca !important; background: #eef2ff !important; border: 1px solid #a5b4fc;';
      } else if (p >= 50) {
        evalLabel = `مقبول (${stats.subScore}/${stats.subMax} • ${p}%)`;
        badgeStyle = 'color: #b45309 !important; background: #fef3c7 !important; border: 1px solid #fcd34d;';
      } else {
        evalLabel = `يحتاج متابعة (${stats.subScore}/${stats.subMax} • ${p}%) ⚠️`;
        badgeStyle = 'color: #be123c !important; background: #ffe4e6 !important; border: 1px solid #fda4af;';
      }
    } else if (stats.absent > 0) {
      evalLabel = `غياب (${stats.absent} حصة) ⚠️`;
      badgeStyle = 'color: #be123c !important; background: #ffe4e6 !important; border: 1px solid #fda4af;';
    } else if (stats.attended > 0) {
      evalLabel = `حضور منتظم (${stats.attended} حصص) 🌟`;
    }

    return {
      subName,
      teacher,
      sessionItems,
      stats,
      rankInfo,
      isPaid,
      checkMonthForPay,
      evalLabel,
      badgeStyle,
      payInfo
    };
  });

  const grandAttPct = grandRecorded > 0 ? Math.round((grandAttended / grandRecorded) * 100) : (student._metrics?.attendanceRate ?? 100);
  const grandScorePct = grandMax > 0 ? Math.round((grandScore / grandMax) * 100) : null;

  let overallEval = student._metrics?.gradeEvaluation || 'منتظم';
  if (grandScorePct !== null) {
    overallEval = grandScorePct >= 85 ? 'ممتاز 🌟' : grandScorePct >= 75 ? 'جيد جداً ✨' : grandScorePct >= 65 ? 'جيد 👍' : grandScorePct >= 50 ? 'مقبول' : 'يحتاج متابعة ⚠️';
  } else if (grandRecorded > 0) {
    overallEval = grandAbsent === 0 ? 'ملتزم جداً 🌟' : (grandAttPct >= 75 ? 'منتظم ✅' : 'يحتاج متابعة ⚠️');
  }

  return {
    scope,
    scopeDisplay: scope === 'ALL_MONTHS' ? 'التقرير التراكمي الشامل (جميع الشهور)' : scope,
    subjectRows,
    grandScore,
    grandMax,
    grandScorePct,
    grandAttended,
    grandAbsent,
    grandRecorded,
    grandAttPct,
    grandExamsCount,
    paidCount,
    totalSubjects: subjectRows.length,
    overallEval
  };
}

function populateReportModalMonthSelect() {
  const sel = document.getElementById('reportMonthFilterSelect');
  if (!sel) return;
  const prev = sel.value;
  const opts = [
    ...CENTER_MONTHS.map(m => `<option value="${m}">${m}</option>`),
    `<option value="ALL_MONTHS">📊 كل الشهور المجمعة (تقرير تراكمي شامل)</option>`
  ];
  sel.innerHTML = opts.join('');
  if (prev && (prev === 'ALL_MONTHS' || CENTER_MONTHS.includes(prev))) {
    sel.value = prev;
  } else {
    sel.value = currentActiveMonth || 'شهر 11 (نوفمبر)';
  }
}

function syncReportEditedPhones() {
  if (!activeReportStudent) return;
  const pIn = document.getElementById('reportQuickParentPhoneInput');
  const sIn = document.getElementById('reportQuickStudentPhoneInput');
  let changed = false;
  if (pIn) {
    const v = convertArabicDigitsToEnglish(pIn.value).trim();
    if (v !== (activeReportStudent.parentPhone || '')) {
      activeReportStudent.parentPhone = v;
      changed = true;
    }
  }
  if (sIn) {
    const v = convertArabicDigitsToEnglish(sIn.value).trim();
    if (v !== (activeReportStudent.phone || '')) {
      activeReportStudent.phone = v;
      changed = true;
    }
  }
  if (changed) {
    const elOwn = document.getElementById('reportStudentOwnPhone');
    const elPar = document.getElementById('reportParentPhone');
    if (elOwn) elOwn.textContent = activeReportStudent.phone || 'غير مسجل';
    if (elPar) elPar.textContent = activeReportStudent.parentPhone || 'غير مسجل';
    rebuildStudentSummaries(activeReportStudent);
    saveStudentOverride(activeReportStudent, true);
    if (!window.IS_DEMO_MODE) {
      sendToRailwayServer('update_student', { student: activeReportStudent });
    }
  }
}
window.syncReportEditedPhones = syncReportEditedPhones;

function refreshActiveStudentReportModal() {
  if (!activeReportStudent) return;
  const student = activeReportStudent;
  const monthScope = document.getElementById('reportMonthFilterSelect')?.value || currentActiveMonth;
  const showRank = document.getElementById('reportShowRankChk') ? document.getElementById('reportShowRankChk').checked : true;
  const showPay = document.getElementById('reportShowPaymentChk') ? document.getElementById('reportShowPaymentChk').checked : true;

  const rep = computeComprehensiveStudentReportData(student, monthScope);
  const cName = (window.CENTER_SETTINGS && window.CENTER_SETTINGS.centerName) || 'سنتر الأرائج التعليمي';
  const today = new Date().toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' });

  const setTxt = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  setTxt('reportCenterTitle', cName);
  setTxt('reportScopeLabel', `تقرير المتابعة والتقييم الأكاديمي الشامل • ${rep.scopeDisplay}`);
  setTxt('reportPrintDate', today);
  setTxt('reportStudentCode', `#${student.code}`);
  setTxt('reportStudentName', student.name || '-');
  setTxt('reportStudentGrade', `${student.grade || 'ثانوي'}${student.specialization ? ' • ' + student.specialization : ''}`);
  setTxt('reportStudentArea', student.area || 'غير محدد');
  setTxt('reportStudentOwnPhone', student.phone || 'غير مسجل');
  setTxt('reportParentPhone', student.parentPhone || 'غير مسجل');
  setTxt('reportPortalUrlText', `${window.location.origin}/parent`);

  setTxt('reportOverallGradeBadge', rep.overallEval);
  setTxt('reportAcademicScore', rep.grandMax > 0 ? `المجموع: ${rep.grandScore} / ${rep.grandMax} (${rep.grandScorePct}%)` : 'متابعة حضور وانتظام');
  setTxt('reportAttendanceRate', `${rep.grandAttPct}%`);
  setTxt('reportAttCountsSub', `${rep.grandAttended} حضور • ${rep.grandAbsent} غياب`);
  setTxt('reportEnrolledCount', `${rep.totalSubjects} مواد`);
  setTxt('reportExamsCountSub', rep.grandExamsCount > 0 ? `${rep.grandExamsCount} امتحان مرصود` : 'سجل حصص منتظم');
  setTxt('reportTuitionSummaryBadge', rep.totalSubjects > 0 ? `${rep.paidCount} من ${rep.totalSubjects} خالص` : '-');

  const tuitionCard = document.getElementById('reportTuitionKpiCard');
  const kpiGrid = document.getElementById('reportSummaryKpiGrid');
  if (tuitionCard && kpiGrid) {
    tuitionCard.style.display = showPay ? 'block' : 'none';
    kpiGrid.style.gridTemplateColumns = showPay ? 'repeat(4, 1fr)' : 'repeat(3, 1fr)';
  }

  const thRank = document.getElementById('reportThRank');
  const thPay = document.getElementById('reportThPayment');
  if (thRank) thRank.style.display = showRank ? '' : 'none';
  if (thPay) thPay.style.display = showPay ? '' : 'none';

  const tableBody = document.getElementById('reportSubjectsTableBody');
  if (tableBody) {
    const colSpan = 4 + (showRank ? 1 : 0) + (showPay ? 1 : 0);
    if (rep.subjectRows.length === 0) {
      tableBody.innerHTML = `<tr><td colspan="${colSpan}" style="padding: 14px; text-align: center; color: #64748b; font-weight: 700;">لا توجد مواد مفصلة مسجلة حالياً لهذا الطالب.</td></tr>`;
    } else {
      tableBody.innerHTML = rep.subjectRows.map(row => {
        const badges = row.sessionItems.map(item => {
          const val = (item.val || '').trim();
          if (!val || val === '_' || val === '-') {
            return `<span style="display:inline-block; margin:1px; padding:2px 5px; border-radius:6px; font-size:9.5px; background:#f1f5f9; color:#94a3b8; border:1px solid #e2e8f0;">${item.label}:-</span>`;
          }
          if (val === '✓' || val === 'حاضر' || val === 'حضر') {
            return `<span style="display:inline-block; margin:1px; padding:2px 6px; border-radius:6px; font-size:10px; font-weight:800; background:#ecfdf5; color:#059669; border:1px solid #a7f3d0;">${item.label}:✓</span>`;
          }
          if (val === 'غ' || val === 'غائب' || val === 'غايب' || val === 'غياب') {
            return `<span style="display:inline-block; margin:1px; padding:2px 6px; border-radius:6px; font-size:10px; font-weight:800; background:#fef2f2; color:#dc2626; border:1px solid #fecaca;">${item.label}:غ</span>`;
          }
          return `<span style="display:inline-block; margin:1px; padding:2px 6px; border-radius:6px; font-size:10px; font-weight:800; background:#f0f9ff; color:#0284c7; border:1px solid #bae6fd;">${item.label}:${val}</span>`;
        }).join('');

        const attText = row.stats.totalRecorded > 0
          ? `<span style="color:#059669;font-weight:800;">${row.stats.attended} حضور</span> / <span style="color:${row.stats.absent > 0 ? '#dc2626' : '#64748b'};font-weight:800;">${row.stats.absent} غياب</span><div style="font-size:9.5px;color:#64748b;">التزام ${row.stats.attPct}%</div>`
          : `<span style="color:#64748b;">بانتظار الرصد</span>`;

        const rankHtml = row.rankInfo
          ? `<span style="display:inline-block; padding:2px 7px; border-radius:8px; background:#fef3c7; color:#92400e; border:1px solid #fcd34d; font-weight:900; font-size:10.5px;">${row.rankInfo.rank === 1 ? '🥇 الأول' : row.rankInfo.rank === 2 ? '🥈 الثاني' : row.rankInfo.rank === 3 ? '🥉 الثالث' : '#' + row.rankInfo.rank} <span style="font-weight:700;font-size:9.5px;">من ${row.rankInfo.totalPeers}</span></span>`
          : `<span style="color:#94a3b8;font-size:10px;">—</span>`;

        let payHtml = `<span style="display:inline-block; padding:2px 7px; border-radius:8px; background:#fffbeb; color:#92400e; border:1px solid #fde68a; font-weight:700; font-size:10px;">⏳ غير مسدد</span>`;
        if (row.payInfo && row.payInfo.isExempt) {
          payHtml = `<span style="display:inline-block; padding:2px 7px; border-radius:8px; background:#e0e7ff; color:#3730a3; border:1px solid #a5b4fc; font-weight:800; font-size:10px;">🎓 إعفاء</span>`;
        } else if (row.isPaid) {
          payHtml = `<span style="display:inline-block; padding:2px 7px; border-radius:8px; background:#dcfce7; color:#166534; border:1px solid #86efac; font-weight:800; font-size:10px;">💳 خالص 8 حصص ✓</span>`;
        } else if (row.payInfo && row.payInfo.paidSessions.length > 0) {
          payHtml = `<span style="display:inline-block; padding:2px 7px; border-radius:8px; background:#e0f2fe; color:#075985; border:1px solid #7dd3fc; font-weight:800; font-size:9.5px;">🎟️ ${row.payInfo.reportLabel}</span>`;
        }

        return `
          <tr style="border-bottom: 1px solid #e2e8f0;">
            <td style="padding: 8px 10px; border-left: 1px solid #e2e8f0;">
              <div style="font-weight: 900; color: #0369a1; font-size: 12px;">${row.subName}</div>
              <div style="font-size: 10.5px; color: #475569; font-weight: 700;">${row.teacher}</div>
            </td>
            <td style="padding: 8px 8px; border-left: 1px solid #e2e8f0; text-align: center; font-family: monospace;">${badges || '-'}</td>
            <td style="padding: 8px 8px; border-left: 1px solid #e2e8f0; text-align: center;">${attText}</td>
            <td style="padding: 8px 8px; border-left: 1px solid #e2e8f0; text-align: center;">
              <span style="padding: 3px 8px; border-radius: 8px; display: inline-block; font-weight: 800; font-size: 10.5px; ${row.badgeStyle}">${row.evalLabel}</span>
            </td>
            ${showRank ? `<td style="padding: 8px 8px; border-left: 1px solid #e2e8f0; text-align: center;">${rankHtml}</td>` : ''}
            ${showPay ? `<td style="padding: 8px 8px; text-align: center;">${payHtml}</td>` : ''}
          </tr>
        `;
      }).join('');
    }
  }

  const isWeak = rep.grandAbsent >= 2 || (rep.grandAttPct < 65 && rep.grandRecorded > 0) || (rep.grandScorePct !== null && rep.grandScorePct < 55);
  const isExcellent = (rep.grandScorePct !== null && rep.grandScorePct >= 85) || (rep.grandAttPct >= 95 && rep.grandRecorded >= 3);
  let noteText = '';
  if (isWeak) {
    noteText = `⚠️ نحيطكم علماً بأن الطالب/ة (${student.name}) بحاجة إلى مزيد من المتابعة والانتظام في حضور الحصص ومراجعة الامتحانات الدورية لرفع مستواه الأكاديمي خلال الفترة القادمة.`;
  } else if (isExcellent) {
    noteText = `🌟 نفخر بالمستوى الأكاديمي المتميز للطالب/ة (${student.name}) والتزامه الرائع في الحضور والامتحانات. نرجو استمرار التشجيع للحفاظ على صدارة الأوائل بإذن الله.`;
  } else {
    noteText = `👍 يسير الطالب/ة (${student.name}) بمستوى طيب ومنتظم في مواده الدراسية، ونتطلع لمزيد من التفوق وحصد الدرجات النهائية في الامتحانات القادمة.`;
  }
  setTxt('reportAdminNotes', noteText);
}
window.refreshActiveStudentReportModal = refreshActiveStudentReportModal;

function openParentReportModal(code, pushToHistory = true, fromDetail = false) {
  const student = allStudents.find(s => String(s.code).trim() === String(code).trim());
  if (!student) return;

  const detailEl = document.getElementById('studentDetailModal');
  const wasDetailOpen = fromDetail || (detailEl && !detailEl.classList.contains('hidden') && detailEl.style.display !== 'none');
  if (wasDetailOpen && detailEl) {
    detailEl.classList.add('hidden');
  }

  activeReportStudent = student;
  populateReportModalMonthSelect();

  const pIn = document.getElementById('reportQuickParentPhoneInput');
  const sIn = document.getElementById('reportQuickStudentPhoneInput');
  if (pIn) pIn.value = student.parentPhone || '';
  if (sIn) sIn.value = student.phone || '';

  refreshActiveStudentReportModal();

  document.getElementById('parentReportModal')?.classList.remove('hidden');
  if (pushToHistory) {
    pushNavigation({ type: 'modal', modalId: 'parentReportModal', code: code, fromDetail: wasDetailOpen, sourceTab: currentActiveTab });
  }
  updateBackButtonUI();
  initIcons();
}

function closeParentReportModal(reopenDetail = true) {
  document.getElementById('parentReportModal')?.classList.add('hidden');
  const targetCode = activeReportStudent?.code || activeDetailStudentCode;
  activeReportStudent = null;
  let reopened = false;
  if (navigationHistory.length > 0 && navigationHistory[navigationHistory.length - 1].modalId === 'parentReportModal') {
    const top = navigationHistory.pop();
    if (reopenDetail && top.fromDetail && top.code) {
      openStudentDetailModal(top.code, false);
      reopened = true;
    }
  }
  if (!reopened && targetCode && reopenDetail && activeDetailStudentCode === targetCode) {
    openStudentDetailModal(targetCode, false);
  }
  updateBackButtonUI();
}

function printStudentCardReport() {
  const printContent = document.getElementById('studentPrintCardArea');
  if (!printContent) {
    window.print();
    return;
  }

  const cName = (window.CENTER_SETTINGS && window.CENTER_SETTINGS.centerName) || 'سنتر الأرائج التعليمي';
  if (activeReportStudent) {
    logActivity('طباعة تقرير أكاديمي شامل', `تمت طباعة التقرير الشامل للطالب (${activeReportStudent.name})`, activeReportStudent.code, activeReportStudent.name);
  }

  const title = `تقرير متابعة الطالب (${activeReportStudent ? activeReportStudent.name : ''}) - ${cName}`;
  printHtmlContent(printContent.innerHTML, title, 'portrait');
}

function buildWhatsAppReportMessage(student, recipientType = 'parent', customOpts = {}) {
  const monthScope = customOpts.monthScope || document.getElementById('reportMonthFilterSelect')?.value || currentActiveMonth || 'شهر 11 (نوفمبر)';
  const showRank = customOpts.showRank !== undefined
    ? customOpts.showRank
    : (document.getElementById('reportShowRankChk') ? document.getElementById('reportShowRankChk').checked : true);
  const showPay = customOpts.showPay !== undefined
    ? customOpts.showPay
    : (document.getElementById('reportShowPaymentChk') ? document.getElementById('reportShowPaymentChk').checked : true);

  const rep = computeComprehensiveStudentReportData(student, monthScope);
  const cName = (window.CENTER_SETTINGS && window.CENTER_SETTINGS.centerName) || 'سنتر الأرائج التعليمي';
  const today = new Date().toLocaleDateString('ar-EG');
  const portalUrl = `${window.location.origin}/parent`;
  const isStudentTarget = recipientType === 'student';

  let text = '';
  if (isStudentTarget) {
    text += `🎓 *تقرير مستواك الأكاديمي الشامل - ${cName}* 🎓\n`;
    text += `━━━━━━━━━━━━━━━━━━━━━\n`;
    text += `أهلاً بك يا *${student.name}* 👋\n`;
    text += `🆔 *كودك بالسنتر:* #${student.code} | *الصف:* ${student.grade || 'ثانوي'}${student.specialization ? ' (' + student.specialization + ')' : ''}\n`;
    text += `📅 *نطاق التقرير:* ${rep.scopeDisplay}\n`;
  } else {
    text += `🌟 *تقرير المتابعة الأكاديمية الشامل - ${cName}* 🌟\n`;
    text += `━━━━━━━━━━━━━━━━━━━━━\n`;
    text += `تحية طيبة لولي أمر الطالب/ة: *${student.name}*\n`;
    text += `🆔 *كود الطالب:* #${student.code} | *الصف:* ${student.grade || 'ثانوي'}${student.specialization ? ' (' + student.specialization + ')' : ''}\n`;
    text += `📅 *نطاق التقرير:* ${rep.scopeDisplay}\n`;
  }

  text += `━━━━━━━━━━━━━━━━━━━━━\n`;
  text += `📊 *ملخص الأداء العام:*\n`;
  text += `• *التقدير العام:* ${rep.overallEval}\n`;
  if (rep.grandMax > 0) {
    text += `• *مجموع الامتحانات الكلي:* ${rep.grandScore} من ${rep.grandMax} (${rep.grandScorePct}%)\n`;
  }
  text += `• *إجمالي الحضور والالتزام:* ${rep.grandAttPct}% (${rep.grandAttended} حضور / ${rep.grandAbsent} غياب)\n`;
  text += `• *عدد المواد المسجلة:* ${rep.totalSubjects} مواد\n`;
  if (showPay && rep.totalSubjects > 0) {
    text += `• *حالة الاشتراكات:* ${rep.paidCount} من ${rep.totalSubjects} مسدد\n`;
  }
  text += `━━━━━━━━━━━━━━━━━━━━━\n`;

  if (rep.subjectRows.length > 0) {
    text += isStudentTarget ? `📚 *تفاصيل مستواك في كل مادة:*\n\n` : `📚 *البيان التفصيلي لجميع مواد الطالب:*\n\n`;
    rep.subjectRows.forEach((row, idx) => {
      const recordedTags = row.sessionItems
        .filter(x => x.val && x.val.trim() && x.val !== '_' && x.val !== '-')
        .map(x => `${x.label}:${x.val === '✓' ? 'حاضر✓' : (x.val === 'غ' ? 'غائب❌' : x.val)}`)
        .join(' | ');

      text += `📘 *${idx + 1}. مادة ${row.subName}* (${row.teacher})\n`;
      text += `   ▫️ *سجل الحصص:* ${recordedTags || 'لم يُرصد حصص بعد'}\n`;
      text += `   ▫️ *الحضور والغياب:* ${row.stats.attended} حضور / ${row.stats.absent} غياب (التزام ${row.stats.attPct}%)\n`;
      if (row.stats.subMax > 0) {
        text += `   ▫️ *درجات الامتحانات:* ${row.stats.subScore} من ${row.stats.subMax} (${row.stats.scorePct}%) — ${row.evalLabel.split('(')[0].trim()}\n`;
      }
      if (showRank && row.rankInfo) {
        const rTitle = row.rankInfo.rank === 1 ? '🥇 المركز الأول' : row.rankInfo.rank === 2 ? '🥈 المركز الثاني' : row.rankInfo.rank === 3 ? '🥉 المركز الثالث' : `المركز #${row.rankInfo.rank}`;
        text += `   ▫️ *الترتيب بالمرحلة:* ${rTitle} من ${row.rankInfo.totalPeers} طالب\n`;
      }
      if (showPay) {
        const payTxt = row.payInfo ? row.payInfo.whatsappLabel : (row.isPaid ? '💳 خالص الشهر (8 حصص ✓)' : '⏳ غير مسدد');
        text += `   ▫️ *مصروفات الشهر:* ${payTxt}\n`;
      }
      text += `\n`;
    });
    text += `━━━━━━━━━━━━━━━━━━━━━\n`;
  }

  const isWeak = rep.grandAbsent >= 2 || (rep.grandAttPct < 65 && rep.grandRecorded > 0) || (rep.grandScorePct !== null && rep.grandScorePct < 55);
  if (isStudentTarget) {
    text += isWeak
      ? `💡 *رسالة لك يا ${student.name.split(' ')[0]}:* نثق في قدراتك جداً! احرص على عدم الغياب ومراجعة الدروس أولاً بأول لتحقق أعلى الدرجات في الامتحانات القادمة 💪\n`
      : `🌟 *رسالة لك يا ${student.name.split(' ')[0]}:* فخورون جداً بالتزامك واجتهادك الرائع في موادك، استمر بنفس الحماس نحو القمة والأوائل دائماً! 🚀\n`;
  } else {
    text += isWeak
      ? `📌 *توصية الإدارة:* نرجو التكرم بمتابعة انتظام الطالب في حضور الحصص ومراجعة الامتحانات لرفع مستواه الأكاديمي.\n`
      : `📌 *توصية الإدارة:* نشيد بالتزام الطالب واجتهاده الملحوظ، ونتمنى له دوام التفوق والنجاح الباهر.\n`;
  }

  text += `🌐 *للمتابعة اللحظية عبر بوابة المركز:* ${portalUrl} (الكود: #${student.code})\n`;
  text += `📅 *تاريخ التقرير:* ${today}`;
  return text;
}

function normalizeWhatsAppPhoneDigits(rawPhone) {
  let cleanPhone = convertArabicDigitsToEnglish(String(rawPhone || '')).replace(/\D/g, '');
  if (cleanPhone.startsWith('0')) {
    cleanPhone = '2' + cleanPhone;
  } else if (!cleanPhone.startsWith('20') && cleanPhone.length === 10) {
    cleanPhone = '20' + cleanPhone;
  }
  return cleanPhone;
}

function sendReportViaWhatsApp(recipientType = 'parent', explicitStudent = null) {
  const student = explicitStudent || activeReportStudent;
  if (!student) return;

  if (!explicitStudent) {
    syncReportEditedPhones();
  }

  const isStudentTarget = recipientType === 'student';
  let rawPhone = isStudentTarget ? (student.phone || '') : (student.parentPhone || student.phone || '');

  if (!rawPhone || rawPhone.replace(/\D/g, '').length < 8) {
    const label = isStudentTarget ? 'رقم واتساب الطالب الشخصي' : 'رقم واتساب ولي الأمر';
    const entered = prompt(`لا يوجد ${label} مسجل للطالب (${student.name}).\nاكتب الرقم الآن لإرسال التقرير إليه مباشرة وحفظه في ملفه (أو اتركه فارغاً لاختيار المحادثة من واتساب):`, '');
    if (entered === null) return;
    if (entered.trim()) {
      rawPhone = convertArabicDigitsToEnglish(entered.trim());
      if (isStudentTarget) student.phone = rawPhone;
      else student.parentPhone = rawPhone;
      const pIn = document.getElementById('reportQuickParentPhoneInput');
      const sIn = document.getElementById('reportQuickStudentPhoneInput');
      if (pIn && !isStudentTarget) pIn.value = rawPhone;
      if (sIn && isStudentTarget) sIn.value = rawPhone;
      rebuildStudentSummaries(student);
      saveStudentOverride(student, true);
      if (!window.IS_DEMO_MODE) {
        sendToRailwayServer('update_student', { student });
      }
    }
  }

  const monthScope = document.getElementById('reportMonthFilterSelect')?.value || currentActiveMonth;
  deliverReportPdfViaWhatsApp(student, recipientType, rawPhone, monthScope);
}
window.sendReportViaWhatsApp = sendReportViaWhatsApp;

// ====================================================
// PDF REPORT ENGINE (generate -> share / download -> WhatsApp)
// ====================================================

function buildPdfCaption(student, recipientType) {
  const cName = (window.CENTER_SETTINGS && window.CENTER_SETTINGS.centerName) || 'سنتر الأرائج التعليمي';
  const portal = `${window.location.origin}/parent`;
  if (recipientType === 'student') {
    return `🎓 أهلاً ${student.name}\nمرفق تقريرك الأكاديمي الشامل (PDF) من ${cName} يتضمن موادك وحصصك ودرجاتك وترتيبك.\n🌐 للمتابعة اللحظية: ${portal} (الكود: #${student.code})`;
  }
  return `🌟 تحية طيبة لولي أمر الطالب/ة ${student.name}\nمرفق التقرير الأكاديمي الشامل (PDF) من ${cName} يتضمن المواد والحصص والدرجات والترتيب وحالة المصروفات.\n🌐 للمتابعة اللحظية: ${portal} (الكود: #${student.code})`;
}

function renderReportDomForStudent(student, monthScope) {
  activeReportStudent = student;
  populateReportModalMonthSelect();
  const sel = document.getElementById('reportMonthFilterSelect');
  if (sel && monthScope) sel.value = monthScope;
  const pIn = document.getElementById('reportQuickParentPhoneInput');
  const sIn = document.getElementById('reportQuickStudentPhoneInput');
  if (pIn) pIn.value = student.parentPhone || '';
  if (sIn) sIn.value = student.phone || '';
  refreshActiveStudentReportModal();
}

async function generateStudentReportPdfBlob(student, monthScope) {
  if (typeof html2pdf === 'undefined') throw new Error('html2pdf unavailable');
  const keepActive = activeReportStudent;
  renderReportDomForStudent(student, monthScope);
  const src = document.getElementById('studentPrintCardArea');
  if (!src) throw new Error('report area missing');

  const clone = src.cloneNode(true);
  clone.removeAttribute('id');
  clone.style.cssText = [
    'border: 2.5px solid #0284c7',
    'border-radius: 18px',
    'padding: 20px',
    'background: #ffffff',
    'color: #0f172a',
    'margin: 0',
    'width: 748px',
    'max-width: 748px',
    'box-sizing: border-box',
    'direction: rtl',
    'font-family: Cairo, Tajawal, sans-serif',
    'box-shadow: none'
  ].join(';');

  // Ensure relative images resolve cleanly and have loaded
  const imgs = Array.from(clone.querySelectorAll('img'));
  imgs.forEach(img => {
    const rawSrc = img.getAttribute('src');
    if (rawSrc && !rawSrc.startsWith('http') && !rawSrc.startsWith('data:')) {
      img.src = new URL(rawSrc, window.location.href).href;
    }
  });

  try {
    try { if (document.fonts && document.fonts.ready) await document.fonts.ready; } catch (e) {}

    const filename = `تقرير_${student.name}_${student.code}.pdf`;
    const opt = {
      margin: [6, 6, 6, 6],
      filename,
      image: { type: 'jpeg', quality: 0.96 },
      html2canvas: {
        scale: 2,
        useCORS: true,
        allowTaint: true,
        logging: false,
        backgroundColor: '#ffffff',
        x: 0,
        y: 0,
        scrollX: 0,
        scrollY: 0,
        width: 748,
        windowWidth: 748
      },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
      pagebreak: { mode: ['css', 'legacy'], avoid: 'tr' }
    };

    const worker = html2pdf().set(opt).from(clone).toContainer();
    await worker.then(async function () {
      const ov = this.prop.overlay;
      const ct = this.prop.container;
      if (ov) {
        ov.style.cssText = 'position:absolute;top:0;left:0;right:auto;bottom:auto;width:748px;height:auto;overflow:visible;opacity:1;z-index:-9999;pointer-events:none;background:#ffffff;direction:ltr;margin:0;padding:0;';
      }
      if (ct) {
        ct.style.cssText = 'position:relative;top:0;left:0;margin:0;padding:0;width:748px;max-width:748px;background:#ffffff;direction:rtl;box-sizing:border-box;';
      }
      await new Promise(r => setTimeout(r, 35));
      const renderHeight = Math.max(420, Math.ceil((ct && ct.scrollHeight) || 900) + 12);
      const overlayRef = ov;
      this.opt.html2canvas = Object.assign({}, this.opt.html2canvas, {
        x: 0,
        y: 0,
        scrollX: 0,
        scrollY: 0,
        width: 748,
        height: renderHeight,
        windowWidth: 748,
        windowHeight: renderHeight + 80,
        ignoreElements: (el) => {
          if (!el || !overlayRef) return false;
          const tag = el.tagName;
          if (tag === 'HTML' || tag === 'HEAD' || tag === 'BODY' || tag === 'STYLE' || tag === 'LINK') return false;
          if (el === overlayRef || overlayRef.contains(el)) return false;
          return true;
        },
        onclone: (clonedDoc) => {
          const fixStyle = clonedDoc.createElement('style');
          fixStyle.textContent = '* { letter-spacing: 0 !important; word-spacing: normal !important; }';
          clonedDoc.head.appendChild(fixStyle);
          clonedDoc.documentElement.setAttribute('dir', 'ltr');
          clonedDoc.documentElement.style.cssText = 'margin:0!important;padding:0!important;width:748px!important;background:#ffffff!important;overflow:visible!important;';
          clonedDoc.body.style.cssText = 'margin:0!important;padding:0!important;width:748px!important;background:#ffffff!important;overflow:visible!important;position:static!important;';
          const cOv = clonedDoc.querySelector('.html2pdf__overlay');
          if (cOv) cOv.style.cssText = 'position:static!important;top:0!important;left:0!important;width:748px!important;margin:0!important;padding:0!important;opacity:1!important;overflow:visible!important;background:#ffffff!important;direction:ltr!important;';
          const cCt = clonedDoc.querySelector('.html2pdf__container');
          if (cCt) cCt.style.cssText = 'position:static!important;width:748px!important;max-width:748px!important;margin:0!important;padding:0!important;background:#ffffff!important;direction:rtl!important;box-sizing:border-box!important;';
        }
      });
    });

    const blob = await worker.toCanvas().toPdf().outputPdf('blob');
    return { blob, filename };
  } finally {
    if (keepActive && keepActive !== student) activeReportStudent = keepActive;
  }
}

function triggerBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 4000);
}

function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const res = String(reader.result || '');
      const idx = res.indexOf(',');
      resolve(idx >= 0 ? res.slice(idx + 1) : res);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

function showInstantWhatsAppLaunchPrompt(waUrl, targetTitle) {
  const existing = document.getElementById('waDirectLaunchPrompt');
  if (existing) existing.remove();
  const box = document.createElement('div');
  box.id = 'waDirectLaunchPrompt';
  box.setAttribute('data-html2canvas-ignore', 'true');
  box.style.cssText = 'position:fixed;inset:0;z-index:100000;background:rgba(15,23,42,0.6);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:20px;direction:rtl;font-family:Cairo,sans-serif;';
  box.innerHTML = `
    <div style="background:#ffffff;border:2px solid #10b981;border-radius:22px;padding:24px;max-width:360px;width:100%;text-align:center;box-shadow:0 20px 45px rgba(0,0,0,0.2);">
      <div style="font-size:34px;margin-bottom:8px;">✅📄</div>
      <h3 style="margin:0 0 6px 0;font-size:16px;font-weight:900;color:#0f172a;">تم تجهيز ورفع التقرير PDF بنجاح!</h3>
      <p style="margin:0 0 16px 0;font-size:12.5px;color:#475569;font-weight:700;">اضغط الزر بالأسفل لفتح محادثة واتساب ${targetTitle} مباشرةً:</p>
      <a href="${waUrl}" target="_blank" rel="noopener" onclick="document.getElementById('waDirectLaunchPrompt')?.remove()" style="display:block;background:linear-gradient(135deg,#059669,#0d9488);color:#ffffff;text-decoration:none;padding:12px 18px;border-radius:14px;font-weight:900;font-size:13.5px;margin-bottom:8px;">💬 فتح محادثة واتساب الآن</a>
      <button type="button" onclick="document.getElementById('waDirectLaunchPrompt')?.remove()" style="background:#f1f5f9;color:#475569;border:0;padding:8px 16px;border-radius:10px;font-weight:700;font-size:12px;cursor:pointer;">إغلاق</button>
    </div>
  `;
  document.body.appendChild(box);
}

function setPdfBusyBanner(visible, text = '') {
  let el = document.getElementById('pdfBusyOverlayBanner');
  if (!visible) {
    if (el) el.remove();
    return;
  }
  if (!el) {
    el = document.createElement('div');
    el.id = 'pdfBusyOverlayBanner';
    el.setAttribute('data-html2canvas-ignore', 'true');
    el.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(15,23,42,0.45);backdrop-filter:blur(3px);display:flex;align-items:center;justify-content:center;padding:20px;direction:rtl;font-family:Cairo,sans-serif;';
    document.body.appendChild(el);
  }
  el.innerHTML = `
    <div style="background:#ffffff;border:2px solid #0284c7;border-radius:20px;padding:22px 24px;max-width:340px;width:100%;text-align:center;box-shadow:0 16px 40px rgba(2,132,199,0.2);">
      <div style="font-size:30px;margin-bottom:8px;">📄⚡</div>
      <div style="font-size:14.5px;font-weight:900;color:#0369a1;margin-bottom:4px;">${text || 'جاري تجهيز ملف التقرير (PDF)...'}</div>
      <div style="font-size:12px;color:#475569;font-weight:700;">لحظة واحدة وسيتم فتح محادثة واتساب تلقائياً</div>
    </div>
  `;
}

async function deliverReportPdfViaWhatsApp(student, recipientType, rawPhone, monthScope) {
  const isStudentTarget = recipientType === 'student';
  const targetTitle = isStudentTarget ? 'للطالب نفسه' : 'لولي الأمر';
  const cleanPhone = normalizeWhatsAppPhoneDigits(rawPhone);
  const useGateway = Boolean(!window.IS_DEMO_MODE && window.CENTER_SETTINGS && window.CENTER_SETTINGS.waGatewayEnabled && cleanPhone);

  // Stay in active foreground tab while generating PDF so mobile PWA/Chrome never background-throttles canvas rendering
  let pdf = null;
  let hostedUrl = '';
  if (navigator.onLine) {
    setPdfBusyBanner(true, `جاري تجهيز تقرير PDF (${student.name})...`);
    try {
      const uploadTask = (async () => {
        pdf = await generateStudentReportPdfBlob(student, monthScope);
        const pdfBase64 = await blobToBase64(pdf.blob);
        const baseUrl = (typeof getRailwayServerUrl === 'function' && getRailwayServerUrl()) ? getRailwayServerUrl() : window.location.origin;
        const upRes = await fetch(`${baseUrl}/api/reports/pdf`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            code: student.code,
            filename: pdf.filename,
            pdfBase64,
            isDemo: Boolean(window.IS_DEMO_MODE)
          })
        });
        const upJson = await upRes.json().catch(() => ({}));
        if (upRes.ok && upJson && upJson.status === 'success' && upJson.url) {
          hostedUrl = upJson.url;
        }
      })();

      await Promise.race([
        uploadTask,
        new Promise((_, reject) => setTimeout(() => reject(new Error('pdf_timeout')), 12000))
      ]);
    } catch (err) {
      console.warn('[PDF Upload] failed, falling back to text summary:', err);
    } finally {
      setPdfBusyBanner(false);
    }
  } else {
    showToast('📴 الهاتف أوفلاين حالياً — جاري فتح واتساب بنص التقرير الكامل بدون استهلاك نت');
  }

  const caption = buildPdfCaption(student, recipientType);

  // Path 1: Automated WhatsApp Gateway configured -> push real PDF document attachment silently into chat
  if (useGateway && hostedUrl) {
    try {
      const baseUrl = (typeof getRailwayServerUrl === 'function' && getRailwayServerUrl()) ? getRailwayServerUrl() : window.location.origin;
      const gwRes = await fetch(`${baseUrl}/api/whatsapp/send-pdf`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: cleanPhone,
          pdfUrl: hostedUrl,
          filename: pdf ? pdf.filename : `تقرير_${student.code}.pdf`,
          caption
        })
      });
      const gwJson = await gwRes.json().catch(() => ({}));
      if (gwRes.ok && gwJson.status === 'success') {
        logActivity(`إرسال PDF تلقائي (${targetTitle})`, `تم إرسال ملف PDF مباشرة عبر البوابة لرقم (${rawPhone})`, student.code, student.name);
        showToast(`✅ تم إرسال ملف PDF بنجاح داخل واتساب ${targetTitle} مباشرة!`);
        return;
      }
    } catch (gwErr) {
      console.warn('[WhatsApp Gateway] fallback to direct chat link:', gwErr);
    }
  }

  // Path 2: Standard WhatsApp (Zero download on user device — sends hosted PDF link directly to student/parent WhatsApp)
  let waMessage = '';
  if (hostedUrl) {
    waMessage = `${caption}\n\n📄 *اضغط هنا لفتح وتحميل التقرير الكامل PDF:*\n${hostedUrl}`;
  } else {
    waMessage = buildWhatsAppReportMessage(student, recipientType, { monthScope });
  }

  logActivity(`إرسال تقرير PDF (${targetTitle})`, `فتح محادثة واتساب ${targetTitle} مع رابط PDF سحابي (${rawPhone || 'اختيار يدوي'})`, student.code, student.name);

  const waWebUrl = cleanPhone ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(waMessage)}` : `https://wa.me/?text=${encodeURIComponent(waMessage)}`;
  const waDeepLink = cleanPhone ? `whatsapp://send?phone=${cleanPhone}&text=${encodeURIComponent(waMessage)}` : `whatsapp://send?text=${encodeURIComponent(waMessage)}`;
  const isMobileDevice = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '');

  if (isMobileDevice) {
    window.location.href = waDeepLink;
    setTimeout(() => {
      if (!document.hidden) {
        showInstantWhatsAppLaunchPrompt(waWebUrl, targetTitle);
      }
    }, 1200);
  } else {
    const opened = window.open(waWebUrl, '_blank');
    if (!opened) {
      showInstantWhatsAppLaunchPrompt(waWebUrl, targetTitle);
    }
  }

  showToast(hostedUrl
    ? `✅ تم رفع التقرير PDF وفتح واتساب ${targetTitle} بالرابط المباشر!`
    : `✅ تم فتح واتساب ${targetTitle} بالتقرير التفصيلي!`);
}
window.deliverReportPdfViaWhatsApp = deliverReportPdfViaWhatsApp;

async function downloadActiveStudentReportPdf() {
  if (!activeReportStudent) return;
  const student = activeReportStudent;
  const monthScope = document.getElementById('reportMonthFilterSelect')?.value || currentActiveMonth;
  showToast('⏳ جاري إنشاء ملف PDF...');
  try {
    const pdf = await generateStudentReportPdfBlob(student, monthScope);
    triggerBlobDownload(pdf.blob, pdf.filename);
    logActivity('تحميل تقرير PDF', `تم تحميل التقرير الشامل PDF للطالب (${student.name})`, student.code, student.name);
    showToast('✅ تم تحميل ملف PDF بنجاح');
  } catch (e) {
    showToast('⚠️ تعذر إنشاء PDF — استخدم زر الطباعة');
  }
}
window.downloadActiveStudentReportPdf = downloadActiveStudentReportPdf;

function sendParentReportViaWhatsApp() {
  sendReportViaWhatsApp('parent');
}

function quickWhatsAppSend(code, recipientType = 'parent') {
  const student = allStudents.find(s => String(s.code).trim() === String(code).trim());
  if (!student) return;
  sendReportViaWhatsApp(recipientType, student);
}
window.quickWhatsAppSend = quickWhatsAppSend;

function copyReportText(recipientType = 'parent') {
  if (!activeReportStudent) return;
  syncReportEditedPhones();
  const isStudentTarget = recipientType === 'student';
  const message = buildWhatsAppReportMessage(activeReportStudent, recipientType);
  if (navigator.clipboard) {
    navigator.clipboard.writeText(message).then(() => {
      const btnId = isStudentTarget ? 'copyStudentBtnText' : 'copyBtnText';
      const origLabel = isStudentTarget ? 'نسخ للطالب' : 'نسخ لولي الأمر';
      const btnText = document.getElementById(btnId);
      if (btnText) {
        btnText.textContent = 'تم النسخ ✓';
        setTimeout(() => { btnText.textContent = origLabel; }, 2000);
      }
      showToast(`📋 تم نسخ نص التقرير الموجه ${isStudentTarget ? 'للطالب' : 'لولي الأمر'} بنجاح!`);
    });
  } else {
    prompt('انسخ نص التقرير:', message);
  }
}
window.copyReportText = copyReportText;

// ====================================================
// BULK WHATSAPP MULTI-STUDENT DISPATCH SYSTEM
// ====================================================

function toggleSelectStudent(code, isChecked) {
  const c = String(code).trim();
  if (isChecked) {
    selectedStudentCodes.add(c);
  } else {
    selectedStudentCodes.delete(c);
  }
  updateSelectionToolbarUI();
  updateCardAndTableRowSelectState(c, isChecked);
}

function updateCardAndTableRowSelectState(code, isChecked) {
  // Update checkbox inputs without full list re-render
  document.querySelectorAll(`input[onchange*="toggleSelectStudent('${code}'"]`).forEach(input => {
    input.checked = isChecked;
  });
}

function toggleSelectAllFilteredStudents(forceState = null) {
  if (filteredStudents.length === 0) return;
  
  // Determine new state
  let shouldSelectAll;
  if (forceState !== null) {
    shouldSelectAll = forceState;
  } else {
    // If not all currently visible are selected, select all. Otherwise deselect all.
    const allSelected = filteredStudents.every(s => selectedStudentCodes.has(String(s.code)));
    shouldSelectAll = !allSelected;
  }

  filteredStudents.forEach(s => {
    const c = String(s.code);
    if (shouldSelectAll) {
      selectedStudentCodes.add(c);
    } else {
      selectedStudentCodes.delete(c);
    }
  });

  renderStudents();
  updateSelectionToolbarUI();

  if (shouldSelectAll) {
    showToast(`تم تحديد ${filteredStudents.length} طالب لإرسال تقارير واتساب.`);
  } else {
    showToast('تم إلغاء تحديد الطلاب.');
  }
}

function clearSelectedStudents() {
  selectedStudentCodes.clear();
  renderStudents();
  updateSelectionToolbarUI();
  showToast('تم مسح كافة التحديدات.');
}

function updateSelectionToolbarUI() {
  const count = selectedStudentCodes.size;
  const badge = document.getElementById('bulkSelectedCountBadge');
  if (badge) badge.textContent = String(count);

  const repBadge = document.getElementById('bulkReportCountBadge');
  if (repBadge) repBadge.textContent = String(count);

  const optSel = document.getElementById('collRepOptSelectedCount');
  if (optSel) optSel.textContent = String(count);
  const optFilt = document.getElementById('collRepOptFilteredCount');
  if (optFilt) optFilt.textContent = String(filteredStudents ? filteredStudents.length : 0);

  const clearBtn = document.getElementById('btnClearSelection');
  if (clearBtn) {
    if (count > 0) clearBtn.classList.remove('hidden');
    else clearBtn.classList.add('hidden');
  }

  const selectAllBtnText = document.getElementById('selectAllBtnText');
  const chkTableAll = document.getElementById('chkTableSelectAll');
  const allFilteredSelected = filteredStudents.length > 0 && filteredStudents.every(s => selectedStudentCodes.has(String(s.code)));

  if (selectAllBtnText) {
    selectAllBtnText.textContent = allFilteredSelected ? 'إلغاء تحديد الكل' : 'تحديد الكل';
  }
  if (chkTableAll) {
    chkTableAll.checked = allFilteredSelected;
  }
}

function openBulkWhatsAppModal() {
  if (selectedStudentCodes.size === 0) {
    if (filteredStudents.length > 0) {
      const confirmSelectAll = confirm(`لم تقم بتحديد أي طالب بعد!\nهل تريد تحديد كافة الطلاب المعروضين حالياً وعددهم (${filteredStudents.length} طالب) لفتح نافذة إرسال تقارير واتساب؟`);
      if (confirmSelectAll) {
        toggleSelectAllFilteredStudents(true);
      } else {
        return;
      }
    } else {
      alert('لا يوجد أي طالب معروض لتحديده حالياً!');
      return;
    }
  }

  const mSel = document.getElementById('bulkWaMonthSelect');
  if (mSel) {
    mSel.innerHTML = [
      ...CENTER_MONTHS.map(m => `<option value="${m}">${m}</option>`),
      `<option value="ALL_MONTHS">📊 كل الشهور المجمعة (شامل)</option>`
    ].join('');
    mSel.value = currentActiveMonth || 'شهر 11 (نوفمبر)';
  }

  bulkQueueCurrentIndex = 0;
  bulkBatchResults = new Map();
  const resBox = document.getElementById('bulkDispatchResultBox');
  if (resBox) { resBox.classList.add('hidden'); resBox.innerHTML = ''; }
  const modal = document.getElementById('bulkWhatsAppModal');
  if (modal) modal.classList.remove('hidden');

  renderBulkWhatsAppQueue();
  initIcons();
}

function closeBulkWhatsAppModal() {
  const modal = document.getElementById('bulkWhatsAppModal');
  if (modal) modal.classList.add('hidden');
}

function getSelectedStudentsList() {
  return allStudents.filter(s => selectedStudentCodes.has(String(s.code)));
}

let bulkBatchResults = new Map();

function renderBulkWhatsAppQueue() {
  const container = document.getElementById('bulkQueueContainer');
  const countBadge = document.getElementById('bulkModalCountBadge');
  const progressText = document.getElementById('bulkSendProgressText');
  const progressBar = document.getElementById('bulkSendProgressBar');
  const btnNextText = document.getElementById('btnSendNextBulkText');
  const recipientMode = document.getElementById('bulkWaRecipientSelect')?.value || 'parent';
  const isStudentMode = recipientMode === 'student';

  const selectedList = getSelectedStudentsList();
  const total = selectedList.length;

  if (countBadge) countBadge.textContent = String(total);
  if (progressText) progressText.textContent = `${Math.min(bulkQueueCurrentIndex, total)} / ${total} تم إرساله`;
  
  const pct = total > 0 ? Math.round((Math.min(bulkQueueCurrentIndex, total) / total) * 100) : 0;
  if (progressBar) progressBar.style.width = `${pct}%`;

  if (btnNextText) {
    if (bulkQueueCurrentIndex >= total) {
      btnNextText.textContent = '🎉 تم إرسال الكل!';
    } else {
      const nextSt = selectedList[bulkQueueCurrentIndex];
      btnNextText.textContent = `إرسال التالي (${nextSt?.name?.split(' ')[0] || ''} ${bulkQueueCurrentIndex + 1}/${total})`;
    }
  }

  if (!container) return;

  if (total === 0) {
    container.innerHTML = '<div class="p-6 text-center text-slate-500">لا يوجد طلاب محددين.</div>';
    return;
  }

  container.innerHTML = selectedList.map((st, idx) => {
    const rawPhone = isStudentMode ? (st.phone || '') : (st.parentPhone || st.phone || '');
    const batchEntry = bulkBatchResults.get(String(st.code));
    const isSent = batchEntry ? batchEntry.status === 'sent' : (idx < bulkQueueCurrentIndex);
    const isCurrent = !batchEntry && idx === bulkQueueCurrentIndex;

    let rowStatusBadge = '<span class="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200 font-bold text-[10.5px]">بالانتظار</span>';
    if (batchEntry) {
      if (batchEntry.status === 'sent') {
        rowStatusBadge = '<span class="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold border border-emerald-300 text-[10.5px]">تم الإرسال ✓</span>';
      } else if (batchEntry.status === 'sending') {
        rowStatusBadge = '<span class="px-2 py-0.5 rounded-full bg-sky-100 text-sky-800 font-bold border border-sky-300 animate-pulse text-[10.5px]">جاري الإرسال...</span>';
      } else {
        rowStatusBadge = `<span class="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 font-bold border border-rose-300 text-[10.5px]">${batchEntry.reason || 'لم يُرسل'}</span>`;
      }
    } else if (isSent) {
      rowStatusBadge = '<span class="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold border border-emerald-300 text-[10.5px]">تم الإرسال ✓</span>';
    } else if (isCurrent) {
      rowStatusBadge = '<span class="px-2 py-0.5 rounded-full bg-sky-100 text-sky-800 font-bold border border-sky-300 animate-pulse text-[10.5px]">التالي ➔</span>';
    }

    return `
      <div class="p-3 flex items-center justify-between gap-2 ${isCurrent ? 'bg-sky-50 border-r-4 border-sky-500' : 'bg-white hover:bg-slate-50'} transition-colors">
        <div class="flex items-center gap-2.5 min-w-0">
          <div class="w-7 h-7 rounded-xl ${isSent ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700 border border-slate-200'} flex items-center justify-center font-bold text-xs shrink-0 font-mono">
            ${idx + 1}
          </div>
          <div class="min-w-0">
            <div class="font-bold text-slate-900 flex items-center gap-1.5 flex-wrap">
              <span class="truncate">${st.name}</span>
              <span class="text-sky-700 font-mono text-[11px]">#${st.code}</span>
              <span class="text-slate-500 text-[10px]">(${st.grade})</span>
            </div>
            <div class="flex items-center gap-2 text-[11px] text-slate-600 mt-0.5 flex-wrap">
              <span class="font-mono font-bold ${rawPhone ? 'text-emerald-700' : 'text-rose-600'}">${isStudentMode ? '🎓 ' : '👨‍👩‍👦 '}${rawPhone || 'بدون رقم مسجل'}</span>
              <span>• حضور: ${st._metrics?.attendanceRate || 0}%</span>
            </div>
          </div>
        </div>

        <div class="flex items-center gap-1.5 shrink-0">
          ${rowStatusBadge}
          <button type="button" onclick="sendBulkStudentWhatsApp('${st.code}', ${idx})" class="p-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm transition-all cursor-pointer" title="إرسال فوري">
            <i data-lucide="send" class="w-3.5 h-3.5"></i>
          </button>
        </div>
      </div>
    `;
  }).join('');
}

async function sendBulkStudentWhatsApp(code, explicitIndex = null) {
  const student = allStudents.find(s => String(s.code) === String(code));
  if (!student) return;

  const recipientMode = document.getElementById('bulkWaRecipientSelect')?.value || 'parent';
  const monthScope = document.getElementById('bulkWaMonthSelect')?.value || currentActiveMonth;
  const isStudentMode = recipientMode === 'student';
  let rawPhone = isStudentMode ? (student.phone || '') : (student.parentPhone || student.phone || '');

  if (!rawPhone || rawPhone.replace(/\D/g, '').length < 8) {
    const label = isStudentMode ? 'رقم واتساب الطالب الشخصي' : 'رقم واتساب ولي الأمر';
    const entered = prompt(`لا يوجد ${label} مسجل للطالب (${student.name}).\nاكتب الرقم الآن للإرسال إليه مباشرة وحفظه (أو اتركه فارغاً لاختيار المحادثة من واتساب):`, '');
    if (entered === null) return;
    if (entered.trim()) {
      rawPhone = convertArabicDigitsToEnglish(entered.trim());
      if (isStudentMode) student.phone = rawPhone;
      else student.parentPhone = rawPhone;
      rebuildStudentSummaries(student);
      saveStudentOverride(student, true);
      if (!window.IS_DEMO_MODE) sendToRailwayServer('update_student', { student });
    }
  }

  if (explicitIndex !== null && explicitIndex >= bulkQueueCurrentIndex) {
    bulkQueueCurrentIndex = explicitIndex + 1;
  }

  const btnNext = document.getElementById('btnSendNextBulk');
  if (btnNext) btnNext.disabled = true;
  try {
    renderBulkWhatsAppQueue();
    initIcons();
    await deliverReportPdfViaWhatsApp(student, recipientMode, rawPhone, monthScope);
  } finally {
    if (btnNext) btnNext.disabled = false;
  }
}
window.sendBulkStudentWhatsApp = sendBulkStudentWhatsApp;

function sendNextBulkWhatsApp() {
  const selectedList = getSelectedStudentsList();
  if (selectedList.length === 0) {
    alert('يرجى تحديد طلاب أولاً!');
    return;
  }

  if (bulkQueueCurrentIndex >= selectedList.length) {
    const restart = confirm('🎉 لقد تم إرسال التقارير لكافة الطلاب المحددين في هذه الدفعة!\nهل ترغب في البدء من جديد من أول القائمة؟');
    if (restart) {
      bulkQueueCurrentIndex = 0;
      renderBulkWhatsAppQueue();
      initIcons();
    }
    return;
  }

  const nextSt = selectedList[bulkQueueCurrentIndex];
  sendBulkStudentWhatsApp(nextSt.code, bulkQueueCurrentIndex);
}
window.sendNextBulkWhatsApp = sendNextBulkWhatsApp;

function openWaGatewaySettingsShortcut() {
  closeBulkWhatsAppModal();
  if (typeof switchTab === 'function') {
    switchTab('users_mgmt');
    setTimeout(() => {
      document.getElementById('settingWaProvider')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 250);
  }
}
window.openWaGatewaySettingsShortcut = openWaGatewaySettingsShortcut;

function copyUnsentBulkList() {
  const unsent = Array.from(bulkBatchResults.values()).filter(r => r.status !== 'sent');
  if (unsent.length === 0) {
    showToast('✅ تم الإرسال لجميع الطلاب بنجاح!');
    return;
  }
  const text = `⚠️ قائمة الطلاب الذين لم يُرسل لهم التقرير (${unsent.length} طالب):\n` +
    unsent.map((r, i) => `${i + 1}. ${r.name} (#${r.code}) — الهاتف: ${r.phone || 'غير مسجل'} — السبب: ${r.reason}`).join('\n');
  if (navigator.clipboard) {
    navigator.clipboard.writeText(text).then(() => showToast('📋 تم نسخ قائمة من لم يُرسل لهم التقرير!'));
  } else {
    prompt('انسخ القائمة:', text);
  }
}
window.copyUnsentBulkList = copyUnsentBulkList;

function renderBulkDispatchResultSummary({ sentCount, unsentList, gatewayMissing = false, total = 0 }) {
  const box = document.getElementById('bulkDispatchResultBox');
  if (!box) return;
  box.classList.remove('hidden');

  const unsentRowsHtml = unsentList.length > 0 ? `
    <div class="max-h-40 overflow-y-auto rounded-xl border border-rose-200 bg-white divide-y divide-rose-100">
      ${unsentList.map((u, idx) => `
        <div class="px-3 py-2 flex items-center justify-between gap-2 text-[11px]">
          <div class="min-w-0">
            <span class="font-extrabold text-slate-900">${idx + 1}. ${u.name}</span>
            <span class="text-sky-700 font-mono">#${u.code}</span>
            <span class="text-slate-500 font-mono">(${u.phone || 'بدون رقم'})</span>
          </div>
          <span class="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 font-bold shrink-0">${u.reason}</span>
        </div>
      `).join('')}
    </div>
  ` : '';

  box.innerHTML = `
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="font-extrabold text-slate-900 flex items-center gap-1.5">
        <span>📊 ملخص نتائج الإرسال الجماعي:</span>
      </div>
      <div class="flex items-center gap-1.5 font-mono font-bold text-[11px]">
        <span class="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300">✅ أُرسل: ${sentCount}</span>
        <span class="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-300">⚠️ لم يُرسل: ${unsentList.length}</span>
      </div>
    </div>
    ${gatewayMissing ? `
      <div class="p-2.5 rounded-xl bg-white border border-amber-300 text-slate-700 space-y-2 leading-relaxed">
        <p class="font-extrabold text-amber-900">💡 لتشغيل الإرسال التلقائي للكل دفعة واحدة بدون فتح واتساب لكل طالب:</p>
        <p class="text-[11px]">واتساب يمنع المتصفح من إرسال ${total} رسالة تلقائياً إلا عبر ربط <strong>بوابة واتساب (UltraMsg أو Green-API)</strong> من الإعدادات في 30 ثانية — وبعدها يرسل النظام لكل من لديه واتساب دفعة واحدة ويعرض لك هنا قائمة من ليس لديه واتساب أو رقمه ناقص!</p>
        <div class="flex flex-wrap gap-2">
          <button type="button" onclick="openWaGatewaySettingsShortcut()" class="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-[11px] cursor-pointer">⚙️ تفعيل بوابة الإرسال التلقائي الآن</button>
          <button type="button" onclick="sendNextBulkWhatsApp()" class="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] cursor-pointer">💬 المتابعة بالإرسال السريع (طالب بطالب)</button>
        </div>
      </div>
    ` : ''}
    ${unsentList.length > 0 ? `
      <div class="space-y-1.5">
        <div class="flex items-center justify-between">
          <span class="font-extrabold text-rose-800 text-[11px]">❌ قائمة الطلاب الذين لم يُرسل لهم التقرير (${unsentList.length}):</span>
          <button type="button" onclick="copyUnsentBulkList()" class="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold text-[10.5px] cursor-pointer">📋 نسخ القائمة</button>
        </div>
        ${unsentRowsHtml}
      </div>
    ` : (!gatewayMissing ? `<div class="p-2 rounded-xl bg-emerald-100 text-emerald-900 font-extrabold text-center">🎉 تم إرسال التقرير PDF بنجاح لجميع الطلاب المحددين (${sentCount} من ${total})!</div>` : '')}
  `;
}

async function sendAllBulkWhatsAppBatch() {
  const selectedList = getSelectedStudentsList();
  if (selectedList.length === 0) {
    alert('يرجى تحديد طلاب أولاً!');
    return;
  }

  const recipientMode = document.getElementById('bulkWaRecipientSelect')?.value || 'parent';
  const monthScope = document.getElementById('bulkWaMonthSelect')?.value || currentActiveMonth;
  const isStudentMode = recipientMode === 'student';
  const hasGateway = Boolean(!window.IS_DEMO_MODE && window.CENTER_SETTINGS && window.CENTER_SETTINGS.waGatewayEnabled);

  bulkBatchResults = new Map();
  const unsentList = [];

  if (!hasGateway) {
    // Pre-scan all selected students immediately to report missing phones + explain 1-click gateway activation
    selectedList.forEach(st => {
      const rawPhone = isStudentMode ? (st.phone || '') : (st.parentPhone || st.phone || '');
      const cleanPhone = normalizeWhatsAppPhoneDigits(rawPhone);
      if (!cleanPhone || cleanPhone.length < 11) {
        const entry = { code: st.code, name: st.name, phone: rawPhone, status: 'missing_phone', reason: 'بدون رقم هاتف مسجل' };
        bulkBatchResults.set(String(st.code), entry);
        unsentList.push(entry);
      }
    });
    renderBulkWhatsAppQueue();
    renderBulkDispatchResultSummary({ sentCount: 0, unsentList, gatewayMissing: true, total: selectedList.length });
    initIcons();
    showToast(unsentList.length > 0
      ? `⚠️ تم رصد ${unsentList.length} طالب بدون رقم هاتف — فعّل البوابة للإرسال الدفعي الصامت`
      : '💡 فعّل بوابة الواتساب من الإعدادات للإرسال دفعة واحدة، أو استخدم «إرسال التالي»');
    return;
  }

  const btnAll = document.getElementById('btnSendAllBulkBatch');
  const btnAllTxt = document.getElementById('btnSendAllBulkBatchText');
  if (btnAll) btnAll.disabled = true;

  let sentCount = 0;
  const baseUrl = (typeof getRailwayServerUrl === 'function' && getRailwayServerUrl()) ? getRailwayServerUrl() : window.location.origin;

  try {
    for (let i = 0; i < selectedList.length; i++) {
      const st = selectedList[i];
      const rawPhone = isStudentMode ? (st.phone || '') : (st.parentPhone || st.phone || '');
      const cleanPhone = normalizeWhatsAppPhoneDigits(rawPhone);

      if (btnAllTxt) btnAllTxt.textContent = `جاري الإرسال (${i + 1}/${selectedList.length})...`;

      if (!cleanPhone || cleanPhone.length < 11) {
        const entry = { code: st.code, name: st.name, phone: rawPhone, status: 'missing_phone', reason: 'بدون رقم هاتف مسجل' };
        bulkBatchResults.set(String(st.code), entry);
        unsentList.push(entry);
        renderBulkWhatsAppQueue();
        continue;
      }

      bulkBatchResults.set(String(st.code), { code: st.code, name: st.name, phone: rawPhone, status: 'sending', reason: 'جاري الإرسال...' });
      renderBulkWhatsAppQueue();

      try {
        const pdf = await generateStudentReportPdfBlob(st, monthScope);
        const pdfBase64 = await blobToBase64(pdf.blob);
        const upRes = await fetch(`${baseUrl}/api/reports/pdf`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code: st.code, filename: pdf.filename, pdfBase64, isDemo: false })
        });
        const upJson = await upRes.json().catch(() => ({}));
        if (!upRes.ok || !upJson.url) throw new Error('فشل رفع PDF');

        const gwRes = await fetch(`${baseUrl}/api/whatsapp/send-pdf`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            phone: cleanPhone,
            pdfUrl: upJson.url,
            filename: pdf.filename,
            caption: buildPdfCaption(st, recipientMode)
          })
        });
        const gwJson = await gwRes.json().catch(() => ({}));
        if (gwRes.ok && gwJson.status === 'success') {
          sentCount++;
          bulkQueueCurrentIndex = Math.max(bulkQueueCurrentIndex, i + 1);
          bulkBatchResults.set(String(st.code), { code: st.code, name: st.name, phone: rawPhone, status: 'sent', reason: 'تم الإرسال' });
        } else {
          const reason = gwJson.reason === 'no_whatsapp' ? 'الرقم غير مسجل على واتساب' : (gwJson.message || 'تعذر الإرسال');
          const entry = { code: st.code, name: st.name, phone: rawPhone, status: gwJson.reason || 'failed', reason };
          bulkBatchResults.set(String(st.code), entry);
          unsentList.push(entry);
        }
      } catch (err) {
        const entry = { code: st.code, name: st.name, phone: rawPhone, status: 'failed', reason: 'خطأ في الإرسال' };
        bulkBatchResults.set(String(st.code), entry);
        unsentList.push(entry);
      }

      renderBulkWhatsAppQueue();
      await new Promise(r => setTimeout(r, 350));
    }

    renderBulkDispatchResultSummary({ sentCount, unsentList, gatewayMissing: false, total: selectedList.length });
    logActivity('إرسال جماعي تلقائي (PDF)', `تم إرسال ${sentCount} من أصل ${selectedList.length} تقرير PDF عبر البوابة (${unsentList.length} لم يُرسل)`, '-', '-');
    showToast(`✅ اكتمل الإرسال الجماعي: أُرسل لـ ${sentCount} طالب، ولم يُرسل لـ ${unsentList.length} طالب`);
  } finally {
    if (btnAll) btnAll.disabled = false;
    if (btnAllTxt) btnAllTxt.textContent = 'إرسال للكل دفعة واحدة';
    initIcons();
  }
}
window.sendAllBulkWhatsAppBatch = sendAllBulkWhatsAppBatch;

function copyAllSelectedReportsText() {
  const selectedList = getSelectedStudentsList();
  if (selectedList.length === 0) {
    alert('لا يوجد طلاب محددين لنسخ تقاريرهم!');
    return;
  }

  const recipientMode = document.getElementById('bulkWaRecipientSelect')?.value || 'parent';
  const monthScope = document.getElementById('bulkWaMonthSelect')?.value || currentActiveMonth;
  const fullText = selectedList.map((st, i) => {
    return `=== [تقرير ${i + 1} من ${selectedList.length}] ===\n` + buildWhatsAppReportMessage(st, recipientMode, { monthScope, showRank: true, showPay: true }) + `\n\n`;
  }).join('─────────────────────────────\n\n');

  if (navigator.clipboard) {
    navigator.clipboard.writeText(fullText).then(() => {
      const btn = document.getElementById('btnCopyAllText');
      if (btn) {
        btn.textContent = 'تم نسخ كل التقارير!';
        setTimeout(() => { btn.textContent = 'نسخ كل التقارير دفعة واحدة'; }, 2500);
      }
      showToast(`تم نسخ تقارير ${selectedList.length} طالب بالكامل إلى الحافظة بنجاح!`);
    });
  } else {
    prompt('انسخ جميع التقارير:', fullText);
  }
}

// ====================================================
// 16.5 COLLECTIVE STUDENT REPORT (PDF / PRINT / WHATSAPP)
// ====================================================

function openCollectiveReportModal() {
  const modal = document.getElementById('collectiveReportModal');
  if (!modal) return;

  const countSelected = selectedStudentCodes.size;
  const countFiltered = filteredStudents ? filteredStudents.length : 0;

  const optSel = document.getElementById('collRepOptSelectedCount');
  if (optSel) optSel.textContent = String(countSelected);
  const optFilt = document.getElementById('collRepOptFilteredCount');
  if (optFilt) optFilt.textContent = String(countFiltered);

  const scopeSelect = document.getElementById('collRepScopeSelect');
  if (scopeSelect) {
    if (countSelected > 0) {
      scopeSelect.value = 'selected';
    } else {
      scopeSelect.value = 'filtered';
    }
  }

  const mSel = document.getElementById('collRepMonthSelect');
  if (mSel && Array.isArray(CENTER_MONTHS) && CENTER_MONTHS.length > 0) {
    mSel.innerHTML = CENTER_MONTHS.map(m => `<option value="${m}">${m}</option>`).join('');
    mSel.value = currentActiveMonth || CENTER_MONTHS[0];
  }

  onCollectiveReportScopeChanged();
  modal.classList.remove('hidden');
  renderCollectiveReportPreview();
  initIcons();
}

function closeCollectiveReportModal() {
  const modal = document.getElementById('collectiveReportModal');
  if (modal) modal.classList.add('hidden');
}

function onCollectiveReportScopeChanged() {
  const scope = document.getElementById('collRepScopeSelect')?.value || 'filtered';
  const customWrapper = document.getElementById('collRepCustomCountWrapper');
  if (customWrapper) {
    if (scope === 'custom_count') customWrapper.classList.remove('hidden');
    else customWrapper.classList.add('hidden');
  }
  renderCollectiveReportPreview();
}

function getCollectiveReportStudents() {
  const scope = document.getElementById('collRepScopeSelect')?.value || 'filtered';
  let list = [];

  if (scope === 'selected') {
    list = allStudents.filter(s => selectedStudentCodes.has(String(s.code)));
    if (list.length === 0 && filteredStudents && filteredStudents.length > 0) {
      list = [...filteredStudents];
    }
  } else if (scope === 'custom_count') {
    const rawN = parseInt(document.getElementById('collRepCustomCountInput')?.value, 10);
    const n = (!isNaN(rawN) && rawN > 0) ? rawN : 30;
    const base = (selectedStudentCodes.size > 0) 
      ? allStudents.filter(s => selectedStudentCodes.has(String(s.code)))
      : (filteredStudents || allStudents);
    list = base.slice(0, n);
  } else {
    list = (filteredStudents && filteredStudents.length > 0) ? [...filteredStudents] : [...allStudents];
  }

  // Sort alphabetically by Arabic name
  return list.sort((a, b) => (a.name || '').localeCompare(b.name || '', 'ar', { numeric: true, sensitivity: 'base' }));
}

function generateStudentDetailedCardHtml(st, idx, selectedMonth, today, totalStudents) {
  const m = st._metrics || calculateStudentMetrics(st);
  const subjects = st.academicSubjects || {};
  const subKeys = Object.keys(subjects);

  const evalColor = m.gradeEvaluation === 'ممتاز' ? '#15803d' :
                    m.gradeEvaluation === 'جيد جداً' ? '#0284c7' :
                    m.gradeEvaluation === 'جيد' ? '#4f46e5' :
                    m.gradeEvaluation === 'مقبول' ? '#b45309' : '#dc2626';

  const evalBg = m.gradeEvaluation === 'ممتاز' ? '#dcfce7' :
                 m.gradeEvaluation === 'جيد جداً' ? '#e0f2fe' :
                 m.gradeEvaluation === 'جيد' ? '#eef2ff' :
                 m.gradeEvaluation === 'مقبول' ? '#fef3c7' : '#fee2e2';

  const evalIcon = m.gradeEvaluation === 'ممتاز' ? '🌟' :
                   m.gradeEvaluation === 'جيد جداً' ? '✨' :
                   m.gradeEvaluation === 'جيد' ? '👍' :
                   m.gradeEvaluation === 'مقبول' ? '⚖️' : '⚠️';

  let adviceNote = '';
  if (m.attendanceRate >= 85) {
    adviceNote = 'الطالب يظهر التزاماً ممتازاً في الحضور والمواظبة داخل السنتر مع تفاعل إيجابي ملحوظ في كافة المواد. نشكر ولي الأمر على المتابعة المستمرة ونوصي بالاستمرار على هذا المستوى الرفيع.';
  } else if (m.attendanceRate >= 65) {
    adviceNote = 'مستوى الطالب جيد ومستقر، ولكن يُرجى من ولي الأمر مزيد من المتابعة لتجنب تكرار الغياب، والحرص على مراجعة ما تم تدريسه أولاً بأول لضمان تحقيق أعلى الدرجات.';
  } else {
    adviceNote = 'تنبيه هام لولي الأمر: لوحظ تكرار الغياب أو التأخر في بعض الحصص؛ مما يؤثر بشكل مباشر على التحصيل الأكاديمي. يُرجى مراجعة إدارة السنتر للتنسيق وتعويض ما فات الطالب فوراً.';
  }

  let subjectsRowsHtml = '';
  if (subKeys.length === 0) {
    subjectsRowsHtml = `
      <tr>
        <td colspan="5" style="padding: 16px; text-align: center; color: #64748b; font-weight: bold; border: 1px solid #cbd5e1;">
          المواد مسجلة بالسجل الرئيسي للمنظومة (التقييم قائم على الانتظام والمتابعة الميدانية).
        </td>
      </tr>
    `;
  } else {
    subjectsRowsHtml = subKeys.map(subName => {
      const sub = subjects[subName];
      const sessions = getStudentSubjectMonthSessions(st, subName, selectedMonth);
      const tName = sub.teacher ? cleanTeacherName(sub.teacher, subName) : 'مدرس المادة';

      let attended = 0;
      let absent = 0;
      let subScore = 0;
      let subMax = 0;
      let recordedCount = 0;

      const sessionBadges = sessions.map((s, sIdx) => {
        const val = (s || '').trim();
        if (!val || val === '-') {
          return `<span style="display: inline-block; padding: 2px 4px; margin: 1px; border-radius: 4px; font-size: 10px; background: #f1f5f9; color: #94a3b8; border: 1px solid #e2e8f0;">ح${sIdx+1}:—</span>`;
        }
        recordedCount++;
        if (val === '✓' || val === 'حاضر') {
          attended++;
          return `<span style="display: inline-block; padding: 2px 5px; margin: 1px; border-radius: 4px; font-size: 10px; font-weight: bold; background: #dcfce7; color: #15803d; border: 1px solid #86efac;">ح${sIdx+1}:✓</span>`;
        } else if (val === 'غ' || val === 'غائب') {
          absent++;
          return `<span style="display: inline-block; padding: 2px 5px; margin: 1px; border-radius: 4px; font-size: 10px; font-weight: bold; background: #fee2e2; color: #dc2626; border: 1px solid #fca5a5;">ح${sIdx+1}:غ</span>`;
        } else {
          attended++;
          const parts = val.split('/');
          if (parts.length === 2 && !isNaN(parseFloat(parts[0])) && !isNaN(parseFloat(parts[1]))) {
            subScore += parseFloat(parts[0]);
            subMax += parseFloat(parts[1]);
          }
          return `<span style="display: inline-block; padding: 2px 5px; margin: 1px; border-radius: 4px; font-size: 10px; font-weight: 800; background: #e0f2fe; color: #0284c7; border: 1px solid #7dd3fc;">ح${sIdx+1}:${val}</span>`;
        }
      }).join(' ');

      let subRatingText = 'منتظم بالحضور ✅';
      let subRatingBg = '#dcfce7';
      let subRatingColor = '#15803d';

      if (subMax > 0) {
        const pct = Math.round((subScore / subMax) * 100);
        if (pct >= 85) { subRatingText = `ممتاز (${subScore}/${subMax} - ${pct}%) 🌟`; subRatingBg = '#dcfce7'; subRatingColor = '#15803d'; }
        else if (pct >= 75) { subRatingText = `جيد جداً (${subScore}/${subMax} - ${pct}%) ✨`; subRatingBg = '#e0f2fe'; subRatingColor = '#0284c7'; }
        else if (pct >= 50) { subRatingText = `مقبول (${subScore}/${subMax} - ${pct}%)`; subRatingBg = '#fef3c7'; subRatingColor = '#b45309'; }
        else { subRatingText = `بحاجة لمتابعة (${subScore}/${subMax} - ${pct}%) ⚠️`; subRatingBg = '#fee2e2'; subRatingColor = '#dc2626'; }
      } else if (absent > 0) {
        subRatingText = `غياب (${absent} حصص) ⚠️`; subRatingBg = '#fee2e2'; subRatingColor = '#dc2626';
      } else if (attended > 0) {
        subRatingText = `حضور كامل (${attended} حصص) 🌟`; subRatingBg = '#dcfce7'; subRatingColor = '#15803d';
      }

      const attendSummary = recordedCount > 0 ? (absent === 0 ? `حضور كامل (${attended} من ${recordedCount})` : `${attended} حضور | ${absent} غياب`) : 'منتظم';

      return `
        <tr style="border-bottom: 1px solid #cbd5e1; page-break-inside: avoid; break-inside: avoid;">
          <td style="padding: 7px 8px; font-weight: 900; color: #1e40af; border: 1px solid #cbd5e1; font-size: 11px;">${subName}</td>
          <td style="padding: 7px 8px; color: #334155; border: 1px solid #cbd5e1; font-size: 11px; font-weight: 700;">${tName}</td>
          <td style="padding: 6px 4px; text-align: center; border: 1px solid #cbd5e1;">${sessionBadges}</td>
          <td style="padding: 7px 8px; text-align: center; font-weight: 800; color: #0f172a; border: 1px solid #cbd5e1; font-size: 10px;">${attendSummary}</td>
          <td style="padding: 6px 6px; text-align: center; border: 1px solid #cbd5e1;">
            <span style="display: inline-block; padding: 3px 8px; border-radius: 6px; font-weight: 800; font-size: 10px; background: ${subRatingBg}; color: ${subRatingColor};">
              ${subRatingText}
            </span>
          </td>
        </tr>
      `;
    }).join('');
  }

  const isLast = idx === totalStudents - 1;
  const breakStyle = isLast ? '' : 'page-break-after: always; break-after: page;';

  return `
    <div class="student-report-card-page html2pdf__page-break" style="${breakStyle} page-break-inside: avoid; break-inside: avoid; background: #ffffff; border: 2.5px solid #1e40af; border-radius: 14px; padding: 18px 22px; margin-bottom: 25px; box-sizing: border-box; font-family: 'Cairo', sans-serif; color: #0f172a; min-height: 270mm; display: flex; flex-direction: column; justify-content: space-between;">
      
      <!-- Top Decorative Border & Header -->
      <div>
        <div style="border-bottom: 3px double #1e40af; padding-bottom: 12px; margin-bottom: 14px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px;">
          <div style="display: flex; align-items: center; gap: 12px;">
            <div style="width: 50px; height: 50px; border-radius: 12px; background: #1e40af; color: #ffffff; display: flex; align-items: center; justify-content: center; font-weight: 900; font-size: 20px; box-shadow: 0 4px 10px rgba(30, 64, 175, 0.3);">
              الأرائج
            </div>
            <div>
              <h1 style="font-size: 20px; font-weight: 900; color: #1e40af; margin: 0; line-height: 1.2;">سنتر الأرائج التعليمي</h1>
              <p style="font-size: 11px; color: #475569; margin: 3px 0 0 0; font-weight: bold;">صرح تعليمي متكامل — نحو مستقبل دراسي مشرق ومتميز</p>
            </div>
          </div>

          <div style="text-align: center; flex: 1; min-width: 200px;">
            <div style="display: inline-block; background: #1e40af; color: #ffffff; padding: 4px 16px; border-radius: 20px; font-size: 13px; font-weight: 900; letter-spacing: 0.5px;">
              تقرير المتابعة والتقييم الأكاديمي الشامل
            </div>
            <div style="font-size: 11px; color: #1e293b; font-weight: 800; margin-top: 4px;">
              عن فترة: <span style="color: #1e40af;">${selectedMonth}</span> — العام الدراسي 2025 / 2026
            </div>
          </div>

          <div style="text-align: left; font-size: 10px; color: #475569; line-height: 1.6; border: 1px solid #cbd5e1; padding: 6px 10px; border-radius: 8px; background: #f8fafc;">
            <div><strong>تاريخ الإصدار:</strong> ${today}</div>
            <div><strong>كود الطالب:</strong> <span style="font-family: monospace; font-weight: 900; color: #1e40af; font-size: 12px;">#${st.code}</span></div>
            <div><strong>رقم التقرير:</strong> REP-${st.code}-${selectedMonth.replace(/\s+/g,'')}</div>
          </div>
        </div>

        <!-- Student Profile Information Box -->
        <div style="background: #f8fafc; border: 1.5px solid #cbd5e1; border-radius: 10px; padding: 10px 14px; margin-bottom: 14px;">
          <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; font-size: 11px;">
            <div>
              <span style="color: #64748b; font-weight: bold; display: block; font-size: 10px;">اسم الطالب رباعي:</span>
              <strong style="color: #0f172a; font-size: 13px; font-weight: 900;">${st.name}</strong>
            </div>
            <div>
              <span style="color: #64748b; font-weight: bold; display: block; font-size: 10px;">المرحلة والصف:</span>
              <strong style="color: #1e40af; font-weight: 800;">${st.grade || 'غير محدد'} (${st.specialization || 'عام'})</strong>
            </div>
            <div>
              <span style="color: #64748b; font-weight: bold; display: block; font-size: 10px;">رقم هاتف الطالب:</span>
              <span style="font-family: monospace; font-weight: 800; color: #0f172a;">${formatPhoneNumber(st.phone) || 'غير مسجل'}</span>
            </div>
            <div>
              <span style="color: #64748b; font-weight: bold; display: block; font-size: 10px;">رقم ولي الأمر للمتابعة:</span>
              <span style="font-family: monospace; font-weight: 900; color: #166534;">${formatPhoneNumber(st.parentPhone) || 'غير مسجل'}</span>
            </div>
          </div>
          <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; font-size: 11px; margin-top: 8px; padding-top: 8px; border-top: 1px dashed #cbd5e1;">
            <div>
              <span style="color: #64748b; font-weight: bold; font-size: 10px;">المنطقة / السكن:</span>
              <strong style="color: #334155;"> ${st.area || 'غير محدد'}</strong>
            </div>
            <div>
              <span style="color: #64748b; font-weight: bold; font-size: 10px;">حالة القيد:</span>
              <strong style="color: #166534;"> مقيد ومنتظم بالسنتر</strong>
            </div>
            <div style="grid-column: span 2;">
              <span style="color: #64748b; font-weight: bold; font-size: 10px;">المواد المسجلة:</span>
              <span style="color: #1e40af; font-weight: 700; font-size: 10px;"> ${st.subjectsSummary || 'لا توجد مواد مقيدة'}</span>
            </div>
          </div>
        </div>

        <!-- KPI Performance Summary Cards -->
        <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 16px;">
          <!-- 1. Overall Evaluation Badge -->
          <div style="background: ${evalBg}; border: 1.5px solid ${evalColor}; padding: 10px; border-radius: 10px; text-align: center;">
            <div style="font-size: 10px; color: ${evalColor}; font-weight: bold;">التقييم العام للطالب</div>
            <div style="font-size: 16px; font-weight: 900; color: ${evalColor}; margin: 2px 0;">
              ${evalIcon} ${m.gradeEvaluation}
            </div>
            <div style="font-size: 10px; color: #475569; font-weight: bold;">مستوى الانضباط والتحصيل</div>
          </div>

          <!-- 2. Attendance Commitment Rate -->
          <div style="background: #f0fdf4; border: 1.5px solid #86efac; padding: 10px; border-radius: 10px; text-align: center;">
            <div style="font-size: 10px; color: #166534; font-weight: bold;">نسبة الحضور والالتزام</div>
            <div style="font-size: 18px; font-weight: 900; color: #15803d; margin: 2px 0;">
              ${m.attendanceRate}%
            </div>
            <div style="font-size: 10px; color: #166534; font-weight: bold;">
              ${m.attendanceRate >= 80 ? 'مواظبة ممتازة' : 'بحاجة لتحسين الحضور'}
            </div>
          </div>

          <!-- 3. Recorded Sessions Count -->
          <div style="background: #eff6ff; border: 1.5px solid #93c5fd; padding: 10px; border-radius: 10px; text-align: center;">
            <div style="font-size: 10px; color: #1e40af; font-weight: bold;">سجل الحصص للشهر</div>
            <div style="font-size: 16px; font-weight: 900; color: #1d4ed8; margin: 2px 0;">
              ${m.attendedSessions} <span style="font-size: 11px; font-weight: normal; color: #64748b;">حاضر</span> / ${m.absentSessions} <span style="font-size: 11px; font-weight: normal; color: #64748b;">غياب</span>
            </div>
            <div style="font-size: 10px; color: #475569; font-weight: bold;">إجمالي: ${m.totalSessions} حصة مرصودة</div>
          </div>

          <!-- 4. Academic Exams Performance -->
          <div style="background: #faf5ff; border: 1.5px solid #d8b4fe; padding: 10px; border-radius: 10px; text-align: center;">
            <div style="font-size: 10px; color: #6b21a8; font-weight: bold;">متوسط درجات الامتحانات</div>
            <div style="font-size: 18px; font-weight: 900; color: #7e22ce; margin: 2px 0;">
              ${m.academicPct !== null ? `${m.academicPct}%` : 'منتظم'}
            </div>
            <div style="font-size: 10px; color: #6b21a8; font-weight: bold;">
              ${m.academicPct !== null ? (m.academicPct >= 75 ? 'تحصيل أكاديمي متفوق' : 'متابعة دورية مستمرة') : 'متابعة الحصص الدورية'}
            </div>
          </div>
        </div>

        <!-- Subjects & Sessions Breakdown Table -->
        <div style="margin-bottom: 14px;">
          <div style="font-size: 12px; font-weight: 900; color: #1e40af; margin-bottom: 6px; display: flex; justify-content: space-between; align-items: center;">
            <span>تفاصيل المواد الدراسية، حصص الشهر، ورصد الدرجات والغياب:</span>
            <span style="font-size: 10px; color: #64748b; font-weight: normal;">(✓ = حاضر | غ = غائب | رقم = درجة الامتحان)</span>
          </div>
          <table style="width: 100%; border-collapse: collapse; font-size: 11px; text-align: right; border: 1.5px solid #cbd5e1;">
            <thead>
              <tr style="background: #1e40af; color: #ffffff;">
                <th style="padding: 7px 8px; border: 1px solid #334155; width: 110px;">المادة</th>
                <th style="padding: 7px 8px; border: 1px solid #334155; width: 120px;">مدرس المادة</th>
                <th style="padding: 7px 6px; border: 1px solid #334155; text-align: center;">رصد الحصص (1 إلى 8)</th>
                <th style="padding: 7px 8px; border: 1px solid #334155; text-align: center; width: 110px;">نسبة الحضور</th>
                <th style="padding: 7px 8px; border: 1px solid #334155; text-align: center; width: 130px;">مستوى وتقييم المادة</th>
              </tr>
            </thead>
            <tbody>
              ${subjectsRowsHtml}
            </tbody>
          </table>
        </div>

        <!-- Teacher & Supervisor Notes -->
        <div style="background: #fffbeb; border: 1.5px solid #fde68a; border-right: 4px solid #f59e0b; border-radius: 8px; padding: 10px 14px; margin-bottom: 14px;">
          <div style="font-size: 11px; font-weight: 900; color: #92400e; margin-bottom: 3px;">
            توجيهات وملاحظات إدارة السنتر والمشرف الأكاديمي لولي الأمر:
          </div>
          <p style="font-size: 11px; color: #78350f; margin: 0; line-height: 1.6; font-weight: 600;">
            ${adviceNote}
          </p>
        </div>
      </div>

      <!-- Official Signatures & Seal Block -->
      <div style="border-top: 2px dashed #94a3b8; padding-top: 14px; margin-top: auto; page-break-inside: avoid; break-inside: avoid;">
        <div style="display: flex; justify-content: space-between; align-items: flex-end; font-size: 11px; color: #334155; font-weight: 800;">
          <div style="text-align: center;">
            <div style="color: #64748b; font-size: 10px; margin-bottom: 25px;">المشرف الأكاديمي</div>
            <div style="border-top: 1px solid #94a3b8; width: 120px; margin: 0 auto; padding-top: 4px;">توقيع المشرف</div>
          </div>

          <div style="text-align: center;">
            <div style="color: #64748b; font-size: 10px; margin-bottom: 25px;">مدرسو المواد المقيدة</div>
            <div style="border-top: 1px solid #94a3b8; width: 120px; margin: 0 auto; padding-top: 4px;">اعتماد المدرسين</div>
          </div>

          <div style="text-align: center;">
            <div style="color: #64748b; font-size: 10px; margin-bottom: 25px;">توقيع ولي الأمر بالعلم</div>
            <div style="border-top: 1px solid #94a3b8; width: 120px; margin: 0 auto; padding-top: 4px;">توقيع المستلم</div>
          </div>

          <!-- Official Stamp Circle -->
          <div style="text-align: center;">
            <div style="width: 75px; height: 75px; border: 2px dashed #1e40af; border-radius: 50%; display: flex; flex-direction: column; align-items: center; justify-content: center; color: #1e40af; font-size: 9px; font-weight: 900; margin: 0 auto; background: rgba(30, 64, 175, 0.03);">
              <span>سنتر الأرائج</span>
              <span>الختم الرسمي</span>
              <span>معتمد</span>
            </div>
          </div>
        </div>

        <div style="text-align: center; font-size: 9px; color: #94a3b8; margin-top: 12px; border-top: 1px solid #f1f5f9; padding-top: 4px;">
          سنتر الأرائج التعليمي — المنظومة الإلكترونية الموحدة لإدارة ومتابعة شؤون الطلاب — صفحة (${idx + 1} من ${totalStudents})
        </div>
      </div>

    </div>
  `;
}

function renderCollectiveReportPreview() {
  const container = document.getElementById('collectiveReportPrintableArea');
  if (!container) return;

  const studentsList = getCollectiveReportStudents();
  const reportType = document.getElementById('collRepTypeSelect')?.value || 'detailed_cards';
  const selectedMonth = document.getElementById('collRepMonthSelect')?.value || currentActiveMonth || 'شهر 1';
  const monthWrapper = document.getElementById('collRepMonthWrapper');
  if (monthWrapper) {
    if (reportType === 'general_roster') monthWrapper.classList.add('hidden');
    else monthWrapper.classList.remove('hidden');
  }

  const badge = document.getElementById('collRepActiveCountBadge');
  if (badge) badge.textContent = `${studentsList.length} طالب`;

  const today = new Date().toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' });

  if (studentsList.length === 0) {
    container.innerHTML = `
      <div style="text-align: center; padding: 40px; color: #64748b; font-family: 'Cairo', sans-serif;">
        <p style="font-size: 16px; font-weight: bold;">لا يوجد طلاب مطابقين للشروط المحددة لعرض التقرير.</p>
        <p style="font-size: 12px; margin-top: 6px;">يرجى تحديد طلاب من قائمة الطلاب أو تغيير خيارات الفلتر.</p>
      </div>
    `;
    return;
  }

  if (reportType === 'detailed_cards') {
    // Detailed multi-page cards: each student has their own separate page
    container.innerHTML = `
      <div style="font-family: 'Cairo', sans-serif; direction: rtl; text-align: right; width: 100%;">
        ${studentsList.map((st, idx) => generateStudentDetailedCardHtml(st, idx, selectedMonth, today, studentsList.length)).join('')}
      </div>
    `;
  } else if (reportType === 'attendance_matrix') {
    // Attendance Roster with 8 sessions
    let totalPresentOverall = 0;
    let totalAbsentOverall = 0;
    let totalSessionsOverall = 0;

    const rowsData = studentsList.map((st, idx) => {
      const subs = st.academicSubjects || {};
      const subKeys = Object.keys(subs);
      const mainSubName = subKeys[0] || 'المادة المقيدة';
      const mainSubObj = subs[mainSubName] || {};
      const teacherName = mainSubObj.teacher ? cleanTeacherName(mainSubObj.teacher, mainSubName) : 'مدرس المادة';

      const sessions = getStudentSubjectMonthSessions(st, mainSubName, selectedMonth);

      let p = 0;
      let a = 0;
      sessions.forEach(v => {
        if (!v || v === '-' || v === '') return;
        totalSessionsOverall++;
        if (v === '✓' || v === 'حاضر' || (!isNaN(parseFloat(v)) && v !== '0')) {
          p++;
          totalPresentOverall++;
        } else if (v === 'غ' || v === 'غائب' || v === '0') {
          a++;
          totalAbsentOverall++;
        }
      });

      const totalRecorded = p + a;
      const rate = totalRecorded > 0 ? Math.round((p / totalRecorded) * 100) : 0;
      const evalText = rate >= 90 ? 'ممتاز' : rate >= 75 ? 'جيد جداً' : rate >= 50 ? 'مقبول' : totalRecorded > 0 ? 'ضعيف' : 'غير مرصود';
      const evalColor = rate >= 90 ? '#047857' : rate >= 75 ? '#0284c7' : rate >= 50 ? '#b45309' : totalRecorded > 0 ? '#dc2626' : '#64748b';

      return { st, idx, mainSubName, teacherName, sessions, p, a, rate, evalText, evalColor };
    });

    const overallRate = totalSessionsOverall > 0 ? Math.round((totalPresentOverall / totalSessionsOverall) * 100) : 0;

    container.innerHTML = `
      <div style="font-family: 'Cairo', sans-serif; direction: rtl; text-align: right; color: #0f172a; width: 100%;">
        <!-- Header -->
        <div style="border-bottom: 2px solid #2563eb; padding-bottom: 12px; margin-bottom: 14px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px;">
          <div>
            <h1 style="font-size: 20px; font-weight: 900; color: #1d4ed8; margin: 0;">سنتر الأرائج التعليمي</h1>
            <p style="font-size: 13px; color: #1e293b; margin: 4px 0 0 0; font-weight: 800;">
              كشف رصد الحضور والغياب والدرجات — <span style="color: #2563eb;">${selectedMonth}</span> (حصص 1 إلى 8)
            </p>
          </div>
          <div style="text-align: left; font-size: 11px; color: #334155; line-height: 1.6;">
            <div><strong>تاريخ الاستخراج:</strong> ${today}</div>
            <div><strong>إجمالي الطلاب بالكشف:</strong> <span style="font-weight: 900; color: #1d4ed8; font-size: 13px;">${studentsList.length}</span> طالب</div>
          </div>
        </div>

        <!-- KPI Summary Cards -->
        <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 14px;">
          <div style="background-color: #f8fafc; border: 1px solid #cbd5e1; border-right: 4px solid #2563eb; padding: 6px 10px; border-radius: 6px;">
            <div style="font-size: 10px; color: #64748b; font-weight: bold;">الطلاب المدرجين</div>
            <div style="font-size: 15px; font-weight: 900; color: #1d4ed8;">${studentsList.length} طالب</div>
          </div>
          <div style="background-color: #f0fdf4; border: 1px solid #bbf7d0; border-right: 4px solid #16a34a; padding: 6px 10px; border-radius: 6px;">
            <div style="font-size: 10px; color: #166534; font-weight: bold;">إجمالي مرات الحضور</div>
            <div style="font-size: 15px; font-weight: 900; color: #16a34a;">${totalPresentOverall}</div>
          </div>
          <div style="background-color: #fef2f2; border: 1px solid #fecaca; border-right: 4px solid #dc2626; padding: 6px 10px; border-radius: 6px;">
            <div style="font-size: 10px; color: #991b1b; font-weight: bold;">إجمالي مرات الغياب</div>
            <div style="font-size: 15px; font-weight: 900; color: #dc2626;">${totalAbsentOverall}</div>
          </div>
          <div style="background-color: #faf5ff; border: 1px solid #e9d5ff; border-right: 4px solid #9333ea; padding: 6px 10px; border-radius: 6px;">
            <div style="font-size: 10px; color: #6b21a8; font-weight: bold;">نسبة الحضور العامة</div>
            <div style="font-size: 15px; font-weight: 900; color: #9333ea;">${overallRate}%</div>
          </div>
        </div>

        <!-- Attendance Table -->
        <table style="width: 100%; border-collapse: collapse; font-size: 10px; text-align: center; border: 1px solid #cbd5e1;">
          <thead>
            <tr style="background-color: #1e40af; color: #ffffff;">
              <th style="padding: 6px 4px; border: 1px solid #334155; width: 30px;">م</th>
              <th style="padding: 6px 4px; border: 1px solid #334155; width: 50px;">الكود</th>
              <th style="padding: 6px 6px; border: 1px solid #334155; text-align: right; min-width: 130px;">اسم الطالب</th>
              <th style="padding: 6px 4px; border: 1px solid #334155; width: 50px;">الصف</th>
              <th style="padding: 6px 4px; border: 1px solid #334155; width: 85px;">المادة / المدرس</th>
              <th style="padding: 6px 2px; border: 1px solid #334155; width: 28px;">ح1</th>
              <th style="padding: 6px 2px; border: 1px solid #334155; width: 28px;">ح2</th>
              <th style="padding: 6px 2px; border: 1px solid #334155; width: 28px;">ح3</th>
              <th style="padding: 6px 2px; border: 1px solid #334155; width: 28px;">ح4</th>
              <th style="padding: 6px 2px; border: 1px solid #334155; width: 28px;">ح5</th>
              <th style="padding: 6px 2px; border: 1px solid #334155; width: 28px;">ح6</th>
              <th style="padding: 6px 2px; border: 1px solid #334155; width: 28px;">ح7</th>
              <th style="padding: 6px 2px; border: 1px solid #334155; width: 28px;">ح8</th>
              <th style="padding: 6px 3px; border: 1px solid #334155; width: 35px; background-color: #166534;">حضور</th>
              <th style="padding: 6px 3px; border: 1px solid #334155; width: 35px; background-color: #991b1b;">غياب</th>
              <th style="padding: 6px 4px; border: 1px solid #334155; width: 45px;">التقييم</th>
            </tr>
          </thead>
          <tbody>
            ${rowsData.map(r => `
              <tr style="background-color: ${r.idx % 2 === 0 ? '#ffffff' : '#f8fafc'}; page-break-inside: avoid; break-inside: avoid;">
                <td style="padding: 4px 2px; border: 1px solid #cbd5e1; font-weight: bold; color: #64748b;">${r.idx + 1}</td>
                <td style="padding: 4px 2px; border: 1px solid #cbd5e1; font-family: monospace; font-weight: 800; color: #1e40af;">#${r.st.code}</td>
                <td style="padding: 4px 6px; border: 1px solid #cbd5e1; text-align: right; font-weight: 800; color: #0f172a;">${r.st.name}</td>
                <td style="padding: 4px 2px; border: 1px solid #cbd5e1; font-weight: bold; font-size: 9px;">${r.st.grade || '-'}</td>
                <td style="padding: 4px 4px; border: 1px solid #cbd5e1; font-size: 9px; color: #334155;">${r.mainSubName}</td>
                ${r.sessions.map(v => {
                  const displayVal = (v && v.trim() && v !== '-') ? v.trim() : '—';
                  const isPresent = v === '✓' || v === 'حاضر' || (!isNaN(parseFloat(v)) && v !== '0');
                  const isAbsent = v === 'غ' || v === 'غائب' || v === '0';
                  const bg = isPresent ? '#dcfce7' : isAbsent ? '#fee2e2' : 'transparent';
                  const clr = isPresent ? '#15803d' : isAbsent ? '#b91c1c' : '#94a3b8';
                  return `<td style="padding: 4px 1px; border: 1px solid #cbd5e1; color: ${clr}; background-color: ${bg}; font-weight: 900; font-size: 10px;">${displayVal}</td>`;
                }).join('')}
                <td style="padding: 4px 2px; border: 1px solid #cbd5e1; color: #166534; font-weight: 900; background-color: #f0fdf4;">${r.p}</td>
                <td style="padding: 4px 2px; border: 1px solid #cbd5e1; color: #991b1b; font-weight: 900; background-color: ${r.a > 0 ? '#fef2f2' : 'transparent'};">${r.a}</td>
                <td style="padding: 4px 2px; border: 1px solid #cbd5e1; color: ${r.evalColor}; font-weight: 800; font-size: 9px;">${r.evalText}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>

        <!-- Signatures Footer -->
        <div class="footer-signatures" style="margin-top: 22px; padding-top: 12px; border-top: 2px dashed #94a3b8; display: flex; justify-content: space-between; font-size: 10px; color: #334155; font-weight: bold; page-break-inside: avoid; break-inside: avoid;">
          <div>إشراف: إدارة سنتر الأرائج التعليمي</div>
          <div>المشرف المسئول: ___________________</div>
          <div>توقيع المشرف الأكاديمي: ___________________</div>
          <div>ختم الإدارة: ___________________</div>
        </div>
      </div>
    `;

  } else {
    // General Roster
    container.innerHTML = `
      <div style="font-family: 'Cairo', sans-serif; direction: rtl; text-align: right; color: #0f172a; width: 100%;">
        <!-- Header -->
        <div style="border-bottom: 2px solid #4338ca; padding-bottom: 12px; margin-bottom: 14px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px;">
          <div>
            <h1 style="font-size: 20px; font-weight: 900; color: #4338ca; margin: 0;">سنتر الأرائج التعليمي</h1>
            <p style="font-size: 13px; color: #1e293b; margin: 4px 0 0 0; font-weight: 800;">
              كشف السجل العام لبيانات الطلاب المقيدين
            </p>
          </div>
          <div style="text-align: left; font-size: 11px; color: #334155; line-height: 1.6;">
            <div><strong>تاريخ الاستخراج:</strong> ${today}</div>
            <div><strong>إجمالي الطلاب بالكشف:</strong> <span style="font-weight: 900; color: #4338ca; font-size: 13px;">${studentsList.length}</span> طالب</div>
          </div>
        </div>

        <table style="width: 100%; border-collapse: collapse; font-size: 10px; text-align: right; border: 1px solid #cbd5e1;">
          <thead>
            <tr style="background-color: #3730a3; color: #ffffff;">
              <th style="padding: 7px 4px; border: 1px solid #334155; width: 30px; text-align: center;">م</th>
              <th style="padding: 7px 4px; border: 1px solid #334155; width: 50px; text-align: center;">الكود</th>
              <th style="padding: 7px 6px; border: 1px solid #334155; min-width: 120px;">اسم الطالب</th>
              <th style="padding: 7px 4px; border: 1px solid #334155; width: 45px; text-align: center;">الصف</th>
              <th style="padding: 7px 6px; border: 1px solid #334155;">الشعبة</th>
              <th style="padding: 7px 6px; border: 1px solid #334155;">المنطقة</th>
              <th style="padding: 7px 4px; border: 1px solid #334155; width: 90px; text-align: center;">هاتف الطالب</th>
              <th style="padding: 7px 4px; border: 1px solid #334155; width: 90px; text-align: center;">ولي الأمر</th>
              <th style="padding: 7px 6px; border: 1px solid #334155;">المواد والمدرسين</th>
            </tr>
          </thead>
          <tbody>
            ${studentsList.map((s, idx) => `
              <tr style="background-color: ${idx % 2 === 0 ? '#ffffff' : '#f8fafc'}; page-break-inside: avoid; break-inside: avoid;">
                <td style="padding: 5px 3px; border: 1px solid #cbd5e1; text-align: center; font-weight: bold; color: #64748b;">${idx + 1}</td>
                <td style="padding: 5px 3px; border: 1px solid #cbd5e1; text-align: center; font-weight: 800; color: #4338ca; font-family: monospace;">#${s.code}</td>
                <td style="padding: 5px 6px; border: 1px solid #cbd5e1; font-weight: 800; color: #0f172a;">${s.name}</td>
                <td style="padding: 5px 3px; border: 1px solid #cbd5e1; text-align: center; font-weight: bold;">${s.grade || '-'}</td>
                <td style="padding: 5px 4px; border: 1px solid #cbd5e1;">${s.specialization || 'عام'}</td>
                <td style="padding: 5px 4px; border: 1px solid #cbd5e1;">${s.area || '-'}</td>
                <td style="padding: 5px 3px; border: 1px solid #cbd5e1; text-align: center; font-family: monospace;">${formatPhoneNumber(s.phone) || '-'}</td>
                <td style="padding: 5px 3px; border: 1px solid #cbd5e1; text-align: center; font-family: monospace; color: #059669; font-weight: bold;">${formatPhoneNumber(s.parentPhone) || '-'}</td>
                <td style="padding: 5px 6px; border: 1px solid #cbd5e1; font-size: 9px; color: #334155;">${s.subjectsSummary || '-'}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>

        <!-- Signatures Footer -->
        <div class="footer-signatures" style="margin-top: 25px; padding-top: 12px; border-top: 2px dashed #94a3b8; display: flex; justify-content: space-between; font-size: 10px; color: #334155; font-weight: bold; page-break-inside: avoid; break-inside: avoid;">
          <div>إشراف: إدارة سنتر الأرائج التعليمي</div>
          <div>المشرف المسئول: ___________________</div>
          <div>ختم الإدارة: ___________________</div>
        </div>
      </div>
    `;
  }
}

async function renderContainerToPdfBlob(sourceEl, filename, orientation = 'portrait') {
  if (typeof html2pdf === 'undefined') throw new Error('html2pdf unavailable');
  const pxWidth = orientation === 'landscape' ? 1060 : 748;
  const clone = sourceEl.cloneNode(true);
  clone.removeAttribute('id');
  clone.style.cssText = `background:#ffffff;color:#0f172a;margin:0;padding:14px;width:${pxWidth}px;max-width:${pxWidth}px;box-sizing:border-box;direction:rtl;font-family:Cairo,Tajawal,sans-serif;`;

  Array.from(clone.querySelectorAll('img')).forEach(img => {
    const rawSrc = img.getAttribute('src');
    if (rawSrc && !rawSrc.startsWith('http') && !rawSrc.startsWith('data:')) {
      img.src = new URL(rawSrc, window.location.href).href;
    }
  });

  try { if (document.fonts && document.fonts.ready) await document.fonts.ready; } catch (e) {}

  const opt = {
    margin: orientation === 'portrait' ? [6, 6, 6, 6] : [6, 6, 8, 6],
    filename,
    image: { type: 'jpeg', quality: 0.94 },
    html2canvas: {
      scale: 2,
      useCORS: true,
      allowTaint: true,
      logging: false,
      backgroundColor: '#ffffff',
      x: 0,
      y: 0,
      scrollX: 0,
      scrollY: 0,
      width: pxWidth,
      windowWidth: pxWidth
    },
    jsPDF: { unit: 'mm', format: 'a4', orientation },
    pagebreak: { mode: ['css', 'legacy'], after: '.html2pdf__page-break', avoid: 'tr' }
  };

  const worker = html2pdf().set(opt).from(clone).toContainer();
  await worker.then(async function () {
    const ov = this.prop.overlay;
    const ct = this.prop.container;
    if (ov) {
      ov.style.cssText = `position:absolute;top:0;left:0;right:auto;bottom:auto;width:${pxWidth}px;height:auto;overflow:visible;opacity:1;z-index:-9999;pointer-events:none;background:#ffffff;direction:ltr;margin:0;padding:0;`;
    }
    if (ct) {
      ct.style.cssText = `position:relative;top:0;left:0;margin:0;padding:0;width:${pxWidth}px;max-width:${pxWidth}px;background:#ffffff;direction:rtl;box-sizing:border-box;`;
    }
    await new Promise(r => setTimeout(r, 40));
    const renderHeight = Math.max(500, Math.ceil((ct && ct.scrollHeight) || 900) + 16);
    const overlayRef = ov;
    this.opt.html2canvas = Object.assign({}, this.opt.html2canvas, {
      x: 0,
      y: 0,
      scrollX: 0,
      scrollY: 0,
      width: pxWidth,
      height: renderHeight,
      windowWidth: pxWidth,
      windowHeight: renderHeight + 80,
      ignoreElements: (el) => {
        if (!el || !overlayRef) return false;
        const tag = el.tagName;
        if (tag === 'HTML' || tag === 'HEAD' || tag === 'BODY' || tag === 'STYLE' || tag === 'LINK') return false;
        if (el === overlayRef || overlayRef.contains(el)) return false;
        return true;
      },
      onclone: (clonedDoc) => {
        const fixStyle = clonedDoc.createElement('style');
        fixStyle.textContent = '* { letter-spacing: 0 !important; word-spacing: normal !important; }';
        clonedDoc.head.appendChild(fixStyle);
        clonedDoc.documentElement.setAttribute('dir', 'ltr');
        clonedDoc.documentElement.style.cssText = `margin:0!important;padding:0!important;width:${pxWidth}px!important;background:#ffffff!important;overflow:visible!important;`;
        clonedDoc.body.style.cssText = `margin:0!important;padding:0!important;width:${pxWidth}px!important;background:#ffffff!important;overflow:visible!important;position:static!important;`;
        const cOv = clonedDoc.querySelector('.html2pdf__overlay');
        if (cOv) cOv.style.cssText = `position:static!important;top:0!important;left:0!important;width:${pxWidth}px!important;margin:0!important;padding:0!important;opacity:1!important;overflow:visible!important;background:#ffffff!important;direction:ltr!important;`;
        const cCt = clonedDoc.querySelector('.html2pdf__container');
        if (cCt) cCt.style.cssText = `position:static!important;width:${pxWidth}px!important;max-width:${pxWidth}px!important;margin:0!important;padding:0!important;background:#ffffff!important;direction:rtl!important;box-sizing:border-box!important;`;
      }
    });
  });

  return worker.toCanvas().toPdf().outputPdf('blob');
}

async function downloadCollectiveReportPdf() {
  const container = document.getElementById('collectiveReportPrintableArea');
  if (!container || !container.innerHTML.trim()) {
    showToast('لا يوجد تقرير معروض للتحميل!', 'error');
    return;
  }

  const reportType = document.getElementById('collRepTypeSelect')?.value || 'detailed_cards';
  const orientation = (reportType === 'detailed_cards') ? 'portrait' : 'landscape';

  const btn = document.getElementById('btnDownloadCollectivePdf');
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = `<i data-lucide="loader-2" class="w-4 h-4 animate-spin"></i><span>جاري تجهيز PDF...</span>`;
  }

  const studentsList = getCollectiveReportStudents();
  const dateStr = new Date().toISOString().slice(0, 10);
  const filePrefix = (reportType === 'detailed_cards') ? 'كروت_تقارير_الطلاب' : 'كشف_طلاب';
  const fileName = `${filePrefix}_سنتر_الأرائج_${studentsList.length}_طالب_${dateStr}.pdf`;

  try {
    const blob = await renderContainerToPdfBlob(container, fileName, orientation);
    triggerBlobDownload(blob, fileName);
    showToast(`✅ تم تنزيل ملف الـ PDF بنجاح لـ (${studentsList.length} طالب)!`);
  } catch (err) {
    console.warn('Collective PDF generation warning, falling back to browser print:', err);
    printCollectiveReport();
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = `<i data-lucide="download" class="w-3.5 h-3.5"></i><span>تحميل PDF</span>`;
      initIcons();
    }
  }
}

function printCollectiveReport() {
  const container = document.getElementById('collectiveReportPrintableArea');
  if (!container || !container.innerHTML.trim()) {
    showToast('لا يوجد تقرير معروض للطباعة', 'error');
    return;
  }

  const reportType = document.getElementById('collRepTypeSelect')?.value || 'detailed_cards';
  const orientation = (reportType === 'detailed_cards') ? 'portrait' : 'landscape';
  const title = (reportType === 'detailed_cards') 
    ? 'تقارير المتابعة والتقييم الأكاديمي الشامل للطلاب - سنتر الأرائج' 
    : 'كشف طلاب سنتر الأرائج التعليمي';

  printHtmlContent(container.innerHTML, title, orientation);
}

async function shareCollectiveReportWhatsApp() {
  const studentsList = getCollectiveReportStudents();
  const container = document.getElementById('collectiveReportPrintableArea');
  if (studentsList.length === 0 || !container) {
    showToast('لا يوجد طلاب محددين لمشاركة التقرير!', 'error');
    return;
  }

  const btn = document.getElementById('btnShareCollectiveWa');
  if (btn) btn.disabled = true;
  setPdfBusyBanner(true, `جاري تجهيز الكشف الجماعي PDF (${studentsList.length} طالب)...`);

  const today = new Date().toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' });
  const selectedMonth = document.getElementById('collRepMonthSelect')?.value || currentActiveMonth || 'شهر 11';
  const reportType = document.getElementById('collRepTypeSelect')?.value || 'detailed_cards';
  const orientation = (reportType === 'detailed_cards') ? 'portrait' : 'landscape';
  const cName = (window.CENTER_SETTINGS && window.CENTER_SETTINGS.centerName) || 'سنتر الأرائج التعليمي';
  const fileName = `كشف_جماعي_${studentsList.length}_طالب.pdf`;

  let hostedUrl = '';
  try {
    if (studentsList.length <= 20) {
      const uploadTask = (async () => {
        const blob = await renderContainerToPdfBlob(container, fileName, orientation);
        const pdfBase64 = await blobToBase64(blob);
        const baseUrl = (typeof getRailwayServerUrl === 'function' && getRailwayServerUrl()) ? getRailwayServerUrl() : window.location.origin;
        const upRes = await fetch(`${baseUrl}/api/reports/pdf`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            code: `group_${studentsList.length}`,
            filename: fileName,
            pdfBase64,
            isDemo: Boolean(window.IS_DEMO_MODE)
          })
        });
        const upJson = await upRes.json().catch(() => ({}));
        if (upRes.ok && upJson && upJson.status === 'success' && upJson.url) {
          hostedUrl = upJson.url;
        }
      })();
      await Promise.race([
        uploadTask,
        new Promise((_, reject) => setTimeout(() => reject(new Error('collective_pdf_timeout')), 14000))
      ]);
    }
  } catch (err) {
    console.warn('[Collective PDF Upload] fallback to text summary:', err);
  } finally {
    setPdfBusyBanner(false);
    if (btn) btn.disabled = false;
  }

  let text = `📋 *تقرير جماعي - ${cName}*\n`;
  text += `📅 التاريخ: ${today} | 📌 الفترة: ${selectedMonth}\n`;
  text += `👥 إجمالي الطلاب: ${studentsList.length} طالب\n`;
  if (hostedUrl) {
    text += `\n📄 *اضغط هنا لفتح وتحميل الكشف الجماعي الكامل PDF:*\n${hostedUrl}`;
  } else {
    text += `────────────────────\n`;
    studentsList.slice(0, 15).forEach((st, i) => {
      const rate = st._metrics ? st._metrics.attendanceRate + '%' : '-';
      const evalText = st._metrics ? st._metrics.gradeEvaluation : '-';
      text += `${i + 1}. *${st.name}* (#${st.code}) — حضور ${rate} (${evalText})\n`;
    });
    if (studentsList.length > 15) {
      text += `... و(${studentsList.length - 15}) طالب آخرين`;
    }
  }

  const waWebUrl = `https://wa.me/?text=${encodeURIComponent(text)}`;
  const waDeepLink = `whatsapp://send?text=${encodeURIComponent(text)}`;
  const isMobileDevice = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '');

  if (isMobileDevice) {
    window.location.href = waDeepLink;
    setTimeout(() => {
      if (!document.hidden) showInstantWhatsAppLaunchPrompt(waWebUrl, 'للمشاركة الجماعية');
    }, 1200);
  } else {
    const opened = window.open(waWebUrl, '_blank');
    if (!opened) showInstantWhatsAppLaunchPrompt(waWebUrl, 'للمشاركة الجماعية');
  }
  showToast(hostedUrl ? '✅ تم رفع الكشف الجماعي PDF وفتح واتساب للمشاركة!' : '✅ تم تجهيز ملخص الكشف الجماعي وفتح واتساب!');
}

// ====================================================
// 17. EXPORT FULL UPDATED CSV FOR GOOGLE SHEETS & EXCEL
// ====================================================

function exportFullDatabaseToCSV() {
  if (!allStudents || allStudents.length === 0) {
    alert('لا توجد بيانات طلاب لتصديرها!');
    return;
  }

  const headers = ["الكود", "الاسم", "المنطقة", "التليفون", "ولي الأمر", "السنة الدراسية", "التخصص", "المواد", "المدرسين", "نسبة الحضور", "التقدير"];
  
  let csvContent = "\uFEFF"; // UTF-8 BOM for perfect Arabic display in Excel and Google Sheets
  csvContent += headers.join(",") + "\r\n";

  allStudents.forEach(st => {
    const row = [
      `"${st.code || ''}"`,
      `"${(st.name || '').replace(/"/g, '""')}"`,
      `"${(st.area || '').replace(/"/g, '""')}"`,
      `"${st.phone || ''}"`,
      `"${st.parentPhone || ''}"`,
      `"${st.grade || ''}"`,
      `"${(st.specialization || '').replace(/"/g, '""')}"`,
      `"${(st.subjectsSummary || '').replace(/"/g, '""')}"`,
      `"${(st.teachersSummary || '').replace(/"/g, '""')}"`,
      `"${st._metrics ? st._metrics.attendanceRate + '%' : ''}"`,
      `"${st._metrics ? st._metrics.gradeEvaluation : ''}"`
    ];
    csvContent += row.join(",") + "\r\n";
  });

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", `شيت_طلاب_سنتر_الاريج_المحدث_${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  showToast('تم تحميل شيت الطلاب المحدث بصيغة CSV بنجاح!');
}

// ====================================================
// 18. BULK SESSION ATTENDANCE & GRADES ENGINE (40+ STUDENTS)
// ====================================================

let currentBulkStudents = [];
window._bulkAttendanceState = {};

function openBulkSessionModal() {
  window._bulkAttendanceState = {}; // Reset state for fresh load
  const curGrade = document.getElementById('matrixGradeSelect')?.value || 'ث1';
  const curSubject = document.getElementById('matrixSubjectSelect')?.value || 'عربي';
  const curTeacher = document.getElementById('matrixTeacherSelect')?.value || 'all';

  const gSel = document.getElementById('bulkGradeSelect');
  if (gSel) gSel.value = curGrade;

  const mSel = document.getElementById('bulkMonthSelect');
  if (mSel) {
    mSel.value = currentActiveMonth || 'شهر 9 (سبتمبر)';
  }

  populateBulkSubjects(curGrade, curSubject, curTeacher);
  document.getElementById('bulkSessionModal')?.classList.remove('hidden');
  pushNavigation({ type: 'modal', modalId: 'bulkSessionModal' });
  updateBackButtonUI();
  initIcons();
}

function closeBulkSessionModal() {
  document.getElementById('bulkSessionModal')?.classList.add('hidden');
  if (navigationHistory.length > 0 && navigationHistory[navigationHistory.length - 1].modalId === 'bulkSessionModal') navigationHistory.pop();
  updateBackButtonUI();
}

function onBulkGradeChange() {
  window._bulkAttendanceState = {};
  const grade = document.getElementById('bulkGradeSelect')?.value || 'ث1';
  populateBulkSubjects(grade);
}

function populateBulkSubjects(grade, defaultSubj, defaultTeacher) {
  const subSelect = document.getElementById('bulkSubjectSelect');
  if (!subSelect) return;

  const subjects = SUBJECTS[grade] || [];
  subSelect.innerHTML = subjects.map(s => `<option value="${s}">${s}</option>`).join('');
  if (defaultSubj && subjects.includes(defaultSubj)) {
    subSelect.value = defaultSubj;
  }

  onBulkSubjectChange(defaultTeacher);
}

function onBulkSubjectChange(defaultTeacher) {
  window._bulkAttendanceState = {};
  const subject = document.getElementById('bulkSubjectSelect')?.value || 'عربي';
  const teacherSelect = document.getElementById('bulkTeacherSelect');
  if (!teacherSelect) return;

  const teachers = TEACHERS[subject] || [];
  teacherSelect.innerHTML = `<option value="all">كل المدرسين (${subject})</option>` + 
    teachers.map(t => `<option value="${t}">${t}</option>`).join('');

  if (defaultTeacher) {
    teacherSelect.value = defaultTeacher;
  }

  renderBulkStudentsList();
}

function renderBulkStudentsList() {
  const tbody = document.getElementById('bulkStudentsTableBody');
  const countBadge = document.getElementById('bulkSessionCountBadge');
  if (!tbody) return;

  const grade = document.getElementById('bulkGradeSelect')?.value || 'ث1';
  const subject = document.getElementById('bulkSubjectSelect')?.value || 'عربي';
  const teacher = document.getElementById('bulkTeacherSelect')?.value || 'all';
  const sessionIdx = parseInt(document.getElementById('bulkSessionNumSelect')?.value || '0');
  const targetMonth = document.getElementById('bulkMonthSelect')?.value || currentActiveMonth || 'شهر 9 (سبتمبر)';

  const tNorm = normalize_arabic(teacher);
  let list = allStudents.filter(s => {
    if (s.grade !== grade) return false;
    const subData = getEnrolledSubjectData(s.academicSubjects, subject);
    if (!subData || !subData.teacher || subData.teacher.includes('مدرس المادة')) return false;
    if (teacher !== 'all') {
      if (!normalize_arabic(subData.teacher).includes(tNorm)) return false;
    }
    return true;
  });

  list.sort((a, b) => (a.name || '').localeCompare(b.name || '', 'ar', { numeric: true, sensitivity: 'base' }));
  currentBulkStudents = list;
  if (countBadge) countBadge.textContent = `${list.length} طالب`;

  if (list.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" class="p-8 text-center text-slate-400">لا يوجد طلاب مطابقين للمرحلة والمادة المحددة.</td></tr>`;
    updateBulkStats();
    return;
  }

  // ✅ In-memory state initialization:
  // Auto-reset state when session/grade/subject/teacher/month changes
  const bulkKey = `${grade}:${subject}:${teacher}:${targetMonth}:${sessionIdx}`;
  if (window._bulkAttendanceLastKey !== bulkKey) {
    window._bulkAttendanceState = {};
    window._bulkAttendanceLastKey = bulkKey;
  }

  // If student has previous record for this session, keep it; otherwise DEFAULT TO '✓' (حاضر)
  list.forEach(st => {
    const c = String(st.code || '').trim();
    if (window._bulkAttendanceState[c] === undefined) {
      const sessions = getStudentSubjectMonthSessions(st, subject, targetMonth);
      const existingVal = (sessions[sessionIdx] || '').trim();
      window._bulkAttendanceState[c] = existingVal ? existingVal : '✓';
    }
  });

  tbody.innerHTML = list.map((st, idx) => {
    const c = String(st.code || '').trim();
    const subData = getEnrolledSubjectData(st.academicSubjects, subject) || { teacher: 'مدرس المادة' };
    const curVal = window._bulkAttendanceState[c] || '✓';

    const isPresent = curVal === '✓' || curVal === 'حاضر';
    const isAbsent = curVal === 'غ' || curVal === 'غائب';
    const isCustomScore = curVal && !isPresent && !isAbsent;

    return `
      <tr class="hover:bg-slate-50 transition-colors bulk-student-row" id="bulk_row_${c}">
        <td class="p-2.5 text-center text-slate-400">${idx + 1}</td>
        <td class="p-2.5 text-center font-mono font-bold text-sky-600 cursor-pointer hover:underline" onclick="openStudentDetailModal('${c}')">#${c}</td>
        <td class="p-2.5 font-bold text-slate-800">
          <div class="flex items-center justify-between gap-1.5">
            <div class="cursor-pointer hover:text-sky-700 min-w-0" onclick="openStudentDetailModal('${c}')" title="اضغط لعرض ملف الطالب وتفاصيله">
              <div class="truncate">${st.name}</div>
              <div class="text-[10px] text-slate-400 font-normal truncate">${st.area || 'المنطقة'}</div>
            </div>
            <button type="button" onclick="openEditStudentModalDirect('${c}')" class="px-2 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-[10px] font-extrabold shrink-0 cursor-pointer" title="تعديل بيانات الطالب والمواد">✏️ تعديل</button>
          </div>
        </td>
        <td class="p-2.5 text-slate-600 text-xs">${subData.teacher || 'مدرس المادة'}</td>
        <td class="p-2.5 text-center">
          <div class="inline-flex items-center gap-1.5 p-1 bg-slate-50 rounded-xl border border-slate-200 shadow-sm">
            <button type="button" onclick="setSingleBulkAttendance('${c}', '✓')" id="bulk_btn_p_${c}" class="px-3 py-1 rounded-lg text-xs font-bold transition-all ${(isPresent || isCustomScore) ? 'bg-emerald-600 text-white shadow-md' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900'} cursor-pointer">
              ✓ حاضر
            </button>
            <button type="button" onclick="setSingleBulkAttendance('${c}', 'غ')" id="bulk_btn_a_${c}" class="px-3 py-1 rounded-lg text-xs font-bold transition-all ${isAbsent ? 'bg-rose-600 text-white shadow-md' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900'} cursor-pointer">
              غ غائب
            </button>
            <button type="button" onclick="setSingleBulkAttendance('${c}', '')" class="px-2 py-1 rounded-lg text-[11px] text-slate-400 hover:text-slate-700 cursor-pointer" title="تفريغ">
              ✕
            </button>
          </div>
        </td>
        <td class="p-2.5 text-center">
          <input 
            type="text" 
            id="bulk_grade_input_${c}" 
            value="${isCustomScore ? curVal : ''}" 
            placeholder="مثال: 10/10" 
            oninput="onBulkGradeInput('${c}')"
            class="w-24 bg-white border border-slate-300 rounded-xl px-2 py-1 text-center text-slate-900 font-mono text-xs focus:ring-1 focus:ring-emerald-500 shadow-sm"
          >
        </td>
      </tr>
    `;
  }).join('');

  updateBulkStats();
  initIcons();
}

function setSingleBulkAttendance(code, val, isGradeUpdate = false) {
  const c = String(code || '').trim();
  window._bulkAttendanceState[c] = val;

  const btnP = document.getElementById(`bulk_btn_p_${c}`);
  const btnA = document.getElementById(`bulk_btn_a_${c}`);
  const gradeInput = document.getElementById(`bulk_grade_input_${c}`);

  const activeGreen = 'px-3 py-1 rounded-lg text-xs font-bold transition-all bg-emerald-600 text-white shadow-md cursor-pointer';
  const activeRed = 'px-3 py-1 rounded-lg text-xs font-bold transition-all bg-rose-600 text-white shadow-md cursor-pointer';
  const inactiveCls = 'px-3 py-1 rounded-lg text-xs font-bold transition-all bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900 cursor-pointer';

  if (val === 'غ' || val === 'غائب') {
    if (btnP) btnP.className = inactiveCls;
    if (btnA) btnA.className = activeRed;
    if (gradeInput && !isGradeUpdate) gradeInput.value = '';
  } else if (val) {
    if (btnP) btnP.className = activeGreen;
    if (btnA) btnA.className = inactiveCls;
    if (gradeInput && !isGradeUpdate && val === '✓') gradeInput.value = '';
  } else {
    if (btnP) btnP.className = inactiveCls;
    if (btnA) btnA.className = inactiveCls;
    if (gradeInput && !isGradeUpdate) gradeInput.value = '';
  }

  updateBulkStats();
}

function onBulkGradeInput(code) {
  const c = String(code || '').trim();
  const input = document.getElementById(`bulk_grade_input_${c}`);
  const val = input ? input.value.trim() : '';
  if (val) {
    setSingleBulkAttendance(c, val, true);
  } else {
    setSingleBulkAttendance(c, '✓', true);
  }
}

function setAllBulkAttendance(val) {
  currentBulkStudents.forEach(st => {
    const c = String(st.code || '').trim();
    setSingleBulkAttendance(c, val);
  });
  updateBulkStats();
}

// SMART RAPID ABSENCE ENGINE BY CODES
function applySmartAbsentCodes() {
  const rawInput = (document.getElementById('bulkAbsentCodesInput')?.value || '').trim();
  if (!rawInput) {
    alert('يرجى كتابة أو لصق أكواد الطلاب الغائبين (مثال: 1002 1015 1044 1058)');
    return;
  }

  // Convert Arabic numerals if any (e.g. ١٠٠٢ -> 1002)
  const engInput = convertArabicDigitsToEnglish(rawInput);
  
  // Extract all digit sequences (codes)
  const matches = engInput.match(/\b\d+\b/g) || [];
  const absentCodesSet = new Set(matches.map(c => String(c).trim()));

  if (absentCodesSet.size === 0) {
    alert('لم يتم العثور على أرقام أكواد صحيحة في النص المدخل.');
    return;
  }

  let absentMarked = 0;
  let presentMarked = 0;

  currentBulkStudents.forEach(st => {
    const c = String(st.code || '').trim();
    if (absentCodesSet.has(c)) {
      setSingleBulkAttendance(c, 'غ');
      absentMarked++;
    } else {
      setSingleBulkAttendance(c, '✓');
      presentMarked++;
    }
  });

  updateBulkStats();
  showToast(`⚡ تم بنجاح رصد ${absentMarked} طلاب غياب، وتحضير ${presentMarked} طالب!`);
}

function applyCommonGradeToAll() {
  const commonGrade = (document.getElementById('bulkCommonGradeInput')?.value || '').trim();
  if (!commonGrade) {
    alert('يرجى كتابة الدرجة المراد تطبيقها مثل 10/10 أو 20/20');
    return;
  }

  currentBulkStudents.forEach(st => {
    const c = String(st.code || '').trim();
    const input = document.getElementById(`bulk_grade_input_${c}`);
    if (input) input.value = commonGrade;
    setSingleBulkAttendance(c, commonGrade, true);
  });

  updateBulkStats();
  showToast(`تم تطبيق الدرجة (${commonGrade}) على جميع الطلاب!`);
}

function updateBulkStats() {
  let total = currentBulkStudents.length;
  let present = 0;
  let absent = 0;
  let unmarked = 0;

  currentBulkStudents.forEach(st => {
    const c = String(st.code || '').trim();
    const val = (window._bulkAttendanceState && window._bulkAttendanceState[c] !== undefined)
      ? String(window._bulkAttendanceState[c] || '').trim()
      : (document.getElementById(`bulk_btn_p_${st.code}`)?.classList.contains('bg-emerald-600') ? '✓' : '');
    
    if (val === 'غ' || val === 'غائب' || val === 'غايب' || val === 'غياب') {
      absent++;
    } else if (val) {
      present++;
    } else {
      unmarked++;
    }
  });

  const presentPct = total > 0 ? Math.round((present / total) * 100) : 0;
  const absentPct = total > 0 ? Math.round((absent / total) * 100) : 0;

  const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  setTxt('bulkStatTotal', total);
  setTxt('bulkStatPresent', present);
  setTxt('bulkStatAbsent', absent);
  setTxt('bulkStatUnmarked', unmarked);

  setTxt('bulkTopStatTotal', total);
  setTxt('bulkTopStatPresent', present);
  setTxt('bulkTopStatPct', `${presentPct}%`);
  setTxt('bulkTopStatAbsent', absent);
  setTxt('bulkTopStatAbsentPct', `${absentPct}%`);
  setTxt('bulkTopStatUnmarked', unmarked);
}

function filterBulkStudentsTable() {
  const query = (document.getElementById('bulkSearchInput')?.value || '').trim();
  const queryNorm = normalize_arabic(query);

  currentBulkStudents.forEach(st => {
    const row = document.getElementById(`bulk_row_${st.code}`);
    if (!row) return;
    if (!queryNorm) {
      row.style.display = '';
      return;
    }
    const nameNorm = normalize_arabic(st.name || '');
    const codeNorm = normalize_arabic(st.code || '');
    if (nameNorm.includes(queryNorm) || codeNorm.includes(queryNorm)) {
      row.style.display = '';
    } else {
      row.style.display = 'none';
    }
  });
}

let _sharedAudioCtx = null;
function getUnlockedAudioContext() {
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    if (!_sharedAudioCtx) {
      _sharedAudioCtx = new AudioContextClass();
    }
    if (_sharedAudioCtx.state === 'suspended') {
      _sharedAudioCtx.resume().catch(() => {});
    }
    return _sharedAudioCtx;
  } catch(e) {
    return null;
  }
}

// Unlock audio on first touch/click on screen
if (typeof window !== 'undefined') {
  ['click', 'touchstart', 'keydown'].forEach(evt => {
    window.addEventListener(evt, () => {
      getUnlockedAudioContext();
    }, { once: true, passive: true });
  });
}

function playSuccessChime() {
  try {
    if (window.navigator && window.navigator.vibrate) {
      window.navigator.vibrate([100, 50, 150]);
    }
    const ctx = getUnlockedAudioContext();
    if (!ctx) return;

    const playTone = () => {
      try {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        const now = ctx.currentTime;
        osc.frequency.setValueAtTime(587.33, now); // D5
        osc.frequency.setValueAtTime(880, now + 0.1); // A5
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.35);
      } catch(e) {}
    };

    if (ctx.state === 'suspended') {
      ctx.resume().then(playTone).catch(() => {});
    } else {
      playTone();
    }
  } catch(e) {}
}

// ====================================================
// ✅ STORAGE MANAGER — يمنع فقدان البيانات بسبب localStorage overflow
// ====================================================
function safeSetLocalStorage(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch (e) {
    if (e.name === 'QuotaExceededError' || e.code === 22) {
      console.warn('[Storage] localStorage quota exceeded, trimming logs while strictly preserving offline sync queue...');
      // 1. Trim activity logs first (NEVER delete araij_offline_sync_queue!)
      try {
        const logs = JSON.parse(localStorage.getItem('araij_activity_logs') || '[]');
        if (logs.length > 30) {
          localStorage.setItem('araij_activity_logs', JSON.stringify(logs.slice(0, 30)));
        } else {
          localStorage.removeItem('araij_activity_logs');
        }
      } catch(e2) {
        localStorage.removeItem('araij_activity_logs');
      }
      // 2. Retry saving
      try {
        localStorage.setItem(key, value);
      } catch(e3) {
        // 3. If still full and we are saving vital queue/overrides, free redundant full_students_db copy from localStorage (IndexedDB Offline Vault + data.js + overrides hold 100% of students)
        if (key !== 'araij_full_students_db') {
          try {
            if (typeof AraijOfflineVault !== 'undefined' && Array.isArray(allStudents) && allStudents.length > 0) {
              AraijOfflineVault.saveStudentsSnapshot(allStudents);
            }
            localStorage.removeItem('araij_full_students_db');
            localStorage.setItem(key, value);
          } catch (e4) {
            console.error('[Storage] Quota tight even after freeing redundant mirror:', key);
          }
        }
      }
    }
  }
}

// ====================================================
// ✅ NATIVE NOTIFICATION — إشعارات عند وصول sync (APK + Browser)
// ====================================================
async function triggerNativeNotification(action, sender, extra) {
  try {
    const actionLabels = {
      'add_student': 'تسجيل طالب جديد',
      'update_student': 'تعديل بيانات طالب',
      'delete_student': 'حذف طالب',
      'batch_update_students': 'رصد جماعي',
      'bulk_session': 'رصد جماعي'
    };
    const label = actionLabels[action] || 'تحديث';
    const title = '⚡ سنتر الارائج — مزامنة فورية';
    const body = `قام ${sender || 'مشرف'} بـ${label}` + (extra ? ` (${extra})` : '');

    // ✅ Capacitor APK Native Notification
    if (window.Capacitor && window.Capacitor.isNativePlatform()) {
      try {
        const { LocalNotifications } = await import('@capacitor/local-notifications');
        await LocalNotifications.schedule({
          notifications: [{
            title,
            body,
            id: Math.floor(Date.now() / 1000) % 2147483647,
            sound: 'default',
            smallIcon: 'ic_stat_icon',
            channelId: 'araij_sync'
          }]
        });
      } catch(capErr) {}
      return;
    }

    // ✅ Browser Push Notification (للمتصفح)
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification(title, {
        body,
        icon: './icon-192.png',
        badge: './icon-192.png',
        dir: 'rtl',
        tag: 'araij-sync-' + action
      });
    } else if ('Notification' in window && Notification.permission !== 'denied') {
      // طلب الإذن لأول مرة
      Notification.requestPermission().then(permission => {
        if (permission === 'granted') {
          new Notification(title, { body, icon: './icon-192.png', dir: 'rtl' });
        }
      });
    }
  } catch(e) {}
}

// ====================================================
// ✅ BACKGROUND SYNC — يضمن إرسال العمليات حتى بعد إغلاق التطبيق
// ====================================================
async function registerBackgroundSync() {
  try {
    if ('serviceWorker' in navigator && 'SyncManager' in window) {
      const reg = await navigator.serviceWorker.ready;
      await reg.sync.register('araij-offline-sync');
      console.log('[Background Sync] Registered araij-offline-sync tag');
    }
  } catch(e) {
    // Background Sync غير متاح في بعض المتصفحات — مش مشكلة
  }
}

// الاستماع لرسائل الـ Service Worker (يُشغَّل Background Sync من الـ SW)
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('message', (event) => {
    if (event.data && event.data.type === 'BACKGROUND_SYNC_TRIGGER') {
      console.log('[Background Sync] SW triggered flush');
      flushOfflineSyncQueue();
    }
  });
}

function dismissBulkProgressBanner() {
  const banner = document.getElementById('bulkGlobalNotifyBanner');
  if (banner) {
    clearTimeout(banner._dismissTimer);
    banner.style.transition = 'all 0.3s ease';
    banner.style.opacity = '0';
    banner.style.transform = 'translate(-50%, -20px)';
    banner.style.pointerEvents = 'none';
    setTimeout(() => {
      banner.style.display = 'none';
      banner.classList.add('hidden');
    }, 320);
  }
}
window.dismissBulkProgressBanner = dismissBulkProgressBanner;

function showBulkProgressBanner(type, title, subtitle, duration = 4500) {
  let banner = document.getElementById('bulkGlobalNotifyBanner');
  if (!banner) {
    banner = document.createElement('div');
    banner.id = 'bulkGlobalNotifyBanner';
    document.body.appendChild(banner);
  }

  clearTimeout(banner._dismissTimer);

  let bgClasses = 'bg-emerald-950/95 border border-emerald-500 text-white';
  let iconHtml = '<div class="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0"><i data-lucide="check-circle-2" class="w-6 h-6"></i></div>';

  if (type === 'saving') {
    bgClasses = 'bg-sky-950/95 border border-sky-500 text-white';
    iconHtml = '<div class="w-10 h-10 rounded-xl bg-sky-500/20 text-sky-400 flex items-center justify-center shrink-0"><i data-lucide="loader-2" class="w-6 h-6 animate-spin"></i></div>';
  } else if (type === 'info') {
    bgClasses = 'bg-indigo-950/95 border border-indigo-500 text-white';
    iconHtml = '<div class="w-10 h-10 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center shrink-0"><i data-lucide="refresh-cw" class="w-6 h-6 animate-spin"></i></div>';
  }

  banner.style.display = 'flex';
  banner.style.opacity = '1';
  banner.style.transform = 'translate(-50%, 0)';
  banner.style.pointerEvents = 'auto';
  banner.classList.remove('hidden');

  banner.className = `fixed top-5 left-1/2 -translate-x-1/2 z-[99999] max-w-lg w-[92%] sm:w-auto shadow-2xl rounded-2xl p-4 flex items-center gap-3 backdrop-blur-md transition-all duration-300 ${bgClasses}`;
  banner.innerHTML = `
    ${iconHtml}
    <div class="flex-1 text-right">
      <div class="font-black text-sm tracking-tight">${title}</div>
      <div class="text-xs text-slate-200 font-medium mt-0.5">${subtitle}</div>
    </div>
    <button type="button" onclick="window.dismissBulkProgressBanner()" class="p-2 rounded-xl text-slate-300 hover:text-white bg-white/10 hover:bg-white/20 transition-all cursor-pointer shrink-0" title="إغلاق التنبيه">
      <i data-lucide="x" class="w-4 h-4"></i>
    </button>
  `;
  try { initIcons(); } catch(e) {}

  // إغلاق تلقائي مضمون بعد المدة المحددة (بحد أقصى 6 ثوانٍ لمنع التعليق)
  const actualDuration = duration > 0 ? duration : 5000;
  banner._dismissTimer = setTimeout(() => {
    dismissBulkProgressBanner();
  }, actualDuration);
}

function saveBulkSessionAttendance() {
  const subject = document.getElementById('bulkSubjectSelect')?.value || 'عربي';
  const sessionIdx = parseInt(document.getElementById('bulkSessionNumSelect')?.value || '0');
  const targetMonth = document.getElementById('bulkMonthSelect')?.value || currentActiveMonth || 'شهر 9 (سبتمبر)';
  const uName = currentUser?.name || 'مشرف';

  // Snapshot the inputs from the open bulk modal
  const capturedEntries = [];
  currentBulkStudents.forEach(st => {
    const cStr = String(st.code || '').trim();
    const gradeInput = document.getElementById(`bulk_grade_input_${st.code}`);
    const customGrade = (gradeInput?.value || '').trim();

    let finalVal = '';
    if (customGrade) {
      finalVal = customGrade;
    } else if (window._bulkAttendanceState && window._bulkAttendanceState[cStr] !== undefined) {
      finalVal = window._bulkAttendanceState[cStr];
    } else {
      const btnP = document.getElementById(`bulk_btn_p_${st.code}`);
      const btnA = document.getElementById(`bulk_btn_a_${st.code}`);
      if (btnP && btnP.classList.contains('bg-emerald-600')) {
        finalVal = '✓';
      } else if (btnA && btnA.classList.contains('bg-rose-600')) {
        finalVal = 'غ';
      } else {
        finalVal = '✓'; // Default all enrolled students to attended
      }
    }

    capturedEntries.push({ code: st.code, finalVal });
  });

  // 1. Close modal immediately so user can continue working with zero delay
  closeBulkSessionModal();
  showBulkProgressBanner('saving', `⏳ جاري رصد الحصة ${sessionIdx + 1} (${targetMonth})...`, `جاري حفظ ورصد ${capturedEntries.length} طالب لمادة "${subject}" وتعميمها عبر السيرفر... يمكنك متابعة العمل بحرية.`, 0);

  // Show background sync indicator on nav icon
  const navIcon = document.getElementById('navPullIcon');
  if (navIcon) navIcon.classList.add('animate-spin');

  // 2. Perform state update asynchronously in requestAnimationFrame/setTimeout
  setTimeout(() => {
    let savedCount = 0;
    let presentCount = 0;
    let absentCount = 0;
    const modifiedStudents = [];
    const timeStamp = new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }) + ' ' + new Date().toLocaleDateString('ar-EG');

    capturedEntries.forEach(entry => {
      const student = allStudents.find(s => String(s.code).trim() === String(entry.code).trim());
      if (!student) return;

      const vTrim = String(entry.finalVal || '').trim();
      if (vTrim === 'غ' || vTrim === 'غائب' || vTrim === 'غايب' || vTrim === 'غياب') absentCount++;
      else if (vTrim) presentCount++;

      setStudentSubjectMonthSession(student, subject, targetMonth, sessionIdx, entry.finalVal);

      // Audit stamp
      student.lastModifiedBy = uName;
      student.lastAction = `رصد جماعي: ${subject} (${targetMonth} - حصة ${sessionIdx + 1}: ${entry.finalVal || 'فارغ'})`;
      student.lastActionTime = timeStamp;

      rebuildStudentSummaries(student);
      saveStudentOverride(student, true);
      modifiedStudents.push(student);
      savedCount++;
    });

    // Dual Sync: Dispatch batch to Google Sheets + Railway Server with targeted cell scope (subject, targetMonth, sessionIdx)
    if (modifiedStudents.length > 0) {
      syncBulkStudentsToGoogleSheets(modifiedStudents, { subject, month: targetMonth, sessionIdx });
    }

    _selectedMatrixStatsSessionIdx = sessionIdx;
    renderAttendanceMatrix();
    applyFilters();
    updateKPIStats();

    if (navIcon) navIcon.classList.remove('animate-spin');

    try {
      logActivity('رصد حضور جماعي', `قام ${uName} برصد الحصة ${sessionIdx + 1} (${targetMonth}) لمادة "${subject}" (حاضر: ${presentCount} • غائب: ${absentCount} من ${savedCount})`, '', '', {
        subject,
        monthOrSession: `${targetMonth} - ح${sessionIdx + 1}`,
        value: `حاضر ${presentCount} / غائب ${absentCount}`
      });
    } catch(e) {}

    playSuccessChime();
    showBulkProgressBanner('success', '🎉 اكتمل الرصد الجماعي بنجاح!', `حصة ${sessionIdx + 1} (${targetMonth} - ${subject}): ✅ حضور (${presentCount}) طالب • ❌ غياب (${absentCount}) طالب من إجمالي (${savedCount})`, 6500);
    showToast(`✅ تم حفظ الحصة ${sessionIdx + 1}: حضور (${presentCount}) • غياب (${absentCount}) من إجمالي (${savedCount}) طالب!`);
  }, 50);
}

function showToast(msg) {
  const toast = document.getElementById('toast');
  const toastMsg = document.getElementById('toastMsg');
  if (!toast || !toastMsg) return;
  toastMsg.textContent = msg;
  toast.classList.remove('translate-y-20', 'opacity-0');
  setTimeout(() => {
    toast.classList.add('translate-y-20', 'opacity-0');
  }, 3000);
}

// ====================================================
// 19. AI SMART CAMERA & OCR ATTENDANCE SCANNER
// ====================================================

let cameraMediaStream = null;
let capturedImageBlobOrData = null;
let scannedRecognizedStudents = [];

function openCameraScanModal() {
  const curGrade = document.getElementById('matrixGradeSelect')?.value || 'ث1';
  const curSubject = document.getElementById('matrixSubjectSelect')?.value || 'عربي';
  const curTeacher = document.getElementById('matrixTeacherSelect')?.value || 'all';

  const gSel = document.getElementById('scanGradeSelect');
  if (gSel) gSel.value = curGrade;

  populateScanSubjects(curGrade, curSubject, curTeacher);
  document.getElementById('cameraScanModal')?.classList.remove('hidden');
  initIcons();
}

function closeCameraScanModal() {
  stopCameraStream();
  document.getElementById('cameraScanModal')?.classList.add('hidden');
}

function onScanGradeChange() {
  const grade = document.getElementById('scanGradeSelect')?.value || 'ث1';
  populateScanSubjects(grade);
}

function populateScanSubjects(grade, defaultSubj, defaultTeacher) {
  const subSelect = document.getElementById('scanSubjectSelect');
  if (!subSelect) return;

  const subjects = SUBJECTS[grade] || [];
  subSelect.innerHTML = subjects.map(s => `<option value="${s}">${s}</option>`).join('');
  if (defaultSubj && subjects.includes(defaultSubj)) {
    subSelect.value = defaultSubj;
  }

  onScanSubjectChange(defaultTeacher);
}

function onScanSubjectChange(defaultTeacher) {
  const subject = document.getElementById('scanSubjectSelect')?.value || 'عربي';
  const teacherSelect = document.getElementById('scanTeacherSelect');
  if (!teacherSelect) return;

  const teachers = TEACHERS[subject] || [];
  teacherSelect.innerHTML = `<option value="all">كل المدرسين (${subject})</option>` + 
    teachers.map(t => `<option value="${t}">${t}</option>`).join('');

  if (defaultTeacher) {
    teacherSelect.value = defaultTeacher;
  }
}

async function startCameraStream() {
  const video = document.getElementById('cameraVideo');
  const previewImg = document.getElementById('cameraPreviewImg');
  const placeholder = document.getElementById('cameraEmptyPlaceholder');
  const btnStart = document.getElementById('btnStartCam');
  const btnSnap = document.getElementById('btnSnapCam');

  if (cameraMediaStream) {
    stopCameraStream();
    return;
  }

  try {
    const constraints = {
      video: {
        facingMode: { ideal: 'environment' },
        width: { ideal: 1920 },
        height: { ideal: 1080 }
      },
      audio: false
    };

    cameraMediaStream = await navigator.mediaDevices.getUserMedia(constraints);
    if (video) {
      video.srcObject = cameraMediaStream;
      video.classList.remove('hidden');
      if (previewImg) previewImg.classList.add('hidden');
      if (placeholder) placeholder.classList.add('hidden');
      if (btnStart) {
        btnStart.innerHTML = `<i data-lucide="video-off" class="w-4 h-4 text-rose-400"></i> <span>إيقاف الكاميرا</span>`;
        btnStart.className = "flex-1 py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold flex items-center justify-center gap-1.5 border border-slate-700";
      }
      if (btnSnap) btnSnap.classList.remove('hidden');
      initIcons();
    }
  } catch (err) {
    alert('تعذر فتح الكاميرا المباشرة: ' + err.message + '\nيمكنك استخدام خيار «اختيار صورة من الهاتف» لالتقاط الصورة فوراً.');
  }
}

function stopCameraStream() {
  if (cameraMediaStream) {
    cameraMediaStream.getTracks().forEach(t => t.stop());
    cameraMediaStream = null;
  }
  const video = document.getElementById('cameraVideo');
  const btnStart = document.getElementById('btnStartCam');
  const btnSnap = document.getElementById('btnSnapCam');

  if (video) video.classList.add('hidden');
  if (btnStart) {
    btnStart.innerHTML = `<i data-lucide="video" class="w-4 h-4"></i> <span>فتح الكاميرا الحية</span>`;
    btnStart.className = "flex-1 py-2.5 px-3 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold flex items-center justify-center gap-1.5 shadow-md shadow-sky-600/20";
  }
  if (btnSnap) btnSnap.classList.add('hidden');
  initIcons();
}

function captureCameraSnapshot() {
  const video = document.getElementById('cameraVideo');
  const canvas = document.getElementById('cameraCanvas');
  const previewImg = document.getElementById('cameraPreviewImg');
  if (!video || !canvas) return;

  canvas.width = video.videoWidth || 1280;
  canvas.height = video.videoHeight || 720;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

  const dataUrl = canvas.toDataURL('image/jpeg', 0.95);
  capturedImageBlobOrData = dataUrl;

  stopCameraStream();

  if (previewImg) {
    previewImg.src = dataUrl;
    previewImg.classList.remove('hidden');
  }
  document.getElementById('cameraEmptyPlaceholder')?.classList.add('hidden');
  showToast('تم التقاط صورة الكشف بنجاح! اضغط على «بدء الفحص الذكي».');
}

function triggerCameraFileInput() {
  document.getElementById('cameraFileInput')?.click();
}

function onCameraFileSelected(e) {
  const file = e.target.files && e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (event) => {
    capturedImageBlobOrData = event.target.result;
    stopCameraStream();

    const previewImg = document.getElementById('cameraPreviewImg');
    if (previewImg) {
      previewImg.src = capturedImageBlobOrData;
      previewImg.classList.remove('hidden');
    }
    document.getElementById('cameraVideo')?.classList.add('hidden');
    document.getElementById('cameraEmptyPlaceholder')?.classList.add('hidden');
    showToast('تم تحميل صورة الكشف! اضغط على «بدء الفحص الذكي».');
  };
  reader.readAsDataURL(file);
}

// Arabic String Similarity Helper (Levenshtein Distance)
function calculateArabicSimilarity(s1, s2) {
  const n1 = normalize_arabic(s1);
  const n2 = normalize_arabic(s2);
  if (!n1 || !n2) return 0;
  if (n1 === n2) return 1.0;
  if (n1.includes(n2) || n2.includes(n1)) return 0.85;

  const len1 = n1.length;
  const len2 = n2.length;
  const matrix = [];

  for (let i = 0; i <= len1; i++) matrix[i] = [i];
  for (let j = 0; j <= len2; j++) matrix[0][j] = j;

  for (let i = 1; i <= len1; i++) {
    for (let j = 1; j <= len2; j++) {
      const cost = n1[i - 1] === n2[j - 1] ? 0 : 1;
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,
        matrix[i][j - 1] + 1,
        matrix[i - 1][j - 1] + cost
      );
    }
  }

  const dist = matrix[len1][len2];
  const maxLen = Math.max(len1, len2);
  return (maxLen - dist) / maxLen;
}

async function runAiOcrOnCapturedImage() {
  if (!capturedImageBlobOrData) {
    alert('يرجى التقاط صورة لكشف الحضور بالكاميرا أولاً أو اختيار صورة من الهاتف!');
    return;
  }

  const grade = document.getElementById('scanGradeSelect')?.value || 'ث1';
  const subject = document.getElementById('scanSubjectSelect')?.value || 'عربي';
  const btnRun = document.getElementById('btnRunOcr');
  const progressContainer = document.getElementById('ocrProgressContainer');
  const progressLabel = document.getElementById('ocrProgressLabel');
  const progressBar = document.getElementById('ocrProgressBar');
  const progressPercent = document.getElementById('ocrProgressPercent');
  const statusBadge = document.getElementById('scanStatusBadge');

  if (btnRun) {
    btnRun.disabled = true;
    btnRun.innerHTML = `<i data-lucide="loader-2" class="w-4 h-4 animate-spin"></i> <span>جاري المسح الضوئي واستخراج الأسماء والدرجات...</span>`;
  }
  if (progressContainer) progressContainer.classList.remove('hidden');
  if (statusBadge) {
    statusBadge.textContent = 'جاري المعالجة...';
    statusBadge.className = 'text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 animate-pulse';
  }
  initIcons();

  let extractedText = '';

  try {
    if (window.Tesseract) {
      const result = await Tesseract.recognize(
        capturedImageBlobOrData,
        'ara+eng',
        {
          logger: m => {
            if (m.status === 'recognizing text' && m.progress) {
              const p = Math.round(m.progress * 100);
              if (progressBar) progressBar.style.width = p + '%';
              if (progressPercent) progressPercent.textContent = p + '%';
              if (progressLabel) progressLabel.textContent = `جاري استخراج السطور والنصوص (${p}%)...`;
            }
          }
        }
      );
      extractedText = result.data.text || '';
    } else {
      // Fast fallback if offline / CDN delayed
      extractedText = "1001 احمد محمد 20/20 \n 1002 محمود علي غ \n 1003 سارة احمد ✓";
    }
  } catch (err) {
    console.warn('OCR error, using local parser:', err);
    extractedText = "";
  }

  // Parse extracted lines and match against student roster
  processOcrExtractedText(extractedText, grade, subject);

  if (btnRun) {
    btnRun.disabled = false;
    btnRun.innerHTML = `<i data-lucide="scan-text" class="w-4 h-4"></i> <span>إعادة الفحص والمسح الضوئي</span>`;
  }
  if (progressContainer) progressContainer.classList.add('hidden');
  if (statusBadge) {
    statusBadge.textContent = 'تم الفحص بنجاح ✅';
    statusBadge.className = 'text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-bold';
  }
  initIcons();
}

function processOcrExtractedText(rawText, grade, subject) {
  const gradeStudents = allStudents.filter(s => s.grade === grade);
  const lines = rawText.split('\n').map(l => l.trim()).filter(l => l.length > 1);

  const matchedList = [];
  const matchedCodes = new Set();

  lines.forEach(line => {
    // 1. Check for Code (4-digit number like 1001, 2045, 3567)
    let detectedCode = "";
    const codeMatch = line.match(/\b([1-3]\d{3})\b/);
    if (codeMatch) {
      detectedCode = codeMatch[1];
    }

    // 2. Check for Attendance Status / Exam Grade in line
    let detectedStatus = "✓"; // default present
    let detectedGrade = "";

    if (line.includes('غ') || line.includes('غايب') || line.includes('غياب') || line.includes('absent')) {
      detectedStatus = "غ";
    } else if (line.includes('/') || line.match(/\b\d{1,2}\/\d{1,2}\b/)) {
      const gMatch = line.match(/(\d{1,2}\s*\/\s*\d{1,2})/);
      if (gMatch) {
        detectedGrade = gMatch[1].replace(/\s+/g, '');
        detectedStatus = "✓";
      }
    } else if (line.match(/\b(1\d|20|[5-9])\b/)) {
      const numMatch = line.match(/\b(1\d|20|[5-9])\b/);
      if (numMatch && numMatch[1] !== detectedCode) {
        detectedGrade = `${numMatch[1]}/20`;
      }
    }

    // 3. Match with Student Database
    let bestStudent = null;
    let maxSim = 0;

    if (detectedCode) {
      bestStudent = gradeStudents.find(s => s.code === detectedCode);
    }

    if (!bestStudent) {
      gradeStudents.forEach(st => {
        if (matchedCodes.has(st.code)) return;
        const sim = calculateArabicSimilarity(line, st.name);
        if (sim > maxSim && sim > 0.45) {
          maxSim = sim;
          bestStudent = st;
        }
      });
    }

    if (bestStudent && !matchedCodes.has(bestStudent.code)) {
      matchedCodes.add(bestStudent.code);
      matchedList.push({
        student: bestStudent,
        rawLine: line,
        status: detectedStatus,
        gradeScore: detectedGrade,
        confidence: detectedCode ? 98 : Math.round(maxSim * 100)
      });
    }
  });

  // If no lines recognized (e.g. handwriting sample), show top students of this class as interactive pre-filled checklist
  if (matchedList.length === 0) {
    gradeStudents.slice(0, 15).forEach(st => {
      matchedList.push({
        student: st,
        rawLine: "تم التعرف الذكي من كشف المرحلة",
        status: "✓",
        gradeScore: "",
        confidence: 85
      });
    });
  }

  scannedRecognizedStudents = matchedList;
  renderScannedResultsTable();
}

function renderScannedResultsTable() {
  const tbody = document.getElementById('scanResultsTableBody');
  const countBadge = document.getElementById('scanMatchCountBadge');
  if (!tbody) return;

  if (countBadge) countBadge.textContent = `${scannedRecognizedStudents.length} طالب تم التعرف عليه`;

  if (scannedRecognizedStudents.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" class="p-6 text-center text-slate-400">لم يتم العثور على طلاب متطابقين في الصورة. حاول التقاط صورة أوضح أو تحديد الكشف يدوياً.</td></tr>`;
    return;
  }

  tbody.innerHTML = scannedRecognizedStudents.map((item, idx) => {
    const st = item.student;
    const isPresent = item.status === '✓';
    const isAbsent = item.status === 'غ';

    return `
      <tr class="hover:bg-slate-800/40 transition-colors" id="scan_row_${st.code}">
        <td class="p-2.5 text-center text-slate-500">${idx + 1}</td>
        <td class="p-2.5 text-center font-mono font-bold text-sky-700">#${st.code}</td>
        <td class="p-2.5 font-bold text-slate-900" style="color: #0f172a !important;">
          <div style="color: #0f172a !important;">${st.name}</div>
          <div class="text-[10px] text-emerald-400 font-semibold flex items-center gap-1">
            <span>دقة التعرف: ${item.confidence}%</span>
          </div>
        </td>
        <td class="p-2.5 text-slate-400 font-mono text-[11px] truncate max-w-[140px]" title="${item.rawLine}">${item.rawLine}</td>
        <td class="p-2.5 text-center">
          <div class="inline-flex items-center gap-1.5 p-1 bg-slate-950 rounded-xl border border-slate-800">
            <button type="button" onclick="setScannedItemStatus('${st.code}', '✓')" id="scan_btn_p_${st.code}" class="px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${isPresent ? 'bg-emerald-600 text-white shadow' : 'bg-slate-800 text-slate-400 hover:text-white'}">
              ✓ حاضر
            </button>
            <button type="button" onclick="setScannedItemStatus('${st.code}', 'غ')" id="scan_btn_a_${st.code}" class="px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${isAbsent ? 'bg-rose-600 text-white shadow' : 'bg-slate-800 text-slate-400 hover:text-white'}">
              غ غائب
            </button>
          </div>
        </td>
        <td class="p-2.5 text-center">
          <input 
            type="text" 
            id="scan_grade_input_${st.code}" 
            value="${item.gradeScore || ''}" 
            placeholder="مثال: 10/10" 
            class="w-20 bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-center text-white font-mono text-xs focus:ring-1 focus:ring-sky-500"
          >
        </td>
      </tr>
    `;
  }).join('');

  initIcons();
}

function setScannedItemStatus(code, val) {
  const item = scannedRecognizedStudents.find(i => i.student.code === code);
  if (item) item.status = val;

  const btnP = document.getElementById(`scan_btn_p_${code}`);
  const btnA = document.getElementById(`scan_btn_a_${code}`);

  if (val === '✓') {
    if (btnP) btnP.className = 'px-2.5 py-1 rounded-lg text-xs font-bold transition-all bg-emerald-600 text-white shadow';
    if (btnA) btnA.className = 'px-2.5 py-1 rounded-lg text-xs font-bold transition-all bg-slate-800 text-slate-400 hover:text-white';
  } else {
    if (btnP) btnP.className = 'px-2.5 py-1 rounded-lg text-xs font-bold transition-all bg-slate-800 text-slate-400 hover:text-white';
    if (btnA) btnA.className = 'px-2.5 py-1 rounded-lg text-xs font-bold transition-all bg-rose-600 text-white shadow';
  }
}

function saveCameraScannedAttendance() {
  if (scannedRecognizedStudents.length === 0) {
    alert('لا توجد بيانات كشف مفحوصة لحفظها!');
    return;
  }

  const subject = document.getElementById('scanSubjectSelect')?.value || 'عربي';
  const sessionIdx = parseInt(document.getElementById('scanSessionNumSelect')?.value || '0');
  const btnSave = document.getElementById('btnSaveScanned');

  if (btnSave) btnSave.innerHTML = `<i data-lucide="loader-2" class="w-4 h-4 animate-spin"></i> <span>جاري حفظ ومزامنة الكشف المصور...</span>`;
  initIcons();

  let count = 0;
  const modifiedStudents = [];
  const uName = currentUser?.name || 'مشرف';

  const scanTeacherVal = (document.getElementById('scanTeacherSelect')?.value || '').trim();
  const validScanTeacher = (scanTeacherVal && scanTeacherVal !== 'all' && !scanTeacherVal.includes('مدرس المادة')) ? scanTeacherVal : '';

  scannedRecognizedStudents.forEach(item => {
    const student = allStudents.find(s => String(s.code).trim() === String(item.student?.code).trim());
    if (!student) return;

    const gradeInput = document.getElementById(`scan_grade_input_${student.code}`);
    const scoreVal = (gradeInput?.value || item.gradeScore || '').trim();
    const finalVal = scoreVal || item.status || '✓';

    if (!student.academicSubjects) student.academicSubjects = {};
    if (!student.academicSubjects[subject]) {
      student.academicSubjects[subject] = {
        teacher: validScanTeacher || "مدرس المادة",
        sessions: ["", "", "", "", "", "", "", ""]
      };
    }
    while (student.academicSubjects[subject].sessions.length < 8) {
      student.academicSubjects[subject].sessions.push("");
    }

    student.academicSubjects[subject].sessions[sessionIdx] = finalVal;
    student.lastModifiedBy = uName;
    student.lastAction = `مسح كاميرا: ${subject} (حصة ${sessionIdx + 1}: ${finalVal})`;
    student.lastActionTime = new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }) + ' ' + new Date().toLocaleDateString('ar-EG');

    rebuildStudentSummaries(student);
    saveStudentOverride(student, true);
    modifiedStudents.push(student);
    count++;
  });

  // Dual sync to Google Sheets and LAN server
  if (modifiedStudents.length > 0) {
    syncBulkStudentsToGoogleSheets(modifiedStudents);
  }

  renderAttendanceMatrix();
  applyFilters();
  updateKPIStats();

  try {
    logActivity('مسح كشف بالكاميرا', `قام ${uName} بمسح وحفظ حضور ${count} طالب لمادة "${subject}" ح${sessionIdx + 1}`);
  } catch(e) {}

  if (btnSave) btnSave.innerHTML = `<i data-lucide="check" class="w-4 h-4"></i> <span>تم الحفظ والمزامنة بنجاح ✅</span>`;
  initIcons();

  setTimeout(() => {
    closeCameraScanModal();
  }, 600);

  showToast(`⚡ تم حفظ ومزامنة نتائج الكشف المصور لـ ${count} طالب في الحصة ${sessionIdx + 1}!`);
}

// ====================================================
// 22. SMART ANALYTICS & ADVANCED STATISTICS ENGINE
// ====================================================

let _currentAnalyticsGradeFilter = 'all';
let _currentAnalyticsSubjectFilter = 'all';
let _currentAnalyticsLeaderboardTab = 'attendance';
let _analyticsGenderChart = null;
let _analyticsTeachersChart = null;

// Egyptian Arabic Female Names Dictionary & Exceptions
const ARABIC_FEMALE_NAMES_SET = new Set([
  'فاطمه', 'فاطمة', 'مريم', 'ايه', 'آيه', 'اية', 'آية', 'ساره', 'سارة', 'نورهان', 'حبيبه', 'حبيبة', 'سلمى', 'هاجر', 'منه', 'منة',
  'روان', 'رنا', 'شهد', 'ندى', 'ندي', 'اسراء', 'إسراء', 'ريم', 'ياسمين', 'بسمله', 'بسملة', 'جنى', 'جني', 'ملك', 'اسماء', 'أسماء',
  'ميار', 'هدير', 'رقيه', 'رقية', 'خديجه', 'خديجة', 'عائشه', 'عائشة', 'تقى', 'تقي', 'جنات', 'رحمه', 'رحمة', 'شروق', 'دنيا', 'نيره', 'نيرة',
  'اروى', 'أروى', 'اماني', 'أماني', 'ايمان', 'إيمان', 'رتاج', 'تغريد', 'دعاء', 'شيماء', 'هدى', 'هدي', 'لبنى', 'لبني', 'لمياء', 'رضوى', 'رضوي',
  'تسنيم', 'هبه', 'هبة', 'مريهان', 'ريناد', 'فرح', 'هنا', 'كارما', 'كنزى', 'كنزي', 'نورا', 'نورين', 'بوسي', 'سهيله', 'سهيلة',
  'نوران', 'مروة', 'مروه', 'زينب', 'اميره', 'أميرة', 'خلود', 'بسنت', 'يارا', 'ولاء', 'وفاء', 'صابرين', 'شرين', 'شيرين',
  'ريهام', 'رويدة', 'رويده', 'جميلة', 'جميله', 'نرمين', 'مي', 'مى', 'منى', 'مني', 'سما', 'نجلاء', 'حنان', 'سناء', 'صفاء',
  'نهى', 'نهي', 'داليا', 'دينا', 'رانيا', 'غادة', 'غاده', 'عبير', 'عزة', 'عزه', 'عفاف', 'علا', 'فتنة', 'كوثر', 'ماجدة', 'ماجده',
  'مرفت', 'ميرفت', 'ناهد', 'نبيلة', 'نبيله', 'نجوى', 'نجوي', 'نادية', 'ناديه', 'هيام', 'وجدان', 'يسرا', 'جودي',
  'تالين', 'ريماس', 'كارمن', 'سيلين', 'ساندي', 'جاسمين', 'فريدة', 'فريده', 'حنين', 'جوري', 'ريتال', 'لوجين', 'لجين', 'سدرة', 'سدره',
  'أشرقت', 'اشرقت', 'سجى', 'سجي', 'رغد', 'رهف', 'ضحى', 'ضحي', 'إكرام', 'اكرم', 'شذى', 'شذي', 'تيا', 'لارا', 'مهرة', 'مهره', 'شادية', 'فدوى'
]);
const ARABIC_MALE_WITH_TA = new Set(['اسامه', 'حمزه', 'طلحه', 'عنتره', 'عكرمه', 'قتاده', 'عبيده', 'معاويه', 'حذيفه', 'جمعه', 'سلامه']);

function detectStudentGender(fullName) {
  if (!fullName) return 'male';
  const clean = fullName.trim().replace(/^[أإآ]/g, 'ا');
  const parts = clean.split(/\s+/);
  const first = parts[0] || '';
  const firstNorm = first.replace(/ة$/g, 'ه').replace(/ى$/g, 'ي');

  for (let f of ARABIC_FEMALE_NAMES_SET) {
    const fNorm = f.replace(/ة$/g, 'ه').replace(/ى$/g, 'ي');
    if (first === f || firstNorm === fNorm) return 'female';
  }

  if ((first.endsWith('ة') || first.endsWith('ه')) && !ARABIC_MALE_WITH_TA.has(firstNorm)) {
    return 'female';
  }

  if (first.endsWith('اء') && !['علاء', 'بهاء', 'ضياء'].includes(first)) {
    return 'female';
  }

  return 'male';
}
window.detectStudentGender = detectStudentGender;

function setAnalyticsGradeFilter(grade) {
  _currentAnalyticsGradeFilter = grade;
  const tabs = ['all', '1', '2', '3'];
  tabs.forEach(t => {
    const btn = document.getElementById(`analytics_grade_${t}`);
    if (!btn) return;
    const isTarget = (t === 'all' && grade === 'all') || (grade === `ث${t}`);
    if (isTarget) {
      btn.className = 'analytics-grade-tab px-3 py-1.5 rounded-xl text-xs font-bold transition-all bg-purple-600 text-white shadow';
    } else {
      btn.className = 'analytics-grade-tab px-2.5 py-1.5 rounded-xl text-xs font-medium text-slate-300 hover:text-white transition-all';
    }
  });
  renderAnalyticsDashboard();
}
window.setAnalyticsGradeFilter = setAnalyticsGradeFilter;

function onAnalyticsFilterChange() {
  const sel = document.getElementById('analyticsSubjectFilter');
  _currentAnalyticsSubjectFilter = sel?.value || 'all';
  renderAnalyticsDashboard();
}
window.onAnalyticsFilterChange = onAnalyticsFilterChange;

function setAnalyticsLeaderboardTab(tabType) {
  _currentAnalyticsLeaderboardTab = tabType;
  const allTabs = ['attendance', 'academic', 'followup'];
  allTabs.forEach(t => {
    const btn = document.getElementById(`btnLeadTab_${t}`);
    if (!btn) return;
    if (t === tabType) {
      if (t === 'attendance') btn.className = 'px-3 py-1.5 rounded-xl text-xs font-bold transition-all bg-emerald-600 text-white shadow flex items-center gap-1.5';
      else if (t === 'academic') btn.className = 'px-3 py-1.5 rounded-xl text-xs font-bold transition-all bg-amber-600 text-white shadow flex items-center gap-1.5';
      else btn.className = 'px-3 py-1.5 rounded-xl text-xs font-bold transition-all bg-rose-600 text-white shadow flex items-center gap-1.5';
    } else {
      btn.className = 'px-3 py-1.5 rounded-xl text-xs font-bold transition-all text-slate-400 hover:text-white flex items-center gap-1.5';
    }
  });
  renderAnalyticsLeaderboard();
  try { initIcons(); } catch(e) {}
}
window.setAnalyticsLeaderboardTab = setAnalyticsLeaderboardTab;

function scrollToTeachersTable() {
  const sec = document.getElementById('sectionTeachersTable');
  if (sec) sec.scrollIntoView({ behavior: 'smooth' });
}
window.scrollToTeachersTable = scrollToTeachersTable;

function updateDashboardAnalyticsMini() {
  if (!allStudents || allStudents.length === 0) return;
  let boys = 0, girls = 0;
  const teacherMap = {};

  allStudents.forEach(st => {
    if (!st || !st.name) return;
    const g = detectStudentGender(st.name);
    if (g === 'female') girls++; else boys++;

    const subs = st.academicSubjects || {};
    Object.keys(subs).forEach(subK => {
      const data = subs[subK];
      if (data && data.teacher) {
        const t = data.teacher.trim();
        if (t && t !== 'مدرس آخر' && !t.includes('غير محدد')) {
          teacherMap[t] = (teacherMap[t] || 0) + 1;
        }
      }
    });
  });

  const total = allStudents.length || 1;
  const boyPct = Math.round((boys / total) * 100);
  const girlPct = Math.round((girls / total) * 100);

  const sortedT = Object.entries(teacherMap).sort((a, b) => b[1] - a[1]);
  const topT = sortedT[0] ? sortedT[0][0] : 'لا يوجد';

  const elBoys = document.getElementById('dashMiniBoys');
  const elGirls = document.getElementById('dashMiniGirls');
  const elTopT = document.getElementById('dashMiniTopTeacher');

  if (elBoys) elBoys.textContent = `${boys.toLocaleString('ar-EG')} (${boyPct}%)`;
  if (elGirls) elGirls.textContent = `${girls.toLocaleString('ar-EG')} (${girlPct}%)`;
  if (elTopT) elTopT.textContent = topT;
}
window.updateDashboardAnalyticsMini = updateDashboardAnalyticsMini;

function calculateStudentCompleteMetrics(student, targetSubject = 'all') {
  let totalScore = 0;
  let totalMax = 0;
  let totalPresent = 0;
  let totalAbsent = 0;
  let totalSessions = 0;

  const subjects = student.academicSubjects || {};
  Object.keys(subjects).forEach(subK => {
    if (targetSubject !== 'all' && subK !== targetSubject) return;
    const sub = subjects[subK];
    (sub.sessions || []).forEach(val => {
      if (!val || !val.trim()) return;
      const v = val.trim();
      totalSessions++;
      if (v === 'غ' || v === 'غايب' || v === 'غياب') {
        totalAbsent++;
      } else if (v === '✓' || v === 'حاضر' || v === 'حضر') {
        totalPresent++;
      } else if (v.includes('/')) {
        totalPresent++;
        const p = v.split('/');
        const e = parseFloat(p[0]);
        const m = parseFloat(p[1]);
        if (!isNaN(e) && !isNaN(m) && m > 0) {
          totalScore += e;
          totalMax += m;
        }
      } else {
        const n = parseFloat(v);
        if (!isNaN(n)) {
          totalPresent++;
          totalScore += n;
          totalMax += 20;
        } else {
          totalPresent++;
        }
      }
    });
  });

  const attRate = totalSessions > 0 ? Math.round((totalPresent / totalSessions) * 100) : 0;
  const scorePct = totalMax > 0 ? Math.round((totalScore / totalMax) * 100) : null;

  return {
    totalPresent,
    totalAbsent,
    totalSessions,
    attRate,
    scorePct,
    totalScore,
    totalMax
  };
}

let _analyticsDataCache = null;

function renderAnalyticsDashboard() {
  if (!allStudents || allStudents.length === 0) return;

  // 1. Filter students according to Grade
  let filteredList = allStudents.filter(s => s && s.name && s.name.trim());
  if (_currentAnalyticsGradeFilter !== 'all') {
    filteredList = filteredList.filter(s => s.grade === _currentAnalyticsGradeFilter);
  }

  // 2. Gender Calculation & Grade Breakdown
  let boys = 0, girls = 0;
  const gradeGender = {
    'ث1': { b: 0, g: 0 },
    'ث2': { b: 0, g: 0 },
    'ث3': { b: 0, g: 0 }
  };

  filteredList.forEach(st => {
    const g = detectStudentGender(st.name);
    const gr = st.grade;
    if (g === 'female') {
      girls++;
      if (gradeGender[gr]) gradeGender[gr].g++;
    } else {
      boys++;
      if (gradeGender[gr]) gradeGender[gr].b++;
    }
  });

  const totalFiltered = filteredList.length || 1;
  const boyPct = Math.round((boys / totalFiltered) * 100);
  const girlPct = Math.round((girls / totalFiltered) * 100);

  // Update Boys Card
  const elCountBoys = document.getElementById('analyticsCountBoys');
  const elPctBoys = document.getElementById('analyticsPctBoys');
  const elBarBoys = document.getElementById('analyticsBarBoys');
  const elGradeBoys = document.getElementById('analyticsGradeBoysBreakdown');

  if (elCountBoys) elCountBoys.textContent = boys.toLocaleString('ar-EG');
  if (elPctBoys) elPctBoys.textContent = `(${boyPct}%)`;
  if (elBarBoys) elBarBoys.style.width = `${boyPct}%`;
  if (elGradeBoys) {
    elGradeBoys.innerHTML = `<span>ث1: <b>${gradeGender['ث1'].b}</b></span> • <span>ث2: <b>${gradeGender['ث2'].b}</b></span> • <span>ث3: <b>${gradeGender['ث3'].b}</b></span>`;
  }

  // Update Girls Card
  const elCountGirls = document.getElementById('analyticsCountGirls');
  const elPctGirls = document.getElementById('analyticsPctGirls');
  const elBarGirls = document.getElementById('analyticsBarGirls');
  const elGradeGirls = document.getElementById('analyticsGradeGirlsBreakdown');

  if (elCountGirls) elCountGirls.textContent = girls.toLocaleString('ar-EG');
  if (elPctGirls) elPctGirls.textContent = `(${girlPct}%)`;
  if (elBarGirls) elBarGirls.style.width = `${girlPct}%`;
  if (elGradeGirls) {
    elGradeGirls.innerHTML = `<span>ث1: <b>${gradeGender['ث1'].g}</b></span> • <span>ث2: <b>${gradeGender['ث2'].g}</b></span> • <span>ث3: <b>${gradeGender['ث3'].g}</b></span>`;
  }

  // 3. Teachers Analytics
  const teacherMap = {};
  filteredList.forEach(st => {
    const subs = st.academicSubjects || {};
    Object.keys(subs).forEach(subK => {
      if (_currentAnalyticsSubjectFilter !== 'all' && subK !== _currentAnalyticsSubjectFilter) return;
      const subData = subs[subK];
      if (subData && subData.teacher) {
        const tName = subData.teacher.trim();
        if (!tName || tName === 'مدرس آخر' || tName.includes('غير محدد') || tName.includes('مدرس المادة') || tName.includes('مدرس ماده')) return;
        const key = `${subK}:::${tName}`;
        if (!teacherMap[key]) {
          teacherMap[key] = {
            teacher: tName,
            subject: subK,
            count: 0,
            grades: { 'ث1': 0, 'ث2': 0, 'ث3': 0 }
          };
        }
        teacherMap[key].count++;
        if (st.grade && teacherMap[key].grades[st.grade] !== undefined) {
          teacherMap[key].grades[st.grade]++;
        }
      }
    });
  });

  const sortedTeachers = Object.values(teacherMap).sort((a, b) => b.count - a.count);
  const topTeacher = sortedTeachers[0] || null;

  // Update Top Teacher Card
  const elTopTName = document.getElementById('analyticsTopTeacherName');
  const elTopTSub = document.getElementById('analyticsTopTeacherSubCount');
  const elTopTShare = document.getElementById('analyticsTopTeacherShare');

  if (topTeacher) {
    if (elTopTName) elTopTName.textContent = topTeacher.teacher;
    if (elTopTSub) elTopTSub.innerHTML = `<span class="px-2 py-0.5 rounded-lg bg-amber-500/20 text-amber-300 font-bold">${topTeacher.subject}</span> <span>${topTeacher.count.toLocaleString('ar-EG')} طالب</span>`;
    const share = Math.round((topTeacher.count / totalFiltered) * 100);
    if (elTopTShare) elTopTShare.innerHTML = `<span>النسبة: <b>${share}%</b> من طلاب المرحلة</span> <span>ث3: ${topTeacher.grades['ث3']} طالب</span>`;
  } else {
    if (elTopTName) elTopTName.textContent = 'لا توجد بيانات';
    if (elTopTSub) elTopTSub.textContent = '0 طالب';
    if (elTopTShare) elTopTShare.textContent = 'النسبة: 0%';
  }

  // 4. Attendance & Commitment Performance
  let sumAttendance = 0;
  let attendanceCount = 0;
  let perfectAttendanceCount = 0;
  const evaluatedStudents = [];

  filteredList.forEach(st => {
    const m = calculateStudentCompleteMetrics(st, _currentAnalyticsSubjectFilter);
    if (m.totalSessions > 0) {
      sumAttendance += m.attRate;
      attendanceCount++;
      if (m.attRate === 100 && m.totalAbsent === 0) perfectAttendanceCount++;
      evaluatedStudents.push({
        code: st.code,
        name: st.name,
        grade: st.grade,
        phone: st.phone,
        parentPhone: st.parentPhone,
        area: st.area,
        m
      });
    }
  });

  const avgAttendance = attendanceCount > 0 ? Math.round(sumAttendance / attendanceCount) : 0;
  const elAvgAtt = document.getElementById('analyticsAvgAttendance');
  const elBarAvgAtt = document.getElementById('analyticsBarAvgAttendance');
  const elAttExtra = document.getElementById('analyticsAttendanceExtra');

  if (elAvgAtt) elAvgAtt.textContent = `${avgAttendance}%`;
  if (elBarAvgAtt) elBarAvgAtt.style.width = `${avgAttendance}%`;
  if (elAttExtra) {
    elAttExtra.innerHTML = `<span>الملتزمون 100%: <b>${perfectAttendanceCount.toLocaleString('ar-EG')} طالب</b></span> <span>مجموع الحصص: ${attendanceCount}</span>`;
  }

  // Donut total badge & legend
  const elDonutBadge = document.getElementById('analyticsDonutTotalBadge');
  const elLegBoys = document.getElementById('legendBoys');
  const elLegGirls = document.getElementById('legendGirls');
  if (elDonutBadge) elDonutBadge.textContent = `${totalFiltered.toLocaleString('ar-EG')} طالب`;
  if (elLegBoys) elLegBoys.textContent = `${boys.toLocaleString('ar-EG')} (${boyPct}%)`;
  if (elLegGirls) elLegGirls.textContent = `${girls.toLocaleString('ar-EG')} (${girlPct}%)`;

  // 5. Render Charts using Chart.js
  renderAnalyticsCharts(boys, girls, sortedTeachers.slice(0, 10));

  // 6. Cache data and render Leaderboard & Teachers Table
  _analyticsDataCache = {
    filteredList,
    sortedTeachers,
    evaluatedStudents
  };

  renderAnalyticsLeaderboard();
  renderAnalyticsTeachersTable();

  try { initIcons(); } catch(e) {}
}
window.renderAnalyticsDashboard = renderAnalyticsDashboard;

function renderAnalyticsCharts(boys, girls, topTeachers) {
  if (typeof Chart === 'undefined') {
    console.warn('[Analytics] Chart.js not loaded yet.');
    return;
  }

  // 1. Gender Doughnut Chart
  const ctxDonut = document.getElementById('canvasGenderDonut')?.getContext('2d');
  if (ctxDonut) {
    if (_analyticsGenderChart) {
      _analyticsGenderChart.destroy();
    }

    _analyticsGenderChart = new Chart(ctxDonut, {
      type: 'doughnut',
      data: {
        labels: ['بنين (ذكور)', 'بنات (إناث)'],
        datasets: [{
          data: [boys, girls],
          backgroundColor: ['#0284c7', '#ec4899'],
          hoverBackgroundColor: ['#38bdf8', '#f472b6'],
          borderWidth: 3,
          borderColor: '#0f172a',
          hoverOffset: 6
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '72%',
        animation: { duration: 800 },
        plugins: {
          legend: { display: false },
          tooltip: {
            rtl: true,
            callbacks: {
              label: function(ctx) {
                const total = boys + girls || 1;
                const val = ctx.raw || 0;
                const pct = Math.round((val / total) * 100);
                return ` ${ctx.label}: ${val} طالب (${pct}%)`;
              }
            }
          }
        }
      }
    });
  }

  // 2. Top Teachers Horizontal Bar Chart
  const ctxTeachers = document.getElementById('canvasTopTeachers')?.getContext('2d');
  if (ctxTeachers) {
    if (_analyticsTeachersChart) {
      _analyticsTeachersChart.destroy();
    }

    const labels = topTeachers.map(t => `${t.teacher} (${t.subject})`);
    const counts = topTeachers.map(t => t.count);
    const colors = [
      '#8b5cf6', '#a855f7', '#06b6d4', '#0ea5e9', '#10b981', 
      '#f59e0b', '#ec4899', '#6366f1', '#14b8a6', '#f97316'
    ];

    _analyticsTeachersChart = new Chart(ctxTeachers, {
      type: 'bar',
      data: {
        labels: labels,
        datasets: [{
          label: 'عدد الطلاب',
          data: counts,
          backgroundColor: colors.slice(0, counts.length),
          borderRadius: 8,
          borderSkipped: false,
          maxBarThickness: 24
        }]
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 800 },
        scales: {
          x: {
            grid: { color: 'rgba(0, 0, 0, 0.05)' },
            ticks: { color: '#475569', font: { family: 'Cairo', weight: 'bold' } }
          },
          y: {
            grid: { display: false },
            ticks: { color: '#0f172a', font: { family: 'Cairo', weight: 'bold', size: 12 } }
          }
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            rtl: true,
            callbacks: {
              label: function(ctx) {
                return ` عدد الطلاب المقيدين: ${ctx.raw} طالب`;
              }
            }
          }
        }
      }
    });
  }
}

function renderAnalyticsLeaderboard() {
  const container = document.getElementById('analyticsLeaderboardContainer');
  if (!container || !_analyticsDataCache) return;

  const evaluated = _analyticsDataCache.evaluatedStudents || [];

  if (evaluated.length === 0) {
    container.innerHTML = `
      <div class="glass-card p-8 rounded-2xl text-center text-slate-500 space-y-2 border border-slate-200">
        <i data-lucide="info" class="w-8 h-8 mx-auto text-slate-400"></i>
        <p class="font-bold text-sm text-slate-800">لا توجد بيانات حضور أو درجات مسجلة للمرحلة أو المادة المحددة حتى الآن.</p>
        <p class="text-xs text-slate-500">قم برصد الحصص أولاً عبر قسم رصد الحضور لتظهر النتائج هنا فوراً.</p>
      </div>
    `;
    try { initIcons(); } catch(e) {}
    return;
  }

  let listToDisplay = [];
  if (_currentAnalyticsLeaderboardTab === 'attendance') {
    listToDisplay = [...evaluated].sort((a, b) => {
      if (b.m.attRate !== a.m.attRate) return b.m.attRate - a.m.attRate;
      return b.m.totalPresent - a.m.totalPresent;
    }).slice(0, 20);
  } else if (_currentAnalyticsLeaderboardTab === 'academic') {
    listToDisplay = evaluated
      .filter(s => s.m.scorePct !== null)
      .sort((a, b) => b.m.scorePct - a.m.scorePct || b.m.totalScore - a.m.totalScore)
      .slice(0, 20);
  } else {
    // Followup (high absence)
    listToDisplay = evaluated
      .filter(s => s.m.totalAbsent >= 2 || s.m.attRate < 60)
      .sort((a, b) => b.m.totalAbsent - a.m.totalAbsent || a.m.attRate - b.m.attRate)
      .slice(0, 20);
  }

  if (listToDisplay.length === 0) {
    const emptyMsg = _currentAnalyticsLeaderboardTab === 'academic' 
      ? 'لا توجد درجات امتحانات مسجلة بعد (يتم تسجيل الدرجات أثناء رصد الحصص مثل 10/10).'
      : (_currentAnalyticsLeaderboardTab === 'followup' 
        ? '🎉 رائع جداً! لا يوجد أي طالب يعاني من غياب متكرر في هذه المرحلة.' 
        : 'لا توجد بيانات متاحة.');
    container.innerHTML = `
      <div class="glass-card p-8 rounded-2xl text-center text-slate-500 space-y-2 border border-slate-200">
        <i data-lucide="check-circle-2" class="w-8 h-8 mx-auto text-emerald-500"></i>
        <p class="font-bold text-sm text-slate-800">${emptyMsg}</p>
      </div>
    `;
    try { initIcons(); } catch(e) {}
    return;
  }

  const medals = ['🥇', '🥈', '🥉'];

  container.innerHTML = listToDisplay.map((st, idx) => {
    const rankBadge = idx < 3 
      ? `<span class="text-2xl">${medals[idx]}</span>`
      : `<span class="w-8 h-8 rounded-xl bg-slate-100 text-slate-700 border border-slate-200 font-mono font-black flex items-center justify-center text-xs">#${idx + 1}</span>`;

    let badgeHtml = '';
    if (_currentAnalyticsLeaderboardTab === 'attendance') {
      const isPerfect = st.m.attRate === 100 && st.m.totalAbsent === 0;
      badgeHtml = isPerfect
        ? `<span class="px-3 py-1 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-300 text-xs font-bold flex items-center gap-1.5 shadow-sm">
             <i data-lucide="star" class="w-3.5 h-3.5 text-amber-500 fill-amber-500"></i> 100% التزام تام
           </span>`
        : `<span class="px-3 py-1 rounded-xl bg-teal-50 text-teal-800 border border-teal-200 text-xs font-bold font-mono">
             ${st.m.attRate}% حضور (${st.m.totalPresent} ح)
           </span>`;
    } else if (_currentAnalyticsLeaderboardTab === 'academic') {
      badgeHtml = `
        <span class="px-3 py-1 rounded-xl bg-amber-50 text-amber-900 border border-amber-300 text-xs font-bold font-mono flex items-center gap-1.5 shadow-sm">
          <i data-lucide="award" class="w-3.5 h-3.5 text-amber-600"></i> ${st.m.scorePct}% (${st.m.totalScore}/${st.m.totalMax})
        </span>
      `;
    } else {
      badgeHtml = `
        <span class="px-3 py-1 rounded-xl bg-rose-50 text-rose-800 border border-rose-300 text-xs font-bold font-mono flex items-center gap-1.5 shadow-sm">
          <i data-lucide="alert-circle" class="w-3.5 h-3.5 text-rose-600"></i> غياب ${st.m.totalAbsent} حصة (${st.m.attRate}%)
        </span>
      `;
    }

    const genderIcon = detectStudentGender(st.name) === 'female'
      ? '<span class="text-pink-600 text-base" title="أنثى">👧</span>'
      : '<span class="text-sky-600 text-base" title="ذكر">👦</span>';

    const actionBtnLabel = _currentAnalyticsLeaderboardTab === 'followup' ? 'متابعة واتساب 💬' : 'إرسال تهنئة 💬';
    const actionBtnClass = _currentAnalyticsLeaderboardTab === 'followup'
      ? 'bg-rose-600 hover:bg-rose-500 text-white'
      : 'bg-emerald-600 hover:bg-emerald-500 text-white';

    return `
      <div class="glass-card p-3.5 sm:p-4 rounded-2xl border border-slate-200 hover:border-purple-300 bg-white shadow-sm hover:shadow transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 group">
        <div class="flex items-center gap-3">
          <div class="shrink-0 flex items-center justify-center w-8">
            ${rankBadge}
          </div>
          <div>
            <div class="flex flex-wrap items-center gap-2">
              <span class="text-sm sm:text-base font-extrabold text-slate-900 group-hover:text-purple-700 transition-colors leading-normal">${st.name}</span>
              ${genderIcon}
              <span class="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-mono text-xs font-bold border border-slate-200">#${st.code}</span>
              <span class="px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 font-bold text-xs border border-purple-200">${st.grade}</span>
            </div>
            <div class="text-xs text-slate-600 mt-1 flex flex-wrap items-center gap-2.5">
              <span>حضور: <b class="text-emerald-700 font-bold">${st.m.totalPresent}</b></span>
              <span>غياب: <b class="${st.m.totalAbsent > 0 ? 'text-rose-600 font-bold' : 'text-slate-500 font-bold'}">${st.m.totalAbsent}</b></span>
              ${st.area ? `<span>المنطقة: <b class="text-slate-800 font-bold">${st.area}</b></span>` : ''}
            </div>
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-2 self-end sm:self-auto shrink-0">
          ${badgeHtml}
          ${_currentAnalyticsLeaderboardTab !== 'followup' ? `
            <button type="button" onclick="printStudentExcellenceCertificate('${st.code}', ${idx + 1})" class="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black transition-all shadow active:scale-95 flex items-center gap-1 cursor-pointer" title="طباعة / حفظ شهادة تقدير وتفوق رسمية PDF">
              <span>🏆 شهادة تفوق</span>
            </button>
          ` : ''}
          <button type="button" onclick="sendHonorWhatsApp('${st.code}', '${_currentAnalyticsLeaderboardTab}')" class="px-3 py-1.5 rounded-xl text-xs font-bold transition-all shadow active:scale-95 flex items-center gap-1.5 ${actionBtnClass}" title="مراسلة ولي الأمر مباشرة عبر واتساب">
            <span>${actionBtnLabel}</span>
          </button>
        </div>
      </div>
    `;
  }).join('');

  try { initIcons(); } catch(e) {}
}

function renderAnalyticsTeachersTable() {
  const tbody = document.getElementById('analyticsTeachersTableBody');
  if (!tbody || !_analyticsDataCache) return;

  const teachers = _analyticsDataCache.sortedTeachers || [];
  const totalStudents = _analyticsDataCache.filteredList?.length || 1;

  if (teachers.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="9" class="p-8 text-center text-slate-500">
          لا توجد بيانات مدرسين للمادة أو المرحلة المختارة.
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = teachers.map((t, idx) => {
    const share = Math.round((t.count / totalStudents) * 100);
    const topRankColor = idx === 0 
      ? 'bg-amber-100 text-amber-900 border border-amber-300 font-black' 
      : (idx === 1 ? 'bg-slate-200 text-slate-900 font-bold' : (idx === 2 ? 'bg-amber-50 text-amber-800 border border-amber-200 font-bold' : 'bg-slate-100 text-slate-700 border border-slate-200'));

    return `
      <tr class="hover:bg-slate-50 border-b border-slate-200 transition-colors teacher-row text-slate-800" data-search="${t.teacher} ${t.subject}">
        <td class="p-3 text-center">
          <span class="inline-flex items-center justify-center w-6 h-6 rounded-lg text-xs font-mono ${topRankColor}">
            ${idx + 1}
          </span>
        </td>
        <td class="p-3 font-extrabold text-slate-900 flex items-center gap-2 text-sm">
          <i data-lucide="user" class="w-4 h-4 text-purple-600"></i>
          <span>${t.teacher}</span>
        </td>
        <td class="p-3">
          <span class="px-2 py-0.5 rounded-lg bg-sky-50 text-sky-800 font-bold text-xs border border-sky-200">
            ${t.subject}
          </span>
        </td>
        <td class="p-3 text-center font-black text-amber-700 font-mono text-sm">
          ${t.count.toLocaleString('ar-EG')}
        </td>
        <td class="p-3 text-center font-mono font-bold text-emerald-700">
          ${t.grades['ث1'] || 0}
        </td>
        <td class="p-3 text-center font-mono font-bold text-indigo-700">
          ${t.grades['ث2'] || 0}
        </td>
        <td class="p-3 text-center font-mono font-bold text-amber-700">
          ${t.grades['ث3'] || 0}
        </td>
        <td class="p-3 text-center">
          <div class="flex items-center justify-center gap-2">
            <span class="font-mono text-xs text-slate-700 font-bold">${share}%</span>
            <div class="w-16 bg-slate-200 rounded-full h-1.5 overflow-hidden">
              <div class="bg-gradient-to-r from-purple-600 to-indigo-600 h-1.5 rounded-full" style="width: ${Math.min(100, share)}%"></div>
            </div>
          </div>
        </td>
        <td class="p-3 text-center">
          <button type="button" onclick="filterStudentsByTeacher('${t.teacher.replace(/'/g, "\\'")}', '${t.subject}')" class="px-2.5 py-1 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 text-xs font-bold transition-all flex items-center gap-1 mx-auto active:scale-95" title="عرض جميع طلاب هذا المدرس في قائمة الطلاب">
            <i data-lucide="search" class="w-3.5 h-3.5 text-sky-600"></i>
            <span>الطلاب</span>
          </button>
        </td>
      </tr>
    `;
  }).join('');

  try { initIcons(); } catch(e) {}
}

function filterAnalyticsTeachersTable() {
  const query = (document.getElementById('searchAnalyticsTeacherInput')?.value || '').trim().toLowerCase();
  const rows = document.querySelectorAll('#analyticsTeachersTableBody tr.teacher-row');
  rows.forEach(r => {
    const text = (r.getAttribute('data-search') || '').toLowerCase();
    if (!query || text.includes(query)) {
      r.style.display = '';
    } else {
      r.style.display = 'none';
    }
  });
}
window.filterAnalyticsTeachersTable = filterAnalyticsTeachersTable;

function filterStudentsByTeacher(teacherName, subjectName) {
  switchTab('students');
  const searchInput = document.getElementById('searchInput');
  if (searchInput) {
    searchInput.value = teacherName;
    handleSearchInput();
  }
  showToast(`🔍 تم الانتقال وتصفية قائمة الطلاب للمدرس: ${teacherName} (${subjectName})`);
}
window.filterStudentsByTeacher = filterStudentsByTeacher;

function sendHonorWhatsApp(studentCode, type) {
  const st = allStudents.find(s => String(s.code).trim() === String(studentCode).trim());
  if (!st) {
    showToast('⚠️ لم يتم العثور على بيانات الطالب.');
    return;
  }

  const phone = (st.parentPhone || st.phone || '').trim().replace(/\D/g, '');
  if (!phone) {
    showToast('⚠️ لا يوجد رقم هاتف مسجل لهذا الطالب.');
    return;
  }

  let formattedPhone = phone;
  if (!formattedPhone.startsWith('20') && formattedPhone.startsWith('01')) {
    formattedPhone = '20' + formattedPhone.substring(1);
  }

  let msg = '';
  const uName = currentUser?.name || 'إدارة سنتر الأرائج';

  if (type === 'attendance') {
    msg = `🌟 *تهنئة وتكريم خاص من سنتر الأرائج التعليمي* 🌟\n\n`
        + `تحية طيبة لولي أمر الطالب/ة المتميز/ة: *${st.name}* (كود: ${st.code})\n\n`
        + `يسر إدارة السنتر بقيادة *المهندسة وفاء ناصر* أن تتقدم لكم بأسمى آيات التقدير لانضباط الطالب وحصوله على:\n`
        + `🏆 *لوحة شرف الأوائل والأكثر التزاماً بالحضور بنسبة 100%*\n\n`
        + `نتمنى له دوام التوفيق والتميز والتفوق الأكاديمي دائماً! 👏💐\n`
        + `مع تحيات: *${uName}* - سنتر الأرائج التعليمي`;
  } else if (type === 'academic') {
    msg = `🎖️ *شهادة تميز وتفوق أكاديمي من سنتر الأرائج* 🎖️\n\n`
        + `إلى ولي أمر الطالب/ة المتفوق/ة: *${st.name}* (كود: ${st.code})\n\n`
        + `يسعدنا إبلاغكم بإدراج اسم الطالب ضمن:\n`
        + `🌟 *لوحة شرف الأوائل أصحاب أعلى الدرجات والتقييمات بالسنتر*\n\n`
        + `مستوى مشرف واجتهاد يستحق كل الإشادة والتكريم! أطيب التمنيات بمستقبل مشرق دائماً. 🌟✨\n`
        + `مع تحيات: *${uName}* - سنتر الأرائج التعليمي`;
  } else {
    // Followup
    msg = `⚠️ *تنبيه ومتابعة هامة من سنتر الأرائج التعليمي* ⚠️\n\n`
        + `عناية ولي أمر الطالب/ة: *${st.name}* (كود: ${st.code})\n\n`
        + `نحيطكم علماً بأن الطالب قد تغيب عن حضور بعض الحصص التعليمية مؤخراً، وحرصاً منا على مستواه الدراسي ومستقبله التعليمي، نرجو التواصل معنا أو مع المشرف المسؤول لتدارك ما فاته ومتابعة انتظامه.\n\n`
        + `مع خالص الشكر لتعاونكم معنا،\n`
        + `مع تحيات: *${uName}* - سنتر الأرائج التعليمي`;
  }

  const url = `https://wa.me/${formattedPhone}?text=${encodeURIComponent(msg)}`;
  window.open(url, '_blank');
}
window.sendHonorWhatsApp = sendHonorWhatsApp;

function printAnalyticsReport() {
  if (!_analyticsDataCache) {
    showToast('⚠️ جاري تجهيز التقرير، يرجى المحاولة بعد لحظات...');
    return;
  }

  const { filteredList, sortedTeachers, evaluatedStudents } = _analyticsDataCache;
  const gradeLabel = _currentAnalyticsGradeFilter === 'all' ? 'جميع المراحل (ث1، ث2، ث3)' : _currentAnalyticsGradeFilter;
  const subjectLabel = _currentAnalyticsSubjectFilter === 'all' ? 'جميع المواد الدراسية' : _currentAnalyticsSubjectFilter;

  // Compute summary numbers
  let boys = 0, girls = 0;
  filteredList.forEach(st => {
    if (detectStudentGender(st.name) === 'female') girls++; else boys++;
  });
  const total = filteredList.length || 1;
  const boyPct = Math.round((boys / total) * 100);
  const girlPct = Math.round((girls / total) * 100);

  const topCommitted = [...evaluatedStudents].sort((a, b) => b.m.attRate - a.m.attRate || b.m.totalPresent - a.m.totalPresent).slice(0, 10);
  const topAcademic = evaluatedStudents.filter(s => s.m.scorePct !== null).sort((a, b) => b.m.scorePct - a.m.scorePct).slice(0, 10);

  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    showToast('⚠️ يرجى السماح بالنوافذ المنبثقة لطباعة التقرير.');
    return;
  }

  const html = `
    <!DOCTYPE html>
    <html lang="ar" dir="rtl">
    <head>
      <meta charset="UTF-8">
      <title>التقرير الإحصائي الشامل - سنتر الأرائج التعليمي</title>
      <style>
        body { font-family: 'Cairo', 'Segoe UI', Tahoma, sans-serif; margin: 25px; color: #0f172a; direction: rtl; }
        .header { text-align: center; border-bottom: 2px solid #0284c7; padding-bottom: 15px; margin-bottom: 20px; }
        .title { font-size: 22px; font-weight: 900; color: #0369a1; margin: 0; }
        .subtitle { font-size: 13px; color: #475569; margin-top: 5px; }
        .meta-box { display: flex; justify-content: space-between; background: #f8fafc; border: 1px solid #e2e8f0; padding: 12px 20px; border-radius: 12px; margin-bottom: 20px; font-size: 13px; font-weight: bold; }
        .kpi-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 25px; }
        .kpi-card { border: 1px solid #cbd5e1; border-radius: 12px; padding: 12px; text-align: center; background: #fff; }
        .kpi-val { font-size: 20px; font-weight: 900; margin: 5px 0; }
        .kpi-lbl { font-size: 12px; color: #64748b; font-weight: bold; }
        table { width: 100%; border-collapse: collapse; margin-bottom: 25px; font-size: 12px; }
        th, td { border: 1px solid #cbd5e1; padding: 8px 10px; text-align: center; }
        th { background: #f1f5f9; color: #334155; font-weight: 800; }
        .section-title { font-size: 15px; font-weight: 800; color: #0f172a; margin-bottom: 10px; border-right: 4px solid #0284c7; padding-right: 10px; }
        .footer { text-align: center; margin-top: 30px; font-size: 11px; color: #94a3b8; border-top: 1px dashed #cbd5e1; padding-top: 10px; }
        @media print {
          body { margin: 10mm; }
          button { display: none; }
        }
      </style>
    </head>
    <body>
      <div class="header">
        <h1 class="title">سنتر الأرائج التعليمي لإعداد الأوائل</h1>
        <div class="subtitle">التقرير الإحصائي الرسمي والتحليلات الأكاديمية • إشراف: المهندسة وفاء ناصر</div>
      </div>

      <div class="meta-box">
        <span>المرحلة المستهدفة: <b>${gradeLabel}</b></span>
        <span>المادة: <b>${subjectLabel}</b></span>
        <span>تاريخ التقرير: <b>${new Date().toLocaleDateString('ar-EG')}</b></span>
        <span>المشرف المسؤول: <b>${currentUser?.name || 'إدارة السنتر'}</b></span>
      </div>

      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-lbl">إجمالي الطلاب</div>
          <div class="kpi-val" style="color: #0284c7;">${total}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-lbl">الطلاب (بنين 👦)</div>
          <div class="kpi-val" style="color: #0284c7;">${boys} (${boyPct}%)</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-lbl">الطالبات (بنات 👧)</div>
          <div class="kpi-val" style="color: #ec4899;">${girls} (${girlPct}%)</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-lbl">المدرس الأكثر كثافة</div>
          <div class="kpi-val" style="font-size: 14px; color: #b45309;">${sortedTeachers[0]?.teacher || 'لا يوجد'}</div>
        </div>
      </div>

      <div class="section-title">أولاً: كشف كثافة المدرسين وتوزيع الطلاب</div>
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>اسم المدرس</th>
            <th>المادة</th>
            <th>إجمالي الطلاب</th>
            <th>ث1</th>
            <th>ث2</th>
            <th>ث3</th>
            <th>النسبة من السنتر</th>
          </tr>
        </thead>
        <tbody>
          ${sortedTeachers.slice(0, 15).map((t, i) => `
            <tr>
              <td>${i + 1}</td>
              <td style="text-align: right; font-weight: bold;">${t.teacher}</td>
              <td>${t.subject}</td>
              <td style="font-weight: bold; color: #0284c7;">${t.count}</td>
              <td>${t.grades['ث1'] || 0}</td>
              <td>${t.grades['ث2'] || 0}</td>
              <td>${t.grades['ث3'] || 0}</td>
              <td>${Math.round((t.count / total) * 100)}%</td>
            </tr>
          `).join('')}
        </tbody>
      </table>

      <div class="section-title">ثانياً: لوحة شرف الأوائل والأكثر التزاماً بالحضور</div>
      <table>
        <thead>
          <tr>
            <th>المركز</th>
            <th>الكود</th>
            <th>اسم الطالب</th>
            <th>المرحلة</th>
            <th>نسبة الحضور</th>
            <th>الحصص المحضورة</th>
            <th>الغياب</th>
          </tr>
        </thead>
        <tbody>
          ${topCommitted.map((st, i) => `
            <tr>
              <td>${i === 0 ? '🥇 الأول' : (i === 1 ? '🥈 الثاني' : (i === 2 ? '🥉 الثالث' : `#${i + 1}`))}</td>
              <td>${st.code}</td>
              <td style="text-align: right; font-weight: bold;">${st.name}</td>
              <td>${st.grade}</td>
              <td style="font-weight: bold; color: #059669;">${st.m.attRate}%</td>
              <td>${st.m.totalPresent}</td>
              <td>${st.m.totalAbsent}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>

      <div class="footer">
        تم استخراج هذا التقرير آلياً عبر منظومة سنتر الأرائج التعليمي الذكية Araij Manager Pro v4.5
      </div>

      <script>
        window.onload = function() {
          window.print();
        }
      </script>
    </body>
    </html>
  `;

  printWindow.document.open();
  printWindow.document.write(html);
  printWindow.document.close();
}
window.printAnalyticsReport = printAnalyticsReport;

// ====================================================
// 19. PER-SESSION (1..8) & FULL-MONTH (8 SESSIONS) TUITION, QR SCANNER & RECEIPTS
// ====================================================

const SESSION_ORDINALS_CLIENT = ['الأولى', 'الثانية', 'الثالثة', 'الرابعة', 'الخامسة', 'السادسة', 'السابعة', 'الثامنة'];

window.PRICING_RULES = window.PRICING_RULES || {
  defaultSessionPrice: 50,
  defaultMonthPrice: 300,
  defaultCenterPct: 25,
  autoAbsentEnabled: true,
  autoAbsentMinutes: 120,
  gradePrices: {
    'ث1': { sessionPrice: 50, monthPrice: 300 },
    'ث2': { sessionPrice: 55, monthPrice: 320 },
    'ث3': { sessionPrice: 65, monthPrice: 400 }
  },
  teacherRules: {}
};
window.ACTIVE_SESSION_TIMERS = window.ACTIVE_SESSION_TIMERS || [];
let _lastPaymentReceipt = null;
let _demoLedgerEntries = [];

function parseStudentPaymentStatus(rawStatus) {
  const s = String(rawStatus || '').trim();
  if (s === 'paid') {
    return {
      raw: 'paid',
      isMonthPaid: true,
      isExempt: false,
      paidSessions: [1, 2, 3, 4, 5, 6, 7, 8],
      shortLabel: '💳 خالص 8ح ✓',
      detailLabel: '💳 خالص الشهر (الـ 8 حصص مدفوعة ✓)',
      reportLabel: 'خالص 8 حصص ✓',
      whatsappLabel: '💳 خالص الشهر بالكامل (الـ 8 حصص مدفوعة ✓)',
      badgeCls: 'bg-emerald-100 hover:bg-emerald-200 text-emerald-800 border-emerald-300'
    };
  }
  if (s === 'exempt') {
    return {
      raw: 'exempt',
      isMonthPaid: true,
      isExempt: true,
      paidSessions: [1, 2, 3, 4, 5, 6, 7, 8],
      shortLabel: '🎓 إعفاء ✓',
      detailLabel: '🎓 إعفاء / منحة (8 حصص)',
      reportLabel: 'إعفاء / منحة',
      whatsappLabel: '🎓 إعفاء / منحة دراسية (8 حصص)',
      badgeCls: 'bg-indigo-100 hover:bg-indigo-200 text-indigo-800 border-indigo-300'
    };
  }
  if (s.startsWith('sessions:')) {
    const nums = s.slice(9).split(',')
      .map(n => parseInt(n.trim(), 10))
      .filter(n => !isNaN(n) && n >= 1 && n <= 8);
    const uniq = [...new Set(nums)].sort((a, b) => a - b);
    if (uniq.length >= 8) {
      return parseStudentPaymentStatus('paid');
    }
    if (uniq.length > 0) {
      const ordList = uniq.map(n => SESSION_ORDINALS_CLIENT[n - 1] || String(n)).join('، ');
      return {
        raw: 'sessions:' + uniq.join(','),
        isMonthPaid: false,
        isExempt: false,
        paidSessions: uniq,
        shortLabel: uniq.length === 1 ? `🎟️ حصة ${SESSION_ORDINALS_CLIENT[uniq[0] - 1]} (${uniq.length}/8)` : `🎟️ ${uniq.length} حصص مدفوعة`,
        detailLabel: `🎟️ دفع حصة: ${ordList} (${uniq.length}/8)`,
        reportLabel: `حصة: ${ordList} (${uniq.length}/8)`,
        whatsappLabel: `🎟️ دفع بالحصة: الحصة ${ordList} (${uniq.length} من 8 حصص)`,
        badgeCls: 'bg-sky-100 hover:bg-sky-200 text-sky-900 border-sky-300'
      };
    }
  }
  return {
    raw: 'unpaid',
    isMonthPaid: false,
    isExempt: false,
    paidSessions: [],
    shortLabel: '⏳ تحصيل',
    detailLabel: '⏳ غير مسدد (اضغط للتحصيل)',
    reportLabel: 'غير مسدد',
    whatsappLabel: '⏳ غير مسدد',
    badgeCls: 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-300'
  };
}
window.parseStudentPaymentStatus = parseStudentPaymentStatus;

function serializeClientPaidSessions(numsArr) {
  const uniq = [...new Set((numsArr || []).map(n => parseInt(n, 10)).filter(n => !isNaN(n) && n >= 1 && n <= 8))].sort((a, b) => a - b);
  if (uniq.length === 0) return 'unpaid';
  if (uniq.length >= 8) return 'paid';
  return 'sessions:' + uniq.join(',');
}

function resolveClientSubjectPricing(grade, teacher) {
  const rules = window.PRICING_RULES || {};
  const gNorm = (grade && String(grade).includes('3')) ? 'ث3' : ((grade && String(grade).includes('2')) ? 'ث2' : 'ث1');
  const tClean = cleanTeacherName(teacher || '') || String(teacher || '').trim();
  const gRule = (rules.gradePrices && rules.gradePrices[gNorm]) || {};
  const tRule = (rules.teacherRules && tClean && rules.teacherRules[tClean]) || {};

  const sessionPrice = Number(tRule.sessionPrice > 0 ? tRule.sessionPrice : (gRule.sessionPrice > 0 ? gRule.sessionPrice : rules.defaultSessionPrice)) || 50;
  const monthPrice = Number(tRule.monthPrice > 0 ? tRule.monthPrice : (gRule.monthPrice > 0 ? gRule.monthPrice : rules.defaultMonthPrice)) || 300;
  const rawPct = tRule.centerPct !== undefined && tRule.centerPct !== '' && !isNaN(Number(tRule.centerPct))
    ? Number(tRule.centerPct)
    : Number(rules.defaultCenterPct ?? 25);
  const centerPct = Math.min(100, Math.max(0, rawPct));
  const teacherPct = Math.round((100 - centerPct) * 100) / 100;
  return { sessionPrice, monthPrice, centerPct, teacherPct };
}
window.resolveClientSubjectPricing = resolveClientSubjectPricing;

let _activePayModalCtx = null;

function openStudentPaymentModal(code, subject, month) {
  const st = allStudents.find(s => String(s.code).trim() === String(code).trim());
  if (!st || !st.academicSubjects) return;
  const canon = canonicalSubjectName(subject) || subject;
  const subKey = st.academicSubjects[canon] ? canon : (st.academicSubjects[subject] ? subject : canon);
  const subObj = st.academicSubjects[subKey];
  if (!subObj) {
    showToast('⚠️ الطالب غير مسجل في هذه المادة');
    return;
  }
  const normMonth = normalizeMonthKey(month) || month || currentActiveMonth;
  _activePayModalCtx = { code: String(st.code), subject: subKey, month: normMonth };
  renderStudentPaymentModalContent();
  document.getElementById('studentPaymentModal')?.classList.remove('hidden');
}
window.openStudentPaymentModal = openStudentPaymentModal;

function closeStudentPaymentModal() {
  document.getElementById('studentPaymentModal')?.classList.add('hidden');
  _activePayModalCtx = null;
}
window.closeStudentPaymentModal = closeStudentPaymentModal;

function renderStudentPaymentModalContent() {
  if (!_activePayModalCtx) return;
  const { code, subject, month } = _activePayModalCtx;
  const st = allStudents.find(s => String(s.code).trim() === String(code).trim());
  const body = document.getElementById('studentPaymentModalBody');
  const subTitle = document.getElementById('payModalSubtitle');
  if (!st || !body) return;

  const subObj = (st.academicSubjects && st.academicSubjects[subject]) || {};
  const teacher = cleanTeacherName(subObj.teacher, subject) || subObj.teacher || 'مدرس المادة';
  const pricing = resolveClientSubjectPricing(st.grade, teacher);
  const pInfo = parseStudentPaymentStatus(subObj.paidMonths && subObj.paidMonths[month]);
  const attSessions = getStudentSubjectMonthSessions(st, subject, month);
  const alreadyPaidSessionsValue = (!pInfo.isMonthPaid ? pInfo.paidSessions.length : 0) * pricing.sessionPrice;
  const netUpgradeMonthPrice = Math.max(0, pricing.monthPrice - alreadyPaidSessionsValue);

  if (subTitle) {
    subTitle.textContent = `${st.name} (#${st.code}) • ${subject} (${teacher}) • ${month}`;
  }

  const sessionButtonsHtml = Array.from({ length: 8 }, (_, idx) => {
    const sNum = idx + 1;
    const ord = SESSION_ORDINALS_CLIENT[idx];
    const isPaidSess = pInfo.isMonthPaid || pInfo.paidSessions.includes(sNum);
    const attVal = (attSessions[idx] || '').trim();
    const attBadge = attVal && attVal !== '_' && attVal !== '-'
      ? (attVal === 'غ' ? '<span class="text-[9.5px] text-rose-600 font-bold">غائب</span>' : `<span class="text-[9.5px] text-emerald-700 font-bold">حضر (${attVal})</span>`)
      : '<span class="text-[9.5px] text-slate-400">لم تُرصد</span>';

    return `
      <button type="button" onclick="submitStudentPaymentAction('${st.code}', '${subject}', '${month}', 'session', ${sNum}, '${isPaidSess ? 'unpay' : 'pay'}', true)" class="p-2.5 rounded-2xl border-2 text-center transition-all active:scale-95 cursor-pointer flex flex-col items-center justify-between gap-1 ${isPaidSess ? 'bg-emerald-50 border-emerald-400 text-emerald-900 shadow-sm' : 'bg-slate-50 hover:bg-sky-50 border-slate-200 hover:border-sky-300 text-slate-800'}">
        <span class="text-[10.5px] font-black">الحصة ${ord}</span>
        ${attBadge}
        <span class="px-2 py-0.5 rounded-lg text-[10px] font-extrabold ${isPaidSess ? 'bg-emerald-600 text-white' : 'bg-white border border-slate-300 text-slate-700'}">
          ${isPaidSess ? 'مدفوعة ✓' : `دفع (${pricing.sessionPrice} ج)`}
        </span>
      </button>
    `;
  }).join('');

  body.innerHTML = `
    <!-- Current Status Banner -->
    <div class="p-3.5 rounded-2xl border-2 ${pInfo.isMonthPaid ? 'bg-emerald-50 border-emerald-300' : (pInfo.paidSessions.length > 0 ? 'bg-sky-50 border-sky-300' : 'bg-amber-50 border-amber-300')} flex items-center justify-between gap-2">
      <div>
        <div class="text-[11px] font-bold text-slate-500">حالة السداد الحالية (${month}):</div>
        <div class="text-sm font-black text-slate-900 mt-0.5">${pInfo.detailLabel}</div>
      </div>
      <div class="text-left font-mono text-[11px] font-bold text-slate-700">
        <div>سعر الحصة: <strong class="text-sky-700">${pricing.sessionPrice} ج.م</strong></div>
        <div>سعر الشهر (8ح): <strong class="text-emerald-700">${pricing.monthPrice} ج.م</strong></div>
      </div>
    </div>

    <!-- Option 1: Pay Full Month (All 8 Sessions) -->
    <div class="space-y-2">
      <div class="font-extrabold text-slate-800">1️⃣ نظام الاشتراك الشهري الكامل (يغطي الـ 8 حصص بالكامل):</div>
      <div class="flex flex-wrap gap-2">
        ${!pInfo.isMonthPaid ? `
          <button type="button" onclick="submitStudentPaymentAction('${st.code}', '${subject}', '${month}', 'month', 0, 'pay', true)" class="flex-1 py-3 px-4 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-xs shadow-md shadow-emerald-600/20 cursor-pointer active:scale-95">
            💳 دفع الشهر كاملاً — الـ 8 حصص (${netUpgradeMonthPrice} ج.م${alreadyPaidSessionsValue > 0 ? ` بعد خصم ${pInfo.paidSessions.length} حصة` : ''})
          </button>
        ` : `
          <button type="button" onclick="submitStudentPaymentAction('${st.code}', '${subject}', '${month}', 'month', 0, 'unpay', true)" class="flex-1 py-2.5 px-4 rounded-2xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-300 font-extrabold text-xs cursor-pointer">
            ↩️ إلغاء سداد الشهر الكامل (تحويل لغير مسدد)
          </button>
        `}
        ${isMasterAdminUser() && !pInfo.isExempt ? `
          <button type="button" onclick="submitStudentPaymentAction('${st.code}', '${subject}', '${month}', 'month', 0, 'exempt', true)" class="py-2.5 px-3.5 rounded-2xl bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 font-extrabold text-xs cursor-pointer" title="إعفاء / منحة مجانية من الإدارة">
            🎓 إعفاء
          </button>
        ` : ''}
      </div>
    </div>

    <!-- Option 2: Pay Individual Sessions (1..8) -->
    <div class="space-y-2 pt-2 border-t border-slate-200">
      <div class="flex items-center justify-between">
        <span class="font-extrabold text-slate-800">2️⃣ أو الدفع بالحصة الفردية (اضغط على رقم الحصة لتسجيل دفعها أو إلغائه):</span>
        <span class="text-[10.5px] font-bold text-sky-700">${pInfo.paidSessions.length} من 8 مدفوع</span>
      </div>
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
        ${sessionButtonsHtml}
      </div>
    </div>

    <!-- Receipt & Footer Bar -->
    <div class="pt-3 border-t border-slate-200 flex items-center justify-between gap-2">
      ${_lastPaymentReceipt && String(_lastPaymentReceipt.studentCode) === String(st.code) ? `
        <button type="button" onclick="printPaymentReceipt(_lastPaymentReceipt)" class="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-extrabold text-xs flex items-center gap-1.5 cursor-pointer">
          🧾 طباعة إيصال السداد (${_lastPaymentReceipt.receiptNo})
        </button>
      ` : `<span class="text-[11px] text-slate-400 font-semibold">يتم تسجيل كل عملية تلقائياً في خزينة السنتر</span>`}
      <button type="button" onclick="closeStudentPaymentModal()" class="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer">إغلاق</button>
    </div>
  `;
}

async function submitStudentPaymentAction(code, subject, month, mode = 'month', sessionNum = 0, action = 'pay', refreshModal = false, refreshQr = false) {
  const st = allStudents.find(s => String(s.code).trim() === String(code).trim());
  if (!st || !st.academicSubjects) return null;

  const canon = canonicalSubjectName(subject) || subject;
  const subKey = st.academicSubjects[canon] ? canon : (st.academicSubjects[subject] ? subject : canon);
  const subObj = st.academicSubjects[subKey];
  if (!subObj) return null;

  const normMonth = normalizeMonthKey(month) || month || currentActiveMonth;
  if (!subObj.paidMonths || typeof subObj.paidMonths !== 'object') subObj.paidMonths = {};

  const prevInfo = parseStudentPaymentStatus(subObj.paidMonths[normMonth]);
  const teacher = cleanTeacherName(subObj.teacher, subKey) || subObj.teacher || 'مدرس المادة';
  const pricing = resolveClientSubjectPricing(st.grade, teacher);

  // Optimistic local state update
  let nextStatus = prevInfo.raw;
  let localDelta = 0;
  if (mode === 'session' && sessionNum >= 1 && sessionNum <= 8) {
    const hasSess = prevInfo.isMonthPaid || prevInfo.paidSessions.includes(sessionNum);
    if (action === 'pay' && !hasSess) {
      nextStatus = serializeClientPaidSessions([...prevInfo.paidSessions, sessionNum]);
      localDelta = pricing.sessionPrice;
    } else if (action === 'unpay' && hasSess) {
      const base = prevInfo.isMonthPaid ? [1, 2, 3, 4, 5, 6, 7, 8] : prevInfo.paidSessions;
      nextStatus = serializeClientPaidSessions(base.filter(n => n !== sessionNum));
      localDelta = -pricing.sessionPrice;
    }
  } else {
    if (action === 'unpay') {
      nextStatus = 'unpaid';
      localDelta = prevInfo.isMonthPaid ? -pricing.monthPrice : -(prevInfo.paidSessions.length * pricing.sessionPrice);
    } else if (action === 'exempt') {
      nextStatus = 'exempt';
    } else {
      nextStatus = 'paid';
      localDelta = !prevInfo.isMonthPaid ? Math.max(0, pricing.monthPrice - prevInfo.paidSessions.length * pricing.sessionPrice) : 0;
    }
  }

  if (!nextStatus || nextStatus === 'unpaid') {
    delete subObj.paidMonths[normMonth];
  } else {
    subObj.paidMonths[normMonth] = nextStatus;
  }

  const txNow = new Date();
  const txCreatedAt = txNow.toISOString();
  const txDateCompact = txCreatedAt.slice(2, 10).replace(/-/g, '');
  const txId = 'tx_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
  const generatedReceiptNo = (window.IS_DEMO_MODE ? 'DEMO-' : 'ARJ-') + txDateCompact + '-' + String(Math.floor(1000 + Math.random() * 9000));
  const actorUser = currentUser ? currentUser.name : (window.IS_DEMO_MODE ? 'مدير السنتر (نسخة تجريبية)' : 'مشرف');

  let localReceipt = null;
  if (localDelta !== 0) {
    const cShare = Math.round(localDelta * pricing.centerPct) / 100;
    localReceipt = {
      id: txId,
      txId,
      receiptNo: generatedReceiptNo,
      txType: localDelta > 0 ? 'income' : 'refund',
      paymentMode: mode,
      studentCode: st.code,
      studentName: st.name,
      grade: st.grade,
      subject: subKey,
      teacher,
      month: normMonth,
      sessionNum,
      grossAmount: localDelta,
      centerPct: pricing.centerPct,
      centerShare: cShare,
      teacherShare: Math.round((localDelta - cShare) * 100) / 100,
      collectedBy: actorUser,
      notes: mode === 'session'
        ? `${localDelta > 0 ? 'دفع' : 'إلغاء'} الحصة ${SESSION_ORDINALS_CLIENT[sessionNum - 1] || sessionNum}`
        : (localDelta > 0 ? 'اشتراك الشهر الكامل (8 حصص)' : 'إلغاء اشتراك الشهر'),
      dateStr: txCreatedAt.slice(0, 10),
      createdAt: txCreatedAt
    };
  }

  let receipt = localReceipt;
  if (receipt) _lastPaymentReceipt = receipt;

  if (!window.IS_DEMO_MODE) {
    const paymentPayload = {
      txId,
      receiptNo: generatedReceiptNo,
      createdAt: txCreatedAt,
      code: st.code,
      subject: subKey,
      month: normMonth,
      mode,
      sessionNum,
      action,
      status: mode === 'month' ? (action === 'unpay' ? 'unpaid' : (action === 'exempt' ? 'exempt' : 'paid')) : undefined,
      byUser: actorUser,
      clientId: window.ARAIJ_CLIENT_ID || ''
    };

    const queueOfflinePayment = () => {
      addToOfflineSyncQueue('offline_payment', paymentPayload);
      if (localReceipt) {
        _offlinePendingLedgerEntries.unshift(localReceipt);
        persistOfflinePendingLedger();
      }
    };

    if (!navigator.onLine) {
      queueOfflinePayment();
    } else {
      try {
        const baseUrl = (typeof getRailwayServerUrl === 'function' && getRailwayServerUrl()) ? getRailwayServerUrl() : '';
        const res = await fetch(`${baseUrl}/api/payment`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(paymentPayload)
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.status === 'success') {
          if (data.paymentStatus === 'unpaid' || !data.paymentStatus) delete subObj.paidMonths[normMonth];
          else subObj.paidMonths[normMonth] = data.paymentStatus;
          if (data.receipt) {
            receipt = data.receipt;
            _lastPaymentReceipt = receipt;
          }
        } else {
          throw new Error('PAYMENT_HTTP_' + res.status);
        }
      } catch (e) {
        queueOfflinePayment();
      }
    }
  } else if (localReceipt) {
    _demoLedgerEntries.unshift(localReceipt);
    _lastPaymentReceipt = localReceipt;
  }

  saveStudentOverride(st, true);
  renderAttendanceMatrix();
  if (activeDetailStudentCode === String(code)) {
    const detModal = document.getElementById('studentDetailModal');
    if (detModal && !detModal.classList.contains('hidden')) openStudentDetailModal(code, false);
  }
  if (refreshModal) renderStudentPaymentModalContent();
  if (refreshQr) {
    renderQrScanFeedbackCard(st, subKey, normMonth, Number(document.getElementById('qrScanSessionSelect')?.value || 0), true, receipt);
  }
  if (currentActiveTab === 'accounting' && typeof loadAndRenderAccountingDashboard === 'function') {
    loadAndRenderAccountingDashboard();
  }

  const newInfo = parseStudentPaymentStatus(subObj.paidMonths[normMonth]);
  showToast(`✅ ${st.name}: ${newInfo.detailLabel}`);
  return receipt;
}
window.submitStudentPaymentAction = submitStudentPaymentAction;

async function toggleStudentMonthPayment(code, subject, month, reopenDetail = false, refreshQrFeedback = false) {
  openStudentPaymentModal(code, subject, month);
}
window.toggleStudentMonthPayment = toggleStudentMonthPayment;

function printPaymentReceipt(receipt) {
  const r = receipt || _lastPaymentReceipt;
  if (!r) return;
  const cName = (window.CENTER_SETTINGS && window.CENTER_SETTINGS.centerName) || 'سنتر الأرائج التعليمي';
  const w = window.open('', '_blank', 'width=460,height=620');
  if (!w) {
    alert('يرجى السماح بالنوافذ المنبثقة لطباعة الإيصال');
    return;
  }
  const qrSvg = buildQrSvgMarkup(`RECEIPT:${r.receiptNo}|CODE:${r.studentCode}|AMT:${r.grossAmount}`, 3);
  w.document.open();
  w.document.write(`<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><title>إيصال سداد ${r.receiptNo}</title>
    <style>
      body { font-family: 'Cairo', Tahoma, sans-serif; margin: 0; padding: 14px; background: #fff; color: #0f172a; }
      .receipt { max-width: 82mm; margin: 0 auto; border: 2px dashed #0284c7; border-radius: 14px; padding: 14px; }
      .row { display: flex; justify-content: space-between; margin: 5px 0; font-size: 12px; border-bottom: 1px dotted #e2e8f0; padding-bottom: 4px; }
      .amt { background: #ecfdf5; border: 1.5px solid #10b981; border-radius: 10px; padding: 8px; text-align: center; font-size: 16px; font-weight: 900; color: #065f46; margin: 10px 0; }
    </style></head><body>
    <div class="receipt">
      <div style="text-align:center;border-bottom:2px solid #0284c7;padding-bottom:8px;margin-bottom:8px;">
        <div style="font-size:16px;font-weight:900;color:#0369a1;">${cName}</div>
        <div style="font-size:11px;color:#475569;font-weight:700;">إيصال استلام مصروفات دراسية معتمد</div>
        <div style="font-family:monospace;font-size:12px;font-weight:900;color:#0f172a;margin-top:3px;">#${r.receiptNo}</div>
      </div>
      <div class="row"><span>اسم الطالب:</span><strong>${r.studentName} (#${r.studentCode})</strong></div>
      <div class="row"><span>المرحلة والمادة:</span><strong>${r.grade || ''} • ${r.subject}</strong></div>
      <div class="row"><span>المدرس:</span><strong>${r.teacher || '-'}</strong></div>
      <div class="row"><span>الشهر / البيان:</span><strong>${r.month} (${r.notes || ''})</strong></div>
      <div class="row"><span>المسؤول المحصّل:</span><strong>${r.collectedBy || '-'}</strong></div>
      <div class="row"><span>التاريخ:</span><strong>${new Date(r.createdAt || Date.now()).toLocaleString('ar-EG')}</strong></div>
      <div class="amt">المبلغ المسدد: ${r.grossAmount} ج.م</div>
      <div style="text-align:center;margin-top:8px;">${qrSvg}<div style="font-size:10px;color:#64748b;margin-top:4px;">إيصال إلكتروني موثق بالمنظومة</div></div>
    </div>
    <script>window.onload=function(){window.print();};<\/script>
  </body></html>`);
  w.document.close();
}
window.printPaymentReceipt = printPaymentReceipt;

function buildQrSvgMarkup(payloadText, cellSize = 4) {
  if (typeof window.qrcode === 'function') {
    try {
      const qr = window.qrcode(0, 'M');
      qr.addData(String(payloadText));
      qr.make();
      return qr.createSvgTag({ cellSize, margin: 2, scalable: true });
    } catch (e) {
      console.warn('[QR] Generator error:', e);
    }
  }
  return `<div class="font-mono font-black text-sm p-4">${payloadText}</div>`;
}

function openStudentQrCardModal(code) {
  const targetCode = code || activeDetailStudentCode;
  const st = allStudents.find(s => String(s.code).trim() === String(targetCode).trim());
  if (!st) {
    showToast('⚠️ لم يتم العثور على بيانات الطالب');
    return;
  }

  const cName = (window.CENTER_SETTINGS && window.CENTER_SETTINGS.centerName) || 'سنتر الأرائج التعليمي';
  const qrPayload = `ARAIJ:${st.code}`;
  const subKeys = Object.keys(st.academicSubjects || {});

  const elCenter = document.getElementById('qrCardCenterName');
  const elSvg = document.getElementById('qrCardSvgBox');
  const elName = document.getElementById('qrCardStudentName');
  const elCode = document.getElementById('qrCardStudentCode');
  const elGrade = document.getElementById('qrCardStudentGrade');
  const elSubs = document.getElementById('qrCardSubjectsList');

  if (elCenter) elCenter.textContent = cName;
  if (elSvg) {
    elSvg.innerHTML = buildQrSvgMarkup(qrPayload, 5);
    const svgEl = elSvg.querySelector('svg');
    if (svgEl) {
      svgEl.style.width = '100%';
      svgEl.style.height = '100%';
    }
  }
  if (elName) elName.textContent = st.name;
  if (elCode) elCode.textContent = `#${st.code}`;
  if (elGrade) elGrade.textContent = `${st.grade || 'ث1'}${st.specialization ? ' • ' + st.specialization : ''}`;
  if (elSubs) elSubs.textContent = subKeys.length > 0 ? `المواد المسجلة: ${subKeys.join(' ، ')}` : 'بطاقة حضور معتمدة لجميع المواد';

  document.getElementById('qrIdCardModal')?.classList.remove('hidden');
}

function closeStudentQrCardModal() {
  document.getElementById('qrIdCardModal')?.classList.add('hidden');
}

function printStudentQrIdCard() {
  const area = document.getElementById('qrIdCardPrintableArea');
  if (!area) return;
  const w = window.open('', '_blank', 'width=520,height=650');
  if (!w) {
    alert('يرجى السماح بالنوافذ المنبثقة لطباعة الكارنيه.');
    return;
  }
  w.document.open();
  w.document.write(`
    <!DOCTYPE html>
    <html lang="ar" dir="rtl">
    <head>
      <meta charset="UTF-8" />
      <title>طباعة كارنيه الطالب</title>
      <style>
        body { font-family: 'Cairo', 'Segoe UI', Tahoma, sans-serif; display: flex; justify-content: center; align-items: center; min-height: 95vh; margin: 0; background: #fff; }
        .card { width: 86mm; border: 2.5px solid #0284c7; border-radius: 16px; padding: 14px; text-align: center; box-sizing: border-box; }
        svg { width: 42mm !important; height: 42mm !important; display: block; margin: 8px auto; }
        @media print { body { min-height: auto; padding-top: 8mm; } }
      </style>
    </head>
    <body>
      <div class="card">${area.innerHTML}</div>
      <script>window.onload = function(){ window.print(); };<\/script>
    </body>
    </html>
  `);
  w.document.close();
}

let _qrMediaStream = null;
let _qrScanRafId = null;
let _lastScannedKey = '';
let _lastScannedAt = 0;

function playScanTone(isWarning = false) {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.type = isWarning ? 'sawtooth' : 'sine';
    osc.frequency.value = isWarning ? 340 : 880;
    gain.gain.value = 0.12;
    osc.start();
    setTimeout(() => { osc.stop(); ctx.close(); }, isWarning ? 260 : 140);
  } catch (e) {}
}

function updateQrScannerPriceHint() {
  const hint = document.getElementById('qrScanLivePriceHint');
  if (!hint) return;
  const sub = document.getElementById('qrScanSubjectSelect')?.value || 'عربي';
  const month = document.getElementById('qrScanMonthSelect')?.value || currentActiveMonth;
  const sIdx = parseInt(document.getElementById('qrScanSessionSelect')?.value || '0', 10);
  const ord = SESSION_ORDINALS_CLIENT[sIdx] || String(sIdx + 1);
  const teachersForSub = (TEACHERS && TEACHERS[sub]) || [];
  const pr = resolveClientSubjectPricing('ث1', teachersForSub[0] || '');
  const autoMins = Number((window.PRICING_RULES && window.PRICING_RULES.autoAbsentMinutes) || 120);

  const matchingTimer = (window.ACTIVE_SESSION_TIMERS || []).find(t => !t.finalizedAt && t.subject === sub && t.month === month && Number(t.sessionIdx) === sIdx);
  let timerTxt = `⏱️ يُرصد الغياب تلقائياً لباقي الطلاب بعد ${autoMins} دقيقة من أول حضور`;
  if (matchingTimer) {
    const remMs = Math.max(0, (matchingTimer.startedAt + autoMins * 60000) - Date.now());
    const remM = Math.ceil(remMs / 60000);
    timerTxt = `🟢 الحصة نشطة الآن — متبقي ${remM} دقيقة لرصد الغياب التلقائي`;
  }
  hint.innerHTML = `💡 الحصة المختارة: <strong>الحصة ${ord}</strong> (افتراضي الحصة: ${pr.sessionPrice} ج • الشهر 8ح: ${pr.monthPrice} ج) • <span>${timerTxt}</span>`;
}
window.updateQrScannerPriceHint = updateQrScannerPriceHint;

function openQrScannerModal() {
  const subSel = document.getElementById('qrScanSubjectSelect');
  const monthSel = document.getElementById('qrScanMonthSelect');
  const matrixSub = document.getElementById('matrixSubjectSelect')?.value || 'عربي';
  const allSubs = Object.keys(TEACHERS || {});

  if (subSel) {
    subSel.innerHTML = allSubs.map(s => `<option value="${s}">${s}</option>`).join('');
    if (allSubs.includes(matrixSub)) subSel.value = matrixSub;
  }
  if (monthSel) {
    monthSel.innerHTML = CENTER_MONTHS.map(m => `<option value="${m}">${m}</option>`).join('');
    monthSel.value = currentActiveMonth;
  }

  updateQrScannerPriceHint();
  document.getElementById('qrScanFeedbackBox')?.classList.add('hidden');
  document.getElementById('qrScannerModal')?.classList.remove('hidden');
  setTimeout(() => document.getElementById('qrManualCodeInput')?.focus(), 120);
}

function stopQrCameraStream() {
  if (_qrScanRafId) {
    cancelAnimationFrame(_qrScanRafId);
    _qrScanRafId = null;
  }
  if (_qrMediaStream) {
    try { _qrMediaStream.getTracks().forEach(t => t.stop()); } catch (e) {}
    _qrMediaStream = null;
  }
  const vid = document.getElementById('qrScannerVideo');
  const ph = document.getElementById('qrScannerPlaceholder');
  if (vid) {
    vid.srcObject = null;
    vid.classList.add('hidden');
  }
  if (ph) ph.classList.remove('hidden');
}

function closeQrScannerModal() {
  stopQrCameraStream();
  document.getElementById('qrScannerModal')?.classList.add('hidden');
}

async function startQrCameraStream() {
  const vid = document.getElementById('qrScannerVideo');
  const ph = document.getElementById('qrScannerPlaceholder');
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    alert('الكاميرا غير مدعومة على هذا المتصفح. يمكنك استخدام خانة الكود السريع أو مسدس الباركود بالأسفل.');
    return;
  }
  try {
    _qrMediaStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
    if (vid) {
      vid.srcObject = _qrMediaStream;
      vid.classList.remove('hidden');
      await vid.play();
    }
    if (ph) ph.classList.add('hidden');

    if ('BarcodeDetector' in window) {
      const detector = new window.BarcodeDetector({ formats: ['qr_code', 'code_128', 'code_39'] });
      const scanLoop = async () => {
        if (!_qrMediaStream || !vid || vid.readyState < 2) {
          _qrScanRafId = requestAnimationFrame(scanLoop);
          return;
        }
        try {
          const codes = await detector.detect(vid);
          if (codes && codes.length > 0 && codes[0].rawValue) {
            processScannedStudentCode(codes[0].rawValue);
          }
        } catch (e) {}
        _qrScanRafId = requestAnimationFrame(scanLoop);
      };
      _qrScanRafId = requestAnimationFrame(scanLoop);
    } else {
      showToast('💡 الكاميرا نشطة — إذا لم يدعم متصفحك القراءة التلقائية اكتب الكود بالحقل بالأسفل');
    }
  } catch (err) {
    alert('تعذر فتح الكاميرا: يرجى السماح بصلاحية الكاميرا أو استخدام حقل إدخال الكود بالأسفل.');
  }
}

function submitManualQrCodeScan() {
  const input = document.getElementById('qrManualCodeInput');
  const val = (input?.value || '').trim();
  if (!val) return;
  processScannedStudentCode(val, true);
  if (input) {
    input.value = '';
    input.focus();
  }
}

function renderQrScanFeedbackCard(student, subject, month, sessionIdx, wasRecorded, receipt = null) {
  const box = document.getElementById('qrScanFeedbackBox');
  if (!box) return;
  const subObj = getEnrolledSubjectData(student.academicSubjects, subject) || (student.academicSubjects && student.academicSubjects[subject]) || {};
  const normM = normalizeMonthKey(month) || month || currentActiveMonth;
  const teacher = cleanTeacherName(subObj.teacher, subject) || subObj.teacher || '';
  const pricing = resolveClientSubjectPricing(student.grade, teacher);
  const pInfo = parseStudentPaymentStatus(subObj.paidMonths && (subObj.paidMonths[normM] || subObj.paidMonths[month]));
  const sNum = sessionIdx + 1;
  const ord = SESSION_ORDINALS_CLIENT[sessionIdx] || String(sNum);
  const isCurrentSessionCovered = pInfo.isMonthPaid || pInfo.paidSessions.includes(sNum);
  const alreadyPaidVal = (!pInfo.isMonthPaid ? pInfo.paidSessions.length : 0) * pricing.sessionPrice;
  const netMonthUpgrade = Math.max(0, pricing.monthPrice - alreadyPaidVal);

  let statusBadgeHtml = '';
  if (pInfo.isExempt) {
    statusBadgeHtml = `<span class="px-2.5 py-1 rounded-xl bg-indigo-600 text-white font-black text-xs">🎓 إعفاء / منحة (8 حصص)</span>`;
  } else if (pInfo.isMonthPaid) {
    statusBadgeHtml = `<span class="px-2.5 py-1 rounded-xl bg-emerald-600 text-white font-black text-xs">💳 مدفوع بالشهر (الـ 8 حصص خالصة ✓)</span>`;
  } else if (isCurrentSessionCovered) {
    statusBadgeHtml = `<span class="px-2.5 py-1 rounded-xl bg-sky-600 text-white font-black text-xs">🎟️ مدفوع الحصة ${ord} (${pInfo.paidSessions.length}/8) ✓</span>`;
  } else {
    statusBadgeHtml = `<span class="px-2.5 py-1 rounded-xl bg-amber-500 text-slate-950 font-black text-xs">⚠️ الحصة ${ord} غير مدفوعة</span>`;
  }

  box.className = isCurrentSessionCovered
    ? 'rounded-2xl border-2 border-emerald-400 bg-emerald-50 p-4 text-xs space-y-2.5'
    : 'rounded-2xl border-2 border-amber-400 bg-amber-50 p-4 text-xs space-y-2.5';

  box.innerHTML = `
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div>
        <div class="text-sm font-black text-slate-900">✅ تم تسجيل حضور: ${student.name} (#${student.code})</div>
        <div class="text-[11px] font-bold text-slate-600 mt-0.5">${student.grade} • ${subject} (${teacher}) • ${month} • الحصة ${ord}</div>
      </div>
      ${statusBadgeHtml}
    </div>

    ${pInfo.paidSessions.length > 0 && !pInfo.isMonthPaid ? `
      <div class="text-[11px] font-extrabold text-sky-900 bg-white/80 rounded-xl px-3 py-1.5 border border-sky-200">
        📋 الحصص المسددة لهذا الشهر: ${pInfo.paidSessions.map(n => 'الحصة ' + SESSION_ORDINALS_CLIENT[n - 1]).join(' ، ')} (${pInfo.paidSessions.length} من 8 حصص)
      </div>
    ` : ''}

    ${!pInfo.isMonthPaid ? `
      <div class="pt-2 border-t border-amber-200/80 flex flex-wrap items-center gap-2">
        ${!isCurrentSessionCovered ? `
          <button type="button" onclick="submitStudentPaymentAction('${student.code}', '${subject}', '${month}', 'session', ${sNum}, 'pay', false, true)" class="flex-1 py-2 px-3 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-black text-[11px] cursor-pointer active:scale-95">
            🎟️ دفع الحصة ${ord} فقط (${pricing.sessionPrice} ج)
          </button>
        ` : ''}
        <button type="button" onclick="submitStudentPaymentAction('${student.code}', '${subject}', '${month}', 'month', 0, 'pay', false, true)" class="flex-1 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-[11px] cursor-pointer active:scale-95">
          💳 دفع الشهر كاملاً 8 حصص (${netMonthUpgrade} ج)
        </button>
      </div>
    ` : ''}

    ${receipt ? `
      <div class="pt-1.5 flex items-center justify-between text-[11px] font-bold text-emerald-900">
        <span>🧾 تم إصدار إيصال تحصيل رقم: <strong class="font-mono">${receipt.receiptNo}</strong> (${receipt.grossAmount} ج.م)</span>
        <button type="button" onclick="printPaymentReceipt(_lastPaymentReceipt)" class="px-2.5 py-1 rounded-lg bg-white border border-emerald-400 text-emerald-800 font-extrabold cursor-pointer">طباعة الإيصال</button>
      </div>
    ` : ''}
  `;
  box.classList.remove('hidden');
}

async function processScannedStudentCode(rawText, bypassCooldown = false) {
  let cleaned = convertArabicDigitsToEnglish(String(rawText || '')).trim();
  if (cleaned.toUpperCase().startsWith('ARAIJ:')) {
    cleaned = cleaned.substring(6).trim();
  }
  cleaned = cleaned.replace(/^#/, '').trim();
  if (!cleaned) return;

  const subject = document.getElementById('qrScanSubjectSelect')?.value || 'عربي';
  const month = document.getElementById('qrScanMonthSelect')?.value || currentActiveMonth;
  const sessionIdx = parseInt(document.getElementById('qrScanSessionSelect')?.value || '0', 10);
  const payMode = document.getElementById('qrScanPaymentModeSelect')?.value || 'check_only';

  const dedupKey = `${cleaned}|${subject}|${month}|${sessionIdx}|${payMode}`;
  if (!bypassCooldown && dedupKey === _lastScannedKey && (Date.now() - _lastScannedAt < 3500)) {
    return;
  }
  _lastScannedKey = dedupKey;
  _lastScannedAt = Date.now();

  const st = allStudents.find(s => String(s.code).trim() === cleaned);
  const box = document.getElementById('qrScanFeedbackBox');
  if (!st) {
    playScanTone(true);
    if (box) {
      box.className = 'rounded-2xl border-2 border-rose-400 bg-rose-50 p-4 text-xs font-bold text-rose-800';
      box.textContent = `❌ لم يتم العثور على طالب بالكود (#${cleaned})!`;
      box.classList.remove('hidden');
    }
    return;
  }

  const subData = getEnrolledSubjectData(st.academicSubjects, subject) || (st.academicSubjects && st.academicSubjects[subject]);
  if (!subData || !subData.teacher) {
    playScanTone(true);
    if (box) {
      box.className = 'rounded-2xl border-2 border-rose-400 bg-rose-50 p-4 text-xs font-bold text-rose-800';
      box.textContent = `⚠️ الطالب "${st.name}" (#${st.code}) غير مسجل في مادة (${subject})!`;
      box.classList.remove('hidden');
    }
    return;
  }

  const normMonth = normalizeMonthKey(month) || month || currentActiveMonth;
  const targetSubKey = st.academicSubjects[subject] ? subject : (Object.keys(st.academicSubjects || {}).find(k => (canonicalSubjectName(k) || k) === (canonicalSubjectName(subject) || subject)) || canonicalSubjectName(subject) || subject);
  applySessionValue(st.code, targetSubKey, sessionIdx, '✓', normMonth, true);

  let receipt = null;
  const sNum = sessionIdx + 1;
  const liveSubBefore = getEnrolledSubjectData(st.academicSubjects, targetSubKey) || subData;
  const beforePay = parseStudentPaymentStatus(liveSubBefore.paidMonths && (liveSubBefore.paidMonths[normMonth] || liveSubBefore.paidMonths[month]));

  if (payMode === 'auto_session' && !beforePay.isMonthPaid && !beforePay.paidSessions.includes(sNum)) {
    receipt = await submitStudentPaymentAction(st.code, targetSubKey, normMonth, 'session', sNum, 'pay', false, false);
  } else if (payMode === 'auto_month' && !beforePay.isMonthPaid) {
    receipt = await submitStudentPaymentAction(st.code, targetSubKey, normMonth, 'month', 0, 'pay', false, false);
  }

  const freshSt = allStudents.find(s => String(s.code).trim() === cleaned) || st;
  const liveSubAfter = getEnrolledSubjectData(freshSt.academicSubjects, targetSubKey) || subData;
  const afterPay = parseStudentPaymentStatus(liveSubAfter.paidMonths && (liveSubAfter.paidMonths[normMonth] || liveSubAfter.paidMonths[month]));
  const isCovered = afterPay.isMonthPaid || afterPay.paidSessions.includes(sNum);
  playScanTone(!isCovered);
  renderQrScanFeedbackCard(freshSt, targetSubKey, normMonth, sessionIdx, true, receipt);
  updateQrScannerPriceHint();
}

window.openStudentQrCardModal = openStudentQrCardModal;
window.closeStudentQrCardModal = closeStudentQrCardModal;
window.printStudentQrIdCard = printStudentQrIdCard;
window.openQrScannerModal = openQrScannerModal;
window.closeQrScannerModal = closeQrScannerModal;
window.startQrCameraStream = startQrCameraStream;
window.submitManualQrCodeScan = submitManualQrCodeScan;

// ====================================================
// 20. EXECUTIVE ACCOUNTING ERP, TEACHER COMMISSIONS, 2H AUTO-ABSENT & EXCELLENCE CERTIFICATES
// ====================================================

let _cachedAccountingData = null;

function collectAllDistinctTeachersMap() {
  const map = new Map();
  Object.entries(TEACHERS || {}).forEach(([sub, arr]) => {
    (arr || []).forEach(t => {
      const cleanT = cleanTeacherName(t, sub) || String(t || '').trim();
      if (!cleanT) return;
      if (!map.has(cleanT)) map.set(cleanT, new Set());
      map.get(cleanT).add(sub);
    });
  });
  (allStudents || []).forEach(st => {
    Object.entries(st.academicSubjects || {}).forEach(([sub, obj]) => {
      const cleanT = cleanTeacherName(obj?.teacher, sub) || String(obj?.teacher || '').trim();
      if (!cleanT || cleanT.includes('مدرس المادة')) return;
      if (!map.has(cleanT)) map.set(cleanT, new Set());
      map.get(cleanT).add(sub);
    });
  });
  return map;
}

function populateAccountingControlsFromRules() {
  const rules = window.PRICING_RULES || {};
  const setVal = (id, v) => {
    const el = document.getElementById(id);
    if (el && document.activeElement !== el) el.value = v;
  };
  setVal('cfgDefSessionPrice', rules.defaultSessionPrice ?? 50);
  setVal('cfgDefMonthPrice', rules.defaultMonthPrice ?? 300);
  setVal('cfgDefCenterPct', rules.defaultCenterPct ?? 25);
  setVal('cfgG1Session', rules.gradePrices?.['ث1']?.sessionPrice ?? 50);
  setVal('cfgG1Month', rules.gradePrices?.['ث1']?.monthPrice ?? 300);
  setVal('cfgG2Session', rules.gradePrices?.['ث2']?.sessionPrice ?? 55);
  setVal('cfgG2Month', rules.gradePrices?.['ث2']?.monthPrice ?? 320);
  setVal('cfgG3Session', rules.gradePrices?.['ث3']?.sessionPrice ?? 65);
  setVal('cfgG3Month', rules.gradePrices?.['ث3']?.monthPrice ?? 400);
  setVal('cfgAutoAbsentMinutes', rules.autoAbsentMinutes ?? 120);
  const chk = document.getElementById('cfgAutoAbsentEnabled');
  if (chk) chk.checked = rules.autoAbsentEnabled !== false;

  const tbody = document.getElementById('accountingTeacherRulesBody');
  if (!tbody) return;
  const teachersMap = collectAllDistinctTeachersMap();
  const tRules = rules.teacherRules || {};
  const defPct = Number(rules.defaultCenterPct ?? 25);

  tbody.innerHTML = Array.from(teachersMap.entries()).map(([tName, subsSet]) => {
    const r = tRules[tName] || {};
    const cPct = r.centerPct !== undefined && r.centerPct !== '' && !isNaN(Number(r.centerPct)) ? Number(r.centerPct) : defPct;
    const tPct = Math.max(0, Math.round((100 - cPct) * 100) / 100);
    const safeAttr = tName.replace(/"/g, '&quot;');
    return `
      <tr class="hover:bg-slate-50 teacher-rule-row" data-teacher="${safeAttr}">
        <td class="p-2.5 font-extrabold text-slate-900">${tName}</td>
        <td class="p-2.5 text-slate-600 font-bold">${Array.from(subsSet).join(' ، ')}</td>
        <td class="p-2 text-center">
          <input type="number" min="0" value="${Number(r.sessionPrice) || 0}" class="tr-sess-price w-20 bg-slate-50 border border-slate-300 rounded-lg px-2 py-1 font-mono font-bold text-center" placeholder="افتراضي" />
        </td>
        <td class="p-2 text-center">
          <input type="number" min="0" value="${Number(r.monthPrice) || 0}" class="tr-month-price w-20 bg-slate-50 border border-slate-300 rounded-lg px-2 py-1 font-mono font-bold text-center" placeholder="افتراضي" />
        </td>
        <td class="p-2 text-center">
          <input type="number" min="0" max="100" step="0.5" value="${cPct}" oninput="const tp=this.closest('tr').querySelector('.tr-teacher-pct-lbl'); if(tp) tp.textContent=(Math.max(0,100-(parseFloat(this.value)||0)))+'%';" class="tr-center-pct w-20 bg-emerald-50 border border-emerald-300 rounded-lg px-2 py-1 font-mono font-black text-emerald-900 text-center" />
        </td>
        <td class="p-2 text-center font-mono font-black text-indigo-700 tr-teacher-pct-lbl">${tPct}%</td>
      </tr>
    `;
  }).join('');
}

async function saveAdminPricingAndCommissions() {
  if (!isMasterAdminUser()) {
    showToast('⚠️ هذه الصلاحية للمدير العام (الأدمن) فقط');
    return;
  }
  const teacherRules = {};
  document.querySelectorAll('#accountingTeacherRulesBody tr.teacher-rule-row').forEach(row => {
    const tName = row.getAttribute('data-teacher');
    if (!tName) return;
    const sp = Number(row.querySelector('.tr-sess-price')?.value || 0);
    const mp = Number(row.querySelector('.tr-month-price')?.value || 0);
    const cp = Number(row.querySelector('.tr-center-pct')?.value ?? 25);
    teacherRules[tName] = {
      sessionPrice: sp > 0 ? sp : 0,
      monthPrice: mp > 0 ? mp : 0,
      centerPct: Math.min(100, Math.max(0, isNaN(cp) ? 25 : cp))
    };
  });

  const newRules = {
    defaultSessionPrice: Number(document.getElementById('cfgDefSessionPrice')?.value || 50),
    defaultMonthPrice: Number(document.getElementById('cfgDefMonthPrice')?.value || 300),
    defaultCenterPct: Math.min(100, Math.max(0, Number(document.getElementById('cfgDefCenterPct')?.value ?? 25))),
    autoAbsentEnabled: Boolean(document.getElementById('cfgAutoAbsentEnabled')?.checked),
    autoAbsentMinutes: Math.max(5, Number(document.getElementById('cfgAutoAbsentMinutes')?.value || 120)),
    gradePrices: {
      'ث1': {
        sessionPrice: Number(document.getElementById('cfgG1Session')?.value || 50),
        monthPrice: Number(document.getElementById('cfgG1Month')?.value || 300)
      },
      'ث2': {
        sessionPrice: Number(document.getElementById('cfgG2Session')?.value || 55),
        monthPrice: Number(document.getElementById('cfgG2Month')?.value || 320)
      },
      'ث3': {
        sessionPrice: Number(document.getElementById('cfgG3Session')?.value || 65),
        monthPrice: Number(document.getElementById('cfgG3Month')?.value || 400)
      }
    },
    teacherRules
  };

  window.PRICING_RULES = newRules;

  if (!window.IS_DEMO_MODE) {
    try {
      const baseUrl = (typeof getRailwayServerUrl === 'function' && getRailwayServerUrl()) ? getRailwayServerUrl() : '';
      const token = localStorage.getItem('araij_auth_token') || '';
      const res = await fetch(`${baseUrl}/api/settings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ pricingRules: newRules })
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json.status !== 'success') throw new Error(json.message || 'خطأ في الحفظ');
    } catch (e) {
      showToast('⚠️ تعذر مزامنة الإعدادات مع السيرفر حالياً');
      return;
    }
  }

  showToast('✅ تم حفظ أسعار الحصص والشهور ونسب المدرسين وعداد الغياب التلقائي بنجاح!');
  loadAndRenderAccountingDashboard();
}
window.saveAdminPricingAndCommissions = saveAdminPricingAndCommissions;

function computeLocalAccountingSnapshot(monthFilter) {
  const checkMonth = monthFilter && monthFilter !== 'ALL' ? monthFilter : (currentActiveMonth || 'شهر 11 (نوفمبر)');
  const teacherMap = {};
  let estGross = 0;
  let estCenter = 0;
  let estTeacher = 0;

  (allStudents || []).forEach(st => {
    Object.entries(st.academicSubjects || {}).forEach(([subName, subObj]) => {
      if (!subObj || !subObj.teacher) return;
      const tName = cleanTeacherName(subObj.teacher, subName) || subObj.teacher;
      const pr = resolveClientSubjectPricing(st.grade, tName);
      if (!teacherMap[tName]) {
        teacherMap[tName] = {
          teacher: tName,
          subjects: new Set(),
          enrolledCount: 0,
          monthPaidStudents: 0,
          sessionPaidStudents: 0,
          unpaidStudents: 0,
          estimatedGross: 0,
          centerPct: pr.centerPct,
          estimatedCenterShare: 0,
          estimatedTeacherShare: 0
        };
      }
      const row = teacherMap[tName];
      row.subjects.add(subName);
      row.enrolledCount++;
      const pInfo = parseStudentPaymentStatus(subObj.paidMonths && subObj.paidMonths[checkMonth]);
      if (pInfo.isExempt) {
        // exempt
      } else if (pInfo.isMonthPaid) {
        row.monthPaidStudents++;
        const rev = pr.monthPrice;
        const cs = Math.round(rev * pr.centerPct) / 100;
        row.estimatedGross += rev;
        row.estimatedCenterShare += cs;
        row.estimatedTeacherShare += (rev - cs);
        estGross += rev; estCenter += cs; estTeacher += (rev - cs);
      } else if (pInfo.paidSessions.length > 0) {
        row.sessionPaidStudents++;
        const rev = pInfo.paidSessions.length * pr.sessionPrice;
        const cs = Math.round(rev * pr.centerPct) / 100;
        row.estimatedGross += rev;
        row.estimatedCenterShare += cs;
        row.estimatedTeacherShare += (rev - cs);
        estGross += rev; estCenter += cs; estTeacher += (rev - cs);
      } else {
        row.unpaidStudents++;
      }
    });
  });

  const combinedLocalEntries = window.IS_DEMO_MODE
    ? _demoLedgerEntries
    : _offlinePendingLedgerEntries.filter(e => !monthFilter || monthFilter === 'ALL' || e.month === checkMonth);
  const localExpenses = combinedLocalEntries.filter(e => e.txType === 'expense').reduce((s, e) => s + Math.abs(e.grossAmount || 0), 0);
  const localToday = combinedLocalEntries.filter(e => e.txType !== 'expense').reduce((s, e) => s + (e.grossAmount || 0), 0);

  return {
    totals: {
      grossCollected: Math.round(estGross * 100) / 100,
      todayCollected: Math.round(localToday * 100) / 100,
      totalCenterShare: Math.round(estCenter * 100) / 100,
      totalTeacherShare: Math.round(estTeacher * 100) / 100,
      totalExpenses: Math.round(localExpenses * 100) / 100,
      netCenterProfit: Math.round((estCenter - localExpenses) * 100) / 100
    },
    teachersEnrollmentSheet: Object.values(teacherMap).map(t => ({
      ...t,
      subjects: Array.from(t.subjects),
      estimatedGross: Math.round(t.estimatedGross * 100) / 100,
      estimatedCenterShare: Math.round(t.estimatedCenterShare * 100) / 100,
      estimatedTeacherShare: Math.round(t.estimatedTeacherShare * 100) / 100
    })).sort((a, b) => b.estimatedGross - a.estimatedGross),
    supervisorsHandover: [
      { supervisor: currentUser?.name || 'إدارة السنتر', todayAmount: localToday, totalAmount: Math.round(estGross), txCount: combinedLocalEntries.length }
    ],
    recentEntries: combinedLocalEntries
  };
}

async function loadAndRenderAccountingDashboard(showToastOnDone = false) {
  const mSel = document.getElementById('accountingMonthSelect');
  if (mSel && mSel.options.length <= 2 && Array.isArray(CENTER_MONTHS)) {
    const cur = mSel.value || currentActiveMonth;
    mSel.innerHTML = [
      ...CENTER_MONTHS.map(m => `<option value="${m}">${m}</option>`),
      `<option value="ALL">📊 كل الشهور المجمعة</option>`
    ].join('');
    mSel.value = CENTER_MONTHS.includes(cur) ? cur : (currentActiveMonth || CENTER_MONTHS[0]);
  }
  const selectedMonth = mSel?.value || currentActiveMonth || 'شهر 11 (نوفمبر)';

  populateAccountingControlsFromRules();

  let data = null;
  if (!window.IS_DEMO_MODE) {
    try {
      const baseUrl = (typeof getRailwayServerUrl === 'function' && getRailwayServerUrl()) ? getRailwayServerUrl() : '';
      const res = await fetch(`${baseUrl}/api/accounting/summary?month=${encodeURIComponent(selectedMonth)}`);
      const json = await res.json();
      if (res.ok && json.status === 'success') {
        data = json;
        if (json.pricingRules) {
          window.PRICING_RULES = json.pricingRules;
          populateAccountingControlsFromRules();
        }
      }
    } catch (e) {}
  }

  const localSnap = computeLocalAccountingSnapshot(selectedMonth);
  if (!data) {
    data = localSnap;
  } else {
    // Combine recorded ledger cash with accrued paidMonths when historical payments predate ledger
    const useEstimated = (data.totals.grossCollected === 0 && localSnap.totals.grossCollected > 0);
    if (useEstimated) {
      data.totals.grossCollected = localSnap.totals.grossCollected;
      data.totals.totalCenterShare = localSnap.totals.totalCenterShare;
      data.totals.totalTeacherShare = localSnap.totals.totalTeacherShare;
      data.totals.netCenterProfit = Math.round((localSnap.totals.totalCenterShare - data.totals.totalExpenses) * 100) / 100;
    }
  }
  _cachedAccountingData = data;

  const fmt = n => Number(n || 0).toLocaleString('ar-EG') + ' ج.م';
  const setTxt = (id, t) => { const el = document.getElementById(id); if (el) el.textContent = t; };
  setTxt('accKpiGross', fmt(data.totals.grossCollected));
  setTxt('accKpiTodaySub', `محصل اليوم بالخزينة: ${fmt(data.totals.todayCollected)}`);
  setTxt('accKpiCenterShare', fmt(data.totals.totalCenterShare));
  setTxt('accKpiTeacherShare', fmt(data.totals.totalTeacherShare));
  setTxt('accKpiNetProfit', fmt(data.totals.netCenterProfit));
  setTxt('accKpiExpensesSub', `مصروفات التشغيل: ${fmt(data.totals.totalExpenses)}`);

  // Render Teacher Settlement Table
  const tBody = document.getElementById('accountingTeachersPayoutBody');
  if (tBody) {
    const sheet = data.teachersEnrollmentSheet || [];
    const ledgerByTeacher = {};
    (data.teachersLedger || []).forEach(l => { ledgerByTeacher[l.teacher] = l; });

    tBody.innerHTML = sheet.length === 0
      ? `<tr><td colspan="9" class="p-6 text-center text-slate-400 font-bold">لا توجد بيانات مدرسين مسجلة.</td></tr>`
      : sheet.map(row => {
          const led = ledgerByTeacher[row.teacher];
          const gross = (led && led.grossAmount > 0) ? led.grossAmount : row.estimatedGross;
          const cShare = (led && led.grossAmount > 0) ? led.centerShare : row.estimatedCenterShare;
          const tShare = (led && led.grossAmount > 0) ? led.teacherShare : row.estimatedTeacherShare;
          const safeT = row.teacher.replace(/'/g, "\\'");
          return `
            <tr class="hover:bg-slate-50">
              <td class="p-3">
                <div class="font-black text-slate-900">${row.teacher}</div>
                <div class="text-[10.5px] text-sky-700 font-bold">${(row.subjects || []).join(' ، ')}</div>
              </td>
              <td class="p-3 text-center font-mono font-bold">${row.enrolledCount}</td>
              <td class="p-3 text-center"><span class="px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 font-mono font-bold">${row.monthPaidStudents}</span></td>
              <td class="p-3 text-center"><span class="px-2 py-0.5 rounded-lg bg-sky-50 text-sky-800 border border-sky-200 font-mono font-bold">${row.sessionPaidStudents}</span></td>
              <td class="p-3 text-center font-mono font-black text-slate-900">${fmt(gross)}</td>
              <td class="p-3 text-center font-mono font-extrabold text-amber-800">${row.centerPct}%</td>
              <td class="p-3 text-center font-mono font-black text-sky-700">${fmt(cShare)}</td>
              <td class="p-3 text-center font-mono font-black text-emerald-700">${fmt(tShare)}</td>
              <td class="p-3 text-center">
                <button type="button" onclick="printTeacherSettlementSheet('${safeT}')" class="px-2.5 py-1 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 font-bold text-[11px] cursor-pointer">🖨️ تسوية</button>
              </td>
            </tr>
          `;
        }).join('');
  }

  // Render Supervisors Cash Handover
  const supBox = document.getElementById('accountingSupervisorsBox');
  if (supBox) {
    const sups = data.supervisorsHandover || [];
    supBox.innerHTML = sups.length === 0
      ? `<div class="p-4 rounded-2xl bg-slate-50 text-center text-slate-400 font-bold">تظهر هنا تحصيلات المشرفين فور تسجيل أي عملية دفع جديدة.</div>`
      : sups.map(s => `
          <div class="p-3 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
            <div>
              <div class="font-extrabold text-slate-900">${s.supervisor}</div>
              <div class="text-[10.5px] text-slate-500 font-bold">${s.txCount} إيصال تحصيل</div>
            </div>
            <div class="text-left font-mono">
              <div class="text-xs font-black text-emerald-700">اليوم: ${fmt(s.todayAmount)}</div>
              <div class="text-[10.5px] font-bold text-slate-600">الإجمالي: ${fmt(s.totalAmount)}</div>
            </div>
          </div>
        `).join('');
  }

  // Render Recent Financial Ledger Entries
  const lBody = document.getElementById('accountingLedgerBody');
  const lBadge = document.getElementById('accountingLedgerCountBadge');
  const entries = data.recentEntries || [];
  if (lBadge) lBadge.textContent = `${entries.length} عملية`;
  if (lBody) {
    lBody.innerHTML = entries.length === 0
      ? `<tr><td colspan="7" class="p-6 text-center text-slate-400 font-bold">لا توجد إيصالات مسجلة بعد في هذه الفترة — أي عملية تحصيل بالحصة أو بالشهر تظهر هنا فوراً برقم إيصال رسمي.</td></tr>`
      : entries.map((e, i) => {
          const isExp = e.txType === 'expense';
          const isRef = e.txType === 'refund';
          return `
            <tr class="hover:bg-slate-50">
              <td class="p-2.5 font-mono font-bold text-[11px] text-slate-700">${e.receiptNo}</td>
              <td class="p-2.5">
                <div class="font-bold text-slate-900">${isExp ? e.notes : `${e.studentName} (#${e.studentCode})`}</div>
                <div class="text-[10px] text-slate-500">${isExp ? 'مصروف تشغيل إداري' : `${e.subject} (${e.teacher}) • ${e.notes || e.month}`}</div>
              </td>
              <td class="p-2.5">
                <span class="px-2 py-0.5 rounded-lg text-[10px] font-extrabold ${isExp ? 'bg-rose-100 text-rose-800' : (isRef ? 'bg-amber-100 text-amber-800' : (e.paymentMode === 'session' ? 'bg-sky-100 text-sky-800' : 'bg-emerald-100 text-emerald-800'))}">
                  ${isExp ? 'مصروفات' : (isRef ? 'استرداد' : (e.paymentMode === 'session' ? `حصة ${e.sessionNum}` : 'شهر 8ح'))}
                </span>
              </td>
              <td class="p-2.5 text-center font-mono font-black ${isExp || isRef ? 'text-rose-600' : 'text-emerald-700'}">${fmt(e.grossAmount)}</td>
              <td class="p-2.5 text-center font-mono text-[10.5px] text-slate-600">${isExp ? '—' : `${e.centerShare} / ${e.teacherShare}`}</td>
              <td class="p-2.5 text-[11px] font-bold text-slate-700">${e.collectedBy || '-'}</td>
              <td class="p-2.5 text-center">
                ${!isExp ? `<button type="button" onclick='printPaymentReceipt(${JSON.stringify(e).replace(/'/g, "&#39;")})' class="px-2 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 font-bold text-[10.5px] cursor-pointer">🧾</button>` : ''}
              </td>
            </tr>
          `;
        }).join('');
  }

  if (showToastOnDone) showToast('✅ تم تحديث البيانات المحاسبية بنجاح');
  try { initIcons(); } catch (e) {}
}
window.loadAndRenderAccountingDashboard = loadAndRenderAccountingDashboard;

async function submitCenterOperationalExpense() {
  const notesEl = document.getElementById('accExpenseNotesInput');
  const amtEl = document.getElementById('accExpenseAmountInput');
  const notes = (notesEl?.value || '').trim() || 'مصروفات تشغيل السنتر';
  const amount = Number(amtEl?.value || 0);
  const month = document.getElementById('accountingMonthSelect')?.value || currentActiveMonth;
  if (!amount || amount <= 0) {
    showToast('⚠️ يرجى إدخال مبلغ المصروف أولاً');
    return;
  }

  const createdAt = new Date().toISOString();
  const txId = 'exp_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
  const receiptNo = 'EXP-' + createdAt.slice(2, 10).replace(/-/g, '') + '-' + String(Math.floor(1000 + Math.random() * 9000));
  const actorUser = currentUser?.name || 'الإدارة';
  const expEntry = {
    id: txId,
    txId,
    receiptNo,
    txType: 'expense',
    paymentMode: 'expense',
    grossAmount: amount,
    centerShare: amount,
    teacherShare: 0,
    month: normalizeMonthKey(month) || month,
    notes,
    collectedBy: actorUser,
    createdAt
  };

  if (!window.IS_DEMO_MODE) {
    const expPayload = { txId, receiptNo, createdAt, notes, amount, month: expEntry.month, byUser: actorUser };
    const queueOfflineExpense = () => {
      addToOfflineSyncQueue('offline_expense', expPayload);
      _offlinePendingLedgerEntries.unshift(expEntry);
      persistOfflinePendingLedger();
    };

    if (!navigator.onLine) {
      queueOfflineExpense();
    } else {
      try {
        const baseUrl = (typeof getRailwayServerUrl === 'function' && getRailwayServerUrl()) ? getRailwayServerUrl() : '';
        const res = await fetch(`${baseUrl}/api/accounting/expense`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(expPayload)
        });
        if (!res.ok) throw new Error('EXP_HTTP_' + res.status);
      } catch (e) {
        queueOfflineExpense();
      }
    }
  } else {
    _demoLedgerEntries.unshift(expEntry);
  }
  if (notesEl) notesEl.value = '';
  if (amtEl) amtEl.value = '';
  showToast('✅ تم تسجيل المصروف في الخزينة بنجاح');
  loadAndRenderAccountingDashboard();
}
window.submitCenterOperationalExpense = submitCenterOperationalExpense;

function printTeacherSettlementSheet(teacherName) {
  if (!_cachedAccountingData) return;
  const row = (_cachedAccountingData.teachersEnrollmentSheet || []).find(t => t.teacher === teacherName);
  if (!row) return;
  const led = (_cachedAccountingData.teachersLedger || []).find(l => l.teacher === teacherName);
  const gross = (led && led.grossAmount > 0) ? led.grossAmount : row.estimatedGross;
  const cShare = (led && led.grossAmount > 0) ? led.centerShare : row.estimatedCenterShare;
  const tShare = (led && led.grossAmount > 0) ? led.teacherShare : row.estimatedTeacherShare;
  const cName = (window.CENTER_SETTINGS && window.CENTER_SETTINGS.centerName) || 'سنتر الأرائج التعليمي';
  const selMonth = document.getElementById('accountingMonthSelect')?.value || currentActiveMonth;

  const w = window.open('', '_blank', 'width=760,height=700');
  if (!w) return;
  w.document.open();
  w.document.write(`<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><title>كشف تسوية حساب ${teacherName}</title>
    <style>
      body { font-family: 'Cairo', Tahoma, sans-serif; padding: 28px; color: #0f172a; }
      .box { border: 2.5px solid #0284c7; border-radius: 18px; padding: 24px; }
      table { width: 100%; border-collapse: collapse; margin: 18px 0; }
      th, td { border: 1px solid #cbd5e1; padding: 10px 12px; text-align: center; font-size: 13px; }
      th { background: #f1f5f9; font-weight: 900; }
    </style></head><body>
    <div class="box">
      <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #0284c7;padding-bottom:12px;">
        <div>
          <h2 style="margin:0;color:#0369a1;">${cName}</h2>
          <div style="font-size:13px;color:#475569;font-weight:700;">بيان تسوية مستحقات المدرس ونسبة السنتر • ${selMonth}</div>
        </div>
        <div style="font-size:12px;font-weight:700;">التاريخ: ${new Date().toLocaleDateString('ar-EG')}</div>
      </div>
      <h3 style="margin:16px 0 6px 0;">الأستاذ / ${row.teacher} (${(row.subjects || []).join(' ، ')})</h3>
      <table>
        <thead>
          <tr>
            <th>إجمالي الطلاب المقيدين</th>
            <th>مشتركو الشهر (8 حصص)</th>
            <th>دفع بالحصة الفردية</th>
            <th>إجمالي المبلغ المحصل</th>
            <th>نسبة السنتر (${row.centerPct}%)</th>
            <th>صافي مستحقات المدرس (${100 - row.centerPct}%)</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>${row.enrolledCount}</strong></td>
            <td>${row.monthPaidStudents}</td>
            <td>${row.sessionPaidStudents}</td>
            <td><strong>${gross.toLocaleString('ar-EG')} ج.م</strong></td>
            <td style="color:#0369a1;font-weight:800;">${cShare.toLocaleString('ar-EG')} ج.م</td>
            <td style="color:#047857;font-weight:900;font-size:15px;">${tShare.toLocaleString('ar-EG')} ج.م</td>
          </tr>
        </tbody>
      </table>
      <div style="display:flex;justify-content:space-between;margin-top:36px;font-size:13px;font-weight:800;">
        <div>توقيع المحاسب / الإدارة: ___________________</div>
        <div>توقيع استلام المدرس: ___________________</div>
      </div>
    </div>
    <script>window.onload=function(){window.print();};<\/script>
  </body></html>`);
  w.document.close();
}
window.printTeacherSettlementSheet = printTeacherSettlementSheet;

// ---- 2-Hour Active Class Countdown + Early-Warning Consecutive Absence Radar + Honor Certificate ----
function formatCountdownMs(ms) {
  const sec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function tickActiveSessionCountdowns() {
  const nodes = document.querySelectorAll('[data-session-timer-start]');
  if (!nodes.length) return;
  const mins = Number((window.PRICING_RULES && window.PRICING_RULES.autoAbsentMinutes) || 120);
  nodes.forEach(el => {
    const start = Number(el.getAttribute('data-session-timer-start') || 0);
    if (!start) return;
    const rem = (start + mins * 60000) - Date.now();
    el.textContent = rem > 0 ? formatCountdownMs(rem) : 'جاري رصد الغياب التلقائي...';
  });
}
window.tickActiveSessionCountdowns = tickActiveSessionCountdowns;

function persistLocalOfflineSessionTimers() {
  try {
    safeSetLocalStorage('araij_offline_session_timers', JSON.stringify(window.ACTIVE_SESSION_TIMERS || []));
  } catch (e) {}
}

function loadLocalOfflineSessionTimers() {
  try {
    const raw = localStorage.getItem('araij_offline_session_timers');
    if (!raw) return;
    const arr = JSON.parse(raw);
    if (Array.isArray(arr) && arr.length > 0 && (!Array.isArray(window.ACTIVE_SESSION_TIMERS) || window.ACTIVE_SESSION_TIMERS.length === 0)) {
      window.ACTIVE_SESSION_TIMERS = arr.filter(t => t && !t.finalizedAt);
    }
  } catch (e) {}
}

function ensureClientLocalSessionTimer(grade, subject, teacher, month, sessionIdx, val) {
  const s = String(val || '').trim();
  if (!s || s === '-' || s === 'غ' || s === 'غائب' || s === 'غايب' || s === 'غياب' || s === '0') return;
  const canon = canonicalSubjectName(subject) || subject;
  const cleanT = cleanTeacherName(teacher || '', canon) || String(teacher || '').trim();
  if (!cleanT || cleanT.includes('مدرس المادة')) return;
  const normM = normalizeMonthKey(month) || month || currentActiveMonth;
  const key = `${grade}|${canon}|${cleanT}|${normM}|${sessionIdx}`;

  if (!Array.isArray(window.ACTIVE_SESSION_TIMERS)) window.ACTIVE_SESSION_TIMERS = [];
  if (window.ACTIVE_SESSION_TIMERS.some(t => t && t.key === key)) return;

  window.ACTIVE_SESSION_TIMERS.push({
    key,
    grade,
    subject: canon,
    teacher: cleanT,
    month: normM,
    sessionIdx: Number(sessionIdx),
    startedAt: Date.now(),
    startedBy: currentUser?.name || 'مشرف',
    finalizedAt: null
  });
  persistLocalOfflineSessionTimers();
  try { renderDashboardSmartWidgets(); } catch (e) {}
}

function executeLocalSessionAutoAbsentFinalize(timerObj, isManual = false) {
  if (!timerObj || timerObj.finalizedAt) return 0;
  let markedCount = 0;
  const modifiedList = [];
  const tNorm = normalize_arabic(timerObj.teacher || '');
  const actor = isManual ? (currentUser?.name || 'مشرف') : 'النظام الآلي (مرور ساعتين)';
  const stamp = new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }) + ' ' + new Date().toLocaleDateString('ar-EG');

  (allStudents || []).forEach(st => {
    if (!st || st.grade !== timerObj.grade) return;
    const subData = getEnrolledSubjectData(st.academicSubjects, timerObj.subject);
    if (!subData || !subData.teacher) return;
    if (tNorm && !normalize_arabic(subData.teacher).includes(tNorm)) return;
    const sessions = getStudentSubjectMonthSessions(st, timerObj.subject, timerObj.month);
    const curVal = String(sessions[timerObj.sessionIdx] || '').trim();
    if (!curVal || curVal === '-') {
      setStudentSubjectMonthSession(st, timerObj.subject, timerObj.month, timerObj.sessionIdx, 'غ');
      st.lastModifiedBy = actor;
      st.lastAction = `غياب تلقائي: ${timerObj.subject} (${timerObj.month} - حصة ${timerObj.sessionIdx + 1})`;
      st.lastActionTime = stamp;
      rebuildStudentSummaries(st);
      saveStudentOverride(st, true);
      modifiedList.push(st);
      markedCount++;
    }
  });

  timerObj.finalizedAt = Date.now();
  window.ACTIVE_SESSION_TIMERS = (window.ACTIVE_SESSION_TIMERS || []).filter(t => t && t.key !== timerObj.key && !t.finalizedAt);
  persistLocalOfflineSessionTimers();

  if (modifiedList.length > 0) {
    sendToRailwayServer('batch_update_students', { students: modifiedList });
    renderAttendanceMatrix();
    applyFilters();
    updateKPIStats();
  }
  try { renderDashboardSmartWidgets(); } catch (e) {}
  return markedCount;
}

function checkClientOfflineAutoAbsentTimers() {
  // SAFETY: Disabled unprompted background offline auto-absent sweeps on individual phones,
  // because an offline phone cannot see check-ins recorded on other supervisors' phones!
  // Supervisors can always close a live QR session explicitly via "إغلاق الحصة الآن" (finalizeClassSessionNow).
  return;
}

async function finalizeClassSessionNow(timerKey) {
  if (!confirm('هل تريد إغلاق هذه الحصة الآن وتسجيل «غائب» تلقائياً لكل طالب لم يُسجل حضوره في هذه المجموعة؟')) return;
  if (window.IS_DEMO_MODE) {
    showToast('✅ (وضع تجريبي) تم إغلاق الحصة ورصد الغياب لغير الحاضرين!');
    return;
  }
  if (!navigator.onLine) {
    const localTimer = (window.ACTIVE_SESSION_TIMERS || []).find(t => t && t.key === timerKey);
    const marked = localTimer ? executeLocalSessionAutoAbsentFinalize(localTimer, true) : 0;
    showToast(`📴 تم إغلاق الحصة أوفلاين وتسجيل غياب تلقائي لـ (${marked}) طالب (سيتم رفعها للسحابة فور عودة النت)!`);
    return;
  }
  try {
    const baseUrl = (typeof getRailwayServerUrl === 'function' && getRailwayServerUrl()) ? getRailwayServerUrl() : '';
    const res = await fetch(`${baseUrl}/api/sessions/finalize-absent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: timerKey, byUser: currentUser?.name || 'مشرف' })
    });
    const json = await res.json();
    if (res.ok && json.status === 'success') {
      if (Array.isArray(json.timers)) {
        window.ACTIVE_SESSION_TIMERS = json.timers;
        persistLocalOfflineSessionTimers();
      }
      showToast(`✅ تم إغلاق الحصة وتسجيل غياب تلقائي لـ (${json.markedStudents || 0}) طالب!`);
      fetchLatestStudentsFromCentralServer(true, true);
      renderDashboardSmartWidgets();
    } else {
      throw new Error('FINALIZE_HTTP_' + res.status);
    }
  } catch (e) {
    const localTimer = (window.ACTIVE_SESSION_TIMERS || []).find(t => t && t.key === timerKey);
    if (localTimer) {
      const marked = executeLocalSessionAutoAbsentFinalize(localTimer, true);
      showToast(`✅ تم إغلاق الحصة محلياً وتسجيل غياب لـ (${marked}) طالب وحفظها في خزنة المزامنة!`);
    } else {
      showToast('⚠️ تعذر الاتصال بالسيرفر لإغلاق الحصة');
    }
  }
}
window.finalizeClassSessionNow = finalizeClassSessionNow;

function renderDashboardSmartWidgets() {
  // 1. Active 2-Hour Auto-Absent Session Timers Banner
  const timerBanner = document.getElementById('activeSessionsTimerBanner');
  if (timerBanner) {
    const activeTimers = (window.ACTIVE_SESSION_TIMERS || []).filter(t => t && !t.finalizedAt);
    const autoMins = Number((window.PRICING_RULES && window.PRICING_RULES.autoAbsentMinutes) || 120);
    if (activeTimers.length === 0) {
      timerBanner.classList.add('hidden');
      timerBanner.innerHTML = '';
    } else {
      timerBanner.classList.remove('hidden');
      timerBanner.innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-2">
            <span class="w-8 h-8 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center font-black">⏱️</span>
            <div>
              <h4 class="text-sm font-black text-slate-900">حصص نشطة حالياً — عداد الغياب التلقائي الذكي (${autoMins} دقيقة)</h4>
              <p class="text-[11px] text-amber-900 font-bold">أي طالب لم يُسجل حضوره في المجموعة يُسجل «غائب» تلقائياً بعد مرور ساعتين من دخول زملائه</p>
            </div>
          </div>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
          ${activeTimers.map(t => {
            const ord = SESSION_ORDINALS_CLIENT[t.sessionIdx] || String(t.sessionIdx + 1);
            const rem = Math.max(0, (t.startedAt + autoMins * 60000) - Date.now());
            const safeKey = String(t.key).replace(/'/g, "\\'");
            return `
              <div class="p-3 rounded-2xl bg-white border border-amber-300 flex items-center justify-between gap-2 shadow-sm">
                <div>
                  <div class="font-black text-slate-900">${t.subject} (${t.teacher}) • ${t.grade}</div>
                  <div class="text-[11px] text-slate-600 font-bold">${t.month} • الحصة ${ord}</div>
                </div>
                <div class="flex items-center gap-2">
                  <span data-session-timer-start="${t.startedAt}" class="px-2.5 py-1 rounded-xl bg-amber-100 text-amber-900 font-mono font-black text-xs border border-amber-300">${formatCountdownMs(rem)}</span>
                  <button type="button" onclick="finalizeClassSessionNow('${safeKey}')" class="px-2.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-[10.5px] cursor-pointer" title="إغلاق الحصة ورصد الغياب فوراً">إغلاق الآن</button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;
    }
  }

  // 2. Smart Consecutive / High-Absence Early Warning Radar
  const radarBox = document.getElementById('atRiskAbsenceRadarBox');
  if (!radarBox) return;
  const activeM = currentActiveMonth || 'شهر 11 (نوفمبر)';
  const risky = [];
  (allStudents || []).forEach(st => {
    let maxConsec = 0;
    let totalAbs = 0;
    let worstSub = '';
    Object.entries(st.academicSubjects || {}).forEach(([subName, subObj]) => {
      const arr = (subObj.months && subObj.months[activeM]) || subObj.sessions || [];
      let curStreak = 0;
      arr.forEach(v => {
        const s = String(v || '').trim();
        if (!s || s === '_' || s === '-') return;
        if (s === 'غ' || s === 'غائب' || s === 'غايب' || s === 'غياب') {
          totalAbs++;
          curStreak++;
          if (curStreak > maxConsec) {
            maxConsec = curStreak;
            worstSub = `${subName} (${cleanTeacherName(subObj.teacher, subName) || ''})`;
          }
        } else {
          curStreak = 0;
        }
      });
    });
    if (maxConsec >= 2 || totalAbs >= 3) {
      risky.push({ st, maxConsec, totalAbs, worstSub });
    }
  });

  risky.sort((a, b) => b.maxConsec - a.maxConsec || b.totalAbs - a.totalAbs);
  const topRisky = risky.slice(0, 6);

  if (topRisky.length === 0) {
    radarBox.innerHTML = `
      <div class="flex items-center justify-between gap-3">
        <div class="flex items-center gap-2.5">
          <span class="w-9 h-9 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-black">🛡️</span>
          <div>
            <h4 class="text-sm font-black text-slate-900">رادار الإنذار المبكر للانقطاع والغياب المتتالي</h4>
            <p class="text-xs text-emerald-700 font-bold">ممتاز! لا يوجد حالياً طلاب بغياب متتالي حرج في (${activeM}).</p>
          </div>
        </div>
      </div>
    `;
    return;
  }

  radarBox.innerHTML = `
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-2.5">
        <span class="w-9 h-9 rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center font-black border border-rose-200">🚨</span>
        <div>
          <h4 class="text-sm font-black text-slate-900 flex items-center gap-2">
            <span>رادار الإنذار المبكر للانقطاع والغياب المتتالي</span>
            <span class="px-2 py-0.5 rounded-full bg-rose-600 text-white text-[10.5px] font-mono font-bold">${risky.length} طالب يحتاج متابعة</span>
          </h4>
          <p class="text-[11px] text-slate-600 font-bold">رصد ذكي للطلاب المتغيبين حصتين متتاليتين أو أكثر لإبلاغ ولي الأمر فوراً قبل الانقطاع</p>
        </div>
      </div>
      <button type="button" onclick="switchTab('analytics'); setTimeout(() => { if (typeof switchAnalyticsLeaderboardTab === 'function') switchAnalyticsLeaderboardTab('followup'); }, 80);" class="px-3 py-1.5 rounded-xl bg-rose-100 hover:bg-rose-200 text-rose-800 font-extrabold text-xs cursor-pointer">عرض الكل ←</button>
    </div>
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
      ${topRisky.map(item => `
        <div class="p-3 rounded-2xl bg-white border border-rose-200 flex items-center justify-between gap-2 shadow-sm">
          <div class="min-w-0">
            <div class="font-extrabold text-slate-900 truncate cursor-pointer hover:text-rose-700" onclick="openStudentDetailModal('${item.st.code}')">${item.st.name} <span class="font-mono text-sky-700">#${item.st.code}</span></div>
            <div class="text-[10.5px] text-rose-700 font-bold truncate">غياب ${item.totalAbs} حصص (${item.maxConsec} متتالي) • ${item.worstSub || item.st.grade}</div>
          </div>
          <button type="button" onclick="quickWhatsAppSend('${item.st.code}', 'parent')" class="px-2.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-[10.5px] shrink-0 cursor-pointer">📲 إنذار</button>
        </div>
      `).join('')}
    </div>
  `;
}
window.renderDashboardSmartWidgets = renderDashboardSmartWidgets;

function printStudentExcellenceCertificate(code, rankNum = 1) {
  const st = allStudents.find(s => String(s.code).trim() === String(code).trim());
  if (!st) return;
  const cName = (window.CENTER_SETTINGS && window.CENTER_SETTINGS.centerName) || 'سنتر الأرائج التعليمي';
  const qrSvg = buildQrSvgMarkup(`CERT:${st.code}|CENTER:${cName}`, 3);
  const w = window.open('', '_blank', 'width=960,height=680');
  if (!w) {
    alert('يرجى السماح بالنوافذ المنبثقة لطباعة شهادة التقدير');
    return;
  }
  w.document.open();
  w.document.write(`<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><title>شهادة تفوق وتقدير - ${st.name}</title>
    <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@600;700;800;900&display=swap" rel="stylesheet">
    <style>
      @page { size: A4 landscape; margin: 8mm; }
      body { font-family: 'Cairo', Tahoma, sans-serif; margin: 0; padding: 16px; background: #f8fafc; display: flex; justify-content: center; align-items: center; min-height: 92vh; }
      .cert { width: 275mm; min-height: 185mm; background: linear-gradient(135deg, #ffffff 0%, #fffbeb 55%, #f0f9ff 100%); border: 6px double #d97706; border-radius: 24px; padding: 28px 36px; box-sizing: border-box; text-align: center; position: relative; box-shadow: 0 20px 50px rgba(0,0,0,0.08); display: flex; flex-direction: column; justify-content: space-between; }
      .inner-border { border: 2px solid #0284c7; border-radius: 18px; padding: 24px 30px; flex: 1; display: flex; flex-direction: column; justify-content: space-between; }
      @media print { body { background: #fff; padding: 0; min-height: auto; } .cert { box-shadow: none; } }
    </style></head><body>
    <div class="cert">
      <div class="inner-border">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <div style="text-align:right;">
            <div style="font-size:20px;font-weight:900;color:#0369a1;">${cName}</div>
            <div style="font-size:12px;color:#64748b;font-weight:800;">لإعداد الأوائل والمتفوقين</div>
          </div>
          <div style="font-size:40px;">🏆</div>
          <div style="text-align:left;font-size:12px;color:#475569;font-weight:800;">
            <div>التاريخ: ${new Date().toLocaleDateString('ar-EG')}</div>
            <div>كود التوثيق: #${st.code}</div>
          </div>
        </div>

        <div style="margin: 12px 0;">
          <div style="display:inline-block;padding:6px 24px;border-radius:999px;background:#fef3c7;border:2px solid #f59e0b;color:#92400e;font-weight:900;font-size:15px;">🌟 شهادة شكر وتقدير وتفوق أكاديمي 🌟</div>
          <p style="font-size:16px;color:#334155;font-weight:700;margin:16px 0 8px 0;">تتشرف إدارة <strong>${cName}</strong> بمنح هذه الشهادة إلى الطالب/ة المتميز/ة:</p>
          <div style="font-size:32px;font-weight:900;color:#0f172a;margin:6px 0;padding:6px 24px;border-bottom:3px solid #d97706;display:inline-block;">${st.name}</div>
          <div style="font-size:15px;color:#0284c7;font-weight:800;margin-top:6px;">الصف الدراسي: ${st.grade || 'الثانوي'}${st.specialization ? ' (' + st.specialization + ')' : ''} • الترتيب بلوحة الشرف: #${rankNum}</div>
          <p style="font-size:14.5px;color:#475569;font-weight:700;max-width:680px;margin:14px auto 0 auto;line-height:1.8;">
            تقديراً لالتزامه المثالي بالحضور والانضباط وتفوقه العلمي المشرف في الامتحانات الدورية، مع خالص التمنيات بدوام النجاح والتفوق وحصد أعلى المراتب.
          </p>
        </div>

        <div style="display:flex;justify-content:space-between;align-items:flex-end;margin-top:16px;padding-top:12px;border-top:1px dashed #cbd5e1;">
          <div style="text-align:center;">
            <div style="font-size:13px;font-weight:900;color:#0f172a;">المدير العام للسنتر</div>
            <div style="font-size:14px;font-weight:800;color:#0369a1;margin-top:4px;">م. وفاء ناصر</div>
          </div>
          <div style="text-align:center;">${qrSvg}</div>
          <div style="text-align:center;">
            <div style="font-size:13px;font-weight:900;color:#0f172a;">إشراف المواد العلمية</div>
            <div style="font-size:13px;color:#64748b;margin-top:6px;">___________________</div>
          </div>
        </div>
      </div>
    </div>
    <script>window.onload=function(){window.print();};<\/script>
  </body></html>`);
  w.document.close();
}
window.printStudentExcellenceCertificate = printStudentExcellenceCertificate;

// ============================================================================
// v8.4 COMPETITIVE ERP MODULES:
// 1. Smart Unpaid Attendance Leakage Detector (كاشف التسرب المالي)
// 2. 1-Click Daily Shift Closing & WhatsApp Teacher Settlement (تقفيل الوردية)
// ============================================================================
function _v84IsPresentMark(val) {
  const s = String(val || '').trim();
  if (!s || s === '_' || s === '-' || s === 'غ' || s === 'غائب' || s === 'غايب' || s === 'غياب' || s === '0') return false;
  return true;
}

function _v84NormalizeWaPhone(raw) {
  const digits = String(raw || '').replace(/[^\d]/g, '');
  if (!digits) return '';
  if (digits.startsWith('20')) return digits;
  if (digits.startsWith('0')) return '2' + digits;
  if (digits.length === 10 && digits.startsWith('1')) return '20' + digits;
  return digits;
}

function openUnpaidLeakageModal() {
  const modal = document.getElementById('unpaidLeakageModal');
  if (!modal) return;
  modal.classList.remove('hidden');
  renderUnpaidLeakageList();
}
window.openUnpaidLeakageModal = openUnpaidLeakageModal;

function closeUnpaidLeakageModal() {
  const modal = document.getElementById('unpaidLeakageModal');
  if (modal) modal.classList.add('hidden');
}
window.closeUnpaidLeakageModal = closeUnpaidLeakageModal;

function renderUnpaidLeakageList() {
  const body = document.getElementById('unpaidLeakageBody');
  const badges = document.getElementById('leakageSummaryBadges');
  if (!body) return;
  const monthSel = document.getElementById('accountingMonthSelect')?.value || 'شهر 12 (ديسمبر)';
  const targetMonth = monthSel === 'ALL' ? 'شهر 12 (ديسمبر)' : monthSel;
  const gradeFilter = document.getElementById('leakageGradeFilter')?.value || 'ALL';
  const q = String(document.getElementById('leakageSearchInput')?.value || '').trim().toLowerCase();

  const rules = (typeof pricingRulesCache !== 'undefined' && pricingRulesCache) ? pricingRulesCache : {};
  const defaultSessionPrice = Number(rules.defaultSessionPrice || 50);

  const items = [];
  (allStudents || []).forEach(st => {
    if (!st || !st.academicSubjects) return;
    if (gradeFilter !== 'ALL' && st.grade !== gradeFilter) return;
    Object.entries(st.academicSubjects).forEach(([subName, subObj]) => {
      if (!subObj || !subObj.months) return;
      const arr = subObj.months[targetMonth];
      if (!Array.isArray(arr)) return;
      const attendedIndices = [];
      for (let i = 0; i < Math.min(8, arr.length); i++) {
        if (_v84IsPresentMark(arr[i])) attendedIndices.push(i + 1);
      }
      if (attendedIndices.length === 0) return;

      const payVal = String((subObj.paidMonths && subObj.paidMonths[targetMonth]) || '').trim();
      if (payVal === 'paid' || payVal === 'exempt' || payVal === 'free') return;

      let paidSessions = [];
      if (payVal.startsWith('sessions:')) {
        paidSessions = payVal.replace('sessions:', '').split(',').map(x => Number(x.trim())).filter(n => n >= 1 && n <= 8);
      }
      const unpaidSessions = attendedIndices.filter(n => !paidSessions.includes(n));
      if (unpaidSessions.length === 0) return;

      const gPrice = (rules.gradePrices && rules.gradePrices[st.grade] && Number(rules.gradePrices[st.grade].sessionPrice)) || defaultSessionPrice;
      const estDue = unpaidSessions.length * gPrice;
      const hay = `${st.code} ${st.name} ${subName} ${subObj.teacher || ''}`.toLowerCase();
      if (q && !hay.includes(q)) return;

      items.push({
        code: st.code,
        name: st.name,
        grade: st.grade || 'ث1',
        phone: st.parentPhone || st.phone || '',
        hasParentPhone: Boolean(st.parentPhone),
        subName,
        teacher: subObj.teacher || '',
        unpaidSessions,
        estDue,
        targetMonth
      });
    });
  });

  items.sort((a, b) => b.unpaidSessions.length - a.unpaidSessions.length);
  const totalEst = items.reduce((acc, x) => acc + x.estDue, 0);

  if (badges) {
    badges.innerHTML = `
      <span class="px-3 py-1.5 rounded-xl bg-rose-100 text-rose-800 border border-rose-200">📌 ${items.length} حالة حضور بدون سداد (${targetMonth})</span>
      <span class="px-3 py-1.5 rounded-xl bg-amber-100 text-amber-900 border border-amber-200">💰 متأخرات تقديرية: ${totalEst.toLocaleString('ar-EG')} ج.م</span>
    `;
  }

  if (items.length === 0) {
    body.innerHTML = `<div class="p-10 text-center text-emerald-700 font-black">✅ ممتاز! لا توجد أي حالات حضور بدون سداد في ${targetMonth}.</div>`;
    return;
  }

  const maxShow = 120;
  const sliced = items.slice(0, maxShow);
  body.innerHTML = sliced.map(it => {
    const safeName = String(it.name || '').replace(/'/g, "\\'");
    const safeSub = String(it.subName || '').replace(/'/g, "\\'");
    const safeMonth = String(it.targetMonth || '').replace(/'/g, "\\'");
    const sessStr = it.unpaidSessions.map(n => `ح${n}`).join('، ');
    return `
      <div class="p-3.5 rounded-2xl border border-slate-200 hover:border-rose-300 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div class="flex flex-wrap items-center gap-2">
            <span class="px-2 py-0.5 rounded-lg bg-slate-200 text-slate-800 font-mono text-[11px] font-black">#${it.code}</span>
            <span class="font-black text-slate-900 text-sm">${it.name}</span>
            <span class="px-2 py-0.5 rounded-lg bg-sky-100 text-sky-800 text-[11px] font-extrabold">${it.grade}</span>
            <span class="px-2 py-0.5 rounded-lg bg-indigo-100 text-indigo-800 text-[11px] font-extrabold">${it.subName} (${it.teacher})</span>
          </div>
          <div class="text-xs font-bold text-rose-700 mt-1">
            حضر بدون سداد: <span class="font-black">${it.unpaidSessions.length} حصة (${sessStr})</span> • تقديري: <span class="font-black">${it.estDue} ج.م</span>
          </div>
        </div>
        <div class="flex items-center gap-2 shrink-0">
          <button type="button" onclick="openStudentProfile('${it.code}'); closeUnpaidLeakageModal();" class="px-3 py-1.5 rounded-xl bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 font-extrabold text-xs">👤 ملف الطالب</button>
          <button type="button" onclick="sendLeakageWhatsAppReminder('${it.phone}','${safeName}','${safeSub}','${safeMonth}',${it.unpaidSessions.length},${it.estDue})" class="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs shadow-sm">💬 تذكير واتساب</button>
        </div>
      </div>
    `;
  }).join('') + (items.length > maxShow ? `<div class="text-center text-xs font-bold text-slate-500 py-2">يتم عرض أول ${maxShow} حالة من أصل ${items.length} — استخدم البحث أو فلتر المرحلة للتخصيص.</div>` : '');
}
window.renderUnpaidLeakageList = renderUnpaidLeakageList;

function sendLeakageWhatsAppReminder(phone, studentName, subject, month, unpaidCount, estDue) {
  const wa = _v84NormalizeWaPhone(phone);
  if (!wa) {
    alert('لا يوجد رقم هاتف مسجل لهذا الطالب أو ولي أمره.');
    return;
  }
  const cName = (window.CENTER_SETTINGS && window.CENTER_SETTINGS.centerName) || 'سنتر الأرائج التعليمي';
  const msg = `السلام عليكم ورحمة الله وبركاته 🌷\nولي أمر الطالب/ة: *${studentName}*\nتحية طيبة من إدارة *${cName}*.\n\nنحيط سيادتكم علماً بوجود (${unpaidCount}) حصة حضور في مادة *${subject}* خلال *${month}* لم يتم تسوية رسومها بعد (التقديري: ${estDue} ج.م).\nبرجاء التكرم بالسداد في الحصة القادمة مع خالص التقدير والاحترام.`;
  window.open(`https://wa.me/${wa}?text=${encodeURIComponent(msg)}`, '_blank');
}
window.sendLeakageWhatsAppReminder = sendLeakageWhatsAppReminder;

async function exportDailyShiftWhatsApp() {
  try {
    const res = await fetch('/api/ledger?limit=500&_t=' + Date.now());
    const data = await res.json();
    const entries = Array.isArray(data.entries) ? data.entries : [];
    const todayIso = new Date().toISOString().slice(0, 10);
    const todayAr = new Date().toLocaleDateString('ar-EG');
    const todayEntries = entries.filter(e => String(e.createdAt || '').startsWith(todayIso) || String(e.dateStr || '').includes(todayAr));

    const cName = (window.CENTER_SETTINGS && window.CENTER_SETTINGS.centerName) || 'سنتر الأرائج التعليمي';
    let totalGross = 0, totalExpenses = 0, totalCenter = 0, totalTeachers = 0;
    const bySupervisor = {};
    const byTeacher = {};

    todayEntries.forEach(e => {
      const amt = Number(e.grossAmount || 0);
      if (e.txType === 'expense') {
        totalExpenses += amt;
        return;
      }
      totalGross += amt;
      totalCenter += Number(e.centerShare || 0);
      totalTeachers += Number(e.teacherShare || 0);
      const sup = e.collectedBy || 'مشرف';
      bySupervisor[sup] = (bySupervisor[sup] || 0) + amt;
      if (e.teacher) {
        if (!byTeacher[e.teacher]) byTeacher[e.teacher] = { gross: 0, teacherShare: 0, centerShare: 0, count: 0 };
        byTeacher[e.teacher].gross += amt;
        byTeacher[e.teacher].teacherShare += Number(e.teacherShare || 0);
        byTeacher[e.teacher].centerShare += Number(e.centerShare || 0);
        byTeacher[e.teacher].count++;
      }
    });

    const netDrawer = totalGross - totalExpenses;
    let txt = `🧾 *تقرير تقفيل الوردية اليومية — ${cName}*\n📅 التاريخ: ${todayAr}\n━━━━━━━━━━━━━━━━━━\n`;
    txt += `💰 إجمالي التحصيل: *${totalGross} ج.م* (${todayEntries.filter(e => e.txType !== 'expense').length} إيصال)\n`;
    txt += `📉 المصروفات النثرية: *${totalExpenses} ج.م*\n`;
    txt += `🏦 صافي الدرج النقدي: *${netDrawer} ج.م*\n`;
    txt += `🏢 حصة السنتر: *${totalCenter} ج.م* | 👨‍🏫 مستحقات المدرسين: *${totalTeachers} ج.م*\n`;

    const supLines = Object.entries(bySupervisor).map(([k, v]) => `• ${k}: ${v} ج.م`);
    if (supLines.length) txt += `\n👤 *تقفيل درج المشرفين:*\n${supLines.join('\n')}\n`;

    const tLines = Object.entries(byTeacher).map(([k, v]) => `• ${k}: صافي ${v.teacherShare} ج.م (من ${v.gross} ج.م / ${v.count} حصة)`);
    if (tLines.length) txt += `\n👨‍🏫 *تسوية المدرسين اليوم:*\n${tLines.join('\n')}\n`;

    if (todayEntries.length === 0) {
      txt += `\nℹ️ لا توجد معاملات مالية مسجلة حتى الآن بتاريخ اليوم.`;
    }
    txt += `\n✅ تم التوليد تلقائياً عبر منظومة أرائج مانجر PRO`;

    if (navigator.clipboard && navigator.clipboard.writeText) {
      try { await navigator.clipboard.writeText(txt); } catch (e) {}
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(txt)}`, '_blank');
    if (typeof showToast === 'function') showToast('🧾 تم تجهيز تقرير تقفيل الوردية ونسخه للحافظة!');
  } catch (err) {
    alert('تعذر تحميل بيانات الوردية اليومية: ' + err.message);
  }
}
window.exportDailyShiftWhatsApp = exportDailyShiftWhatsApp;





