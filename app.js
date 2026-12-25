/* ==========================================================
   مخطط المذاكرة — النسخة الثانية (v2)
   ----------------------------------------------------------
   الموقع ده ملفات ثابتة: HTML + CSS + JavaScript، من غير سيرفر
   ومن غير تسجيل دخول. كل البيانات (المواد، أسماء الملفات،
   الفترة، والعلامات ✓) بتتحفظ في localStorage جوه المتصفح،
   عشان تفضل موجودة بعد ما تقفلي الصفحة وتفتحيها تاني.

   جديد في النسخة دي: ملفات الـPDF بتتقسم بالصفحات (بنقرا عدد
   الصفحات بمكتبة pdf.js)، وأي ملف تاني بيتقسم كامل.
   ========================================================== */

/* ==========================================================
   (1) ثوابت وأيقونات
   ========================================================== */

// المفتاح اللي بنحفظ بيه كل البيانات في ذاكرة المتصفح
const STORAGE_KEY = 'study-planner-v1';

// مفتاح اختيار الوضع (نهاري/ليلي) — بيتحفظ لوحده بعيد عن بيانات المواد
const THEME_KEY = 'study-planner-theme';

// مكان مكتبة pdf.js على الإنترنت (بنحمّلها أول مرة بس لما ترفعي PDF)
const PDFJS_CDN = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';

// رقم نسخة الموقع. بيتغيّر مع كل نشر، ولازم يساوي --build اللي في style.css
// (وكمان الرقم اللي في index.html على style.css وapp.js).
const APP_BUILD = '4';

// أيقونات صغيرة (SVG) بنستخدمها في الأزرار
const ICONS = {
  edit:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16v4Z"/><path d="m14.5 5.5 4 4"/></svg>',
  trash:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16"/><path d="M9 7V4.5h6V7"/><path d="M6.5 7 7.5 20h9L17.5 7"/></svg>',
  close:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 6 18 18M18 6 6 18"/></svg>',
  file:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M13 3H7a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V8l-5-5Z"/><path d="M13 3v5h5"/></svg>'
};

/* ==========================================================
   (2) شكل البيانات
   ----------------------------------------------------------
   state = {
     subjects: [
       {
         id: 's_xxxx',
         name: 'تشريح',
         files: [
           { id: 'f_1', name: 'محاضرة 1.pdf', size: 245760, pages: 24 },
           { id: 'f_2', name: 'ملخص.docx',    size: 90000,  pages: null }
         ],
         done: { 'f_2': true },          // الملفات الكاملة اللي اتعلّمت ✓
         donePages: { 'f_1': [1,2,3] },  // صفحات الـPDF اللي اتعلّمت ✓
         period: { mode, start, end, days, hoursPerDay },
         plan: {
           builtAt: '...',
           units: 26,                    // عدد الوحدات وقت بناء الخطة
           days: [
             { date: '2026-12-25',
               items: [ { fileId: 'f_1', from: 1, to: 2 },   // صفحات 1-2
                        { fileId: 'f_2', from: null, to: null } ] } // الملف كامل
           ]
         }
       }
     ]
   }
   ========================================================== */

let state = { subjects: [] };

let currentSubjectId = null; // المادة المفتوحة دلوقتي (null = إحنا في الرئيسية)
let periodMode = 'dates';    // طريقة تحديد الفترة الحالية
let modalMode = 'add';       // النافذة بتعمل إيه: إضافة ولا تعديل اسم
let modalSubjectId = null;   // المادة اللي بنعدّل اسمها

/* ==========================================================
   (3) عناصر الصفحة
   ========================================================== */

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => Array.from(document.querySelectorAll(selector));

const el = {
  // زرار الوضع الليلي
  themeToggle: $('#theme-toggle'),

  // الرئيسية
  homeView: $('#home-view'),
  subjectsGrid: $('#subjects-grid'),
  homeEmpty: $('#home-empty'),
  addSubjectBtn: $('#add-subject-btn'),

  // صفحة المادة
  subjectView: $('#subject-view'),
  backBtn: $('#back-btn'),
  subjectTitle: $('#subject-title'),
  renameSubjectBtn: $('#rename-subject-btn'),

  // الملفات
  fileInput: $('#file-input'),
  fileList: $('#file-list'),
  filesEmpty: $('#files-empty'),
  uploadStatus: $('#upload-status'),

  // الفترة
  modeDates: $('#mode-dates'),
  modeDays: $('#mode-days'),
  startDate: $('#start-date'),
  endDate: $('#end-date'),
  startDateDays: $('#start-date-days'),
  daysCount: $('#days-count'),
  hoursPerDay: $('#hours-per-day'),
  periodError: $('#period-error'),
  buildPlanBtn: $('#build-plan-btn'),

  // الخطة
  planCard: $('#plan-card'),
  planProgress: $('#plan-progress'),
  planProgressBar: $('#plan-progress-bar'),
  planProgressText: $('#plan-progress-text'),
  planSummary: $('#plan-summary'),
  planStale: $('#plan-stale'),
  planDays: $('#plan-days'),

  // الامتحان
  quiz: $('#quiz'),
  quizTitle: $('#quiz-title'),
  quizBody: $('#quiz-body'),
  quizFoot: $('#quiz-foot'),
  quizClose: $('#quiz-close'),

  // قارئ الملفات
  reader: $('#reader'),
  readerTitle: $('#reader-title'),
  readerSub: $('#reader-sub'),
  readerClose: $('#reader-close'),
  readerBody: $('#reader-body'),
  readerPos: $('#reader-pos'),
  readerPrev: $('#reader-prev'),
  readerNext: $('#reader-next'),
  readerScope: $('#reader-scope'),
  readerProgressBar: $('#reader-progress-bar'),
  readerDone: $('#reader-done'),
  readerRepick: $('#reader-repick'),

  // النافذة والرسالة
  modal: $('#modal'),
  modalTitle: $('#modal-title'),
  modalInput: $('#modal-input'),
  modalError: $('#modal-error'),
  modalCancel: $('#modal-cancel'),
  modalSave: $('#modal-save'),
  toast: $('#toast')
};

/* ==========================================================
   (4) التخزين في المتصفح
   ========================================================== */

// بنقرا البيانات المحفوظة. لو مفيش، أو حصل خطأ، بنبدأ من الأول.
// وبنصلّح أي بيانات قديمة من نسخة أقدم (مثلًا من غير donePages).
function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { subjects: [] };

    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.subjects)) return { subjects: [] };

    parsed.subjects.forEach(function (subject) {
      if (!subject.done) subject.done = {};
      if (!subject.donePages) subject.donePages = {};
      if (!subject.quizScores) subject.quizScores = {};
      if (!Array.isArray(subject.files)) subject.files = [];

      subject.files.forEach(function (file) {
        if (typeof file.pages !== 'number') file.pages = null;
        if (!Array.isArray(file.textPages)) file.textPages = null;
        if (typeof file.stored !== 'boolean') file.stored = false;
      });

      // خطة قديمة كانت بتحفظ أرقام الملفات بس (fileIds) — بنحوّلها للشكل الجديد
      if (subject.plan && Array.isArray(subject.plan.days)) {
        subject.plan.days.forEach(function (day) {
          if (!day.items && Array.isArray(day.fileIds)) {
            day.items = day.fileIds.map(function (id) {
              return { fileId: id, from: null, to: null };
            });
            delete day.fileIds;
          }
        });
      }
    });

    // بنصلّح نص الملفات اللي اتقرت قبل ما نضيف إصلاح أشكال "لا"
    if (parsed.textRepairVersion !== 1) {
      parsed.subjects.forEach(function (subject) {
        (subject.files || []).forEach(function (file) {
          if (Array.isArray(file.textPages)) {
            file.textPages = file.textPages.map(repairArabicText);
          }
        });
      });
      parsed.textRepairVersion = 1;
    }

    return parsed;
  } catch (error) {
    console.warn('مش قادرين نقرا البيانات المحفوظة:', error);
    return { subjects: [] };
  }
}

// بنحفظ كل حاجة بعد أي تغيير
function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (error) {
    console.warn('مش قادرين نحفظ البيانات:', error);
    toast('المتصفح رافض يحفظ. يمكن التخزين مقفول في الإعدادات.');
  }
}

/* ==========================================================
   (5) دوال مساعدة صغيرة
   ========================================================== */

// بنخلط ترتيب ليستة (بنستخدمها في أسئلة الامتحان)
function shuffle(list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const temp = list[i];
    list[i] = list[j];
    list[j] = temp;
  }
  return list;
}

// بنعمل رقم/اسم عشوائي مميز لكل مادة وكل ملف
function uid(prefix) {
  return prefix + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

// حجم الملف بالعربي: بايت / كيلوبايت / ميجابايت
function formatSize(bytes) {
  if (!Number.isFinite(bytes)) return '';
  if (bytes < 1024) return bytes + ' بايت';
  const kb = bytes / 1024;
  if (kb < 1024) return Math.round(kb) + ' كيلوبايت';
  const mb = kb / 1024;
  return mb.toFixed(mb < 10 ? 1 : 0) + ' ميجابايت';
}

// بنحوّل التاريخ من صيغة "2026-12-25" لكائن Date بالتوقيت المحلي.
// بنعملها بإيدينا لأن new Date('2026-12-25') بيعتبرها UTC،
// وساعتها اليوم ممكن يتزحزح يوم كامل في بلادنا.
function parseISO(text) {
  const parts = String(text).split('-').map(Number);
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

// والعكس: من Date لصيغة "2026-12-25" (عشان input type="date")
function toISO(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return year + '-' + month + '-' + day;
}

function todayISO() {
  return toISO(new Date());
}

// بنزوّد أيام على تاريخ
function addDaysISO(iso, count) {
  const date = parseISO(iso);
  return toISO(new Date(date.getFullYear(), date.getMonth(), date.getDate() + count));
}

// اسم اليوم بالعربي (الجمعة 25 ديسمبر) بأرقام إنجليزي عشان تبقى واضحة
const weekdayFormatter = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { weekday: 'long' });
const dayMonthFormatter = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { day: 'numeric', month: 'long' });

function formatDay(iso) {
  const date = parseISO(iso);
  return weekdayFormatter.format(date) + ' ' + dayMonthFormatter.format(date);
}

// جمع الأعداد بالعربي: 1 ملف واحد، 2 ملفين، 3-10 ملفات، 11+ ملف
const DAY_WORDS = { one: 'يوم واحد', two: 'يومين', few: 'أيام', many: 'يوم' };
const FILE_WORDS = { one: 'ملف واحد', two: 'ملفين', few: 'ملفات', many: 'ملف' };
const STUDY_DAY_WORDS = { one: 'يوم مذاكرة واحد', two: 'يومين مذاكرة', few: 'أيام مذاكرة', many: 'يوم مذاكرة' };
const REST_DAY_WORDS = { one: 'يوم راحة واحد', two: 'يومين راحة', few: 'أيام راحة', many: 'يوم راحة' };

function countLabel(count, words) {
  if (count === 1) return words.one;
  if (count === 2) return words.two;
  if (count >= 3 && count <= 10) return count + ' ' + words.few;
  return count + ' ' + words.many;
}

// عدد الساعات بشكل مقروء: 1.5 ساعة / 45 دقيقة
function formatHours(hours) {
  if (hours >= 1) {
    const rounded = Math.round(hours * 4) / 4; // لأقرب ربع ساعة
    return rounded + ' ساعة';
  }
  return Math.round(hours * 60) + ' دقيقة';
}

// وصف المدى كنص: صفحة 7 / صفحات 1-9 (بنستخدمه في وصف زرار الشيك بوكس)
function pagesLabel(from, to) {
  if (from === null || to === null) return 'الملف كامل';
  if (from === to) return 'صفحة ' + from;
  return 'صفحات ' + from + '-' + to;
}

// نفس الوصف بس جوه الشيب. الأرقام بنحطها في bdi عشان تتعرض
// "1-9" مش "9-1" — المتصفح بيعكس الأرقام لوحده في السطور العربي.
function fillPagesChip(element, from, to) {
  element.textContent = '';

  if (from === null || to === null) {
    element.textContent = 'الملف كامل';
    return;
  }

  element.appendChild(document.createTextNode(from === to ? 'صفحة ' : 'صفحات '));

  const numbers = document.createElement('bdi');
  numbers.setAttribute('dir', 'ltr');
  numbers.textContent = from === to ? String(from) : from + '-' + to;
  element.appendChild(numbers);
}

// رسالة قصيرة تظهر تحت الشاشة وتختفي لوحدها
let toastTimer = null;
function toast(message) {
  el.toast.textContent = message;
  el.toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () {
    el.toast.hidden = true;
  }, 3200);
}

// بنجيب المادة من الـ id
function getSubject(id) {
  return state.subjects.find(function (subject) {
    return subject.id === id;
  });
}

function currentSubject() {
  return currentSubjectId ? getSubject(currentSubjectId) : null;
}

/* ==========================================================
   (6) قراءة عدد صفحات الـPDF
   ----------------------------------------------------------
   بنستخدم مكتبة pdf.js من الإنترنت (بتتحمّل أول مرة بس).
   لو مفيش نت أو المكتبة ما اشتغلتش، بنرجّع null والملف بيتقسم
   كامل زي أي ملف تاني.
   ========================================================== */

let pdfjsPromise = null;

function loadPdfJs() {
  if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
  if (pdfjsPromise) return pdfjsPromise;

  pdfjsPromise = new Promise(function (resolve, reject) {
    const script = document.createElement('script');
    script.src = PDFJS_CDN + 'pdf.min.js';
    script.onload = function () {
      // ملف الـworker بيشتغل من نفس المصدر، وبنسيبه للمكتبة تحمّله
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_CDN + 'pdf.worker.min.js';
      resolve(window.pdfjsLib);
    };
    script.onerror = function () {
      pdfjsPromise = null;
      reject(new Error('pdf.js مش راضي يتحمّل'));
    };
    document.head.appendChild(script);
  });

  return pdfjsPromise;
}

function isPdfFile(file) {
  return file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
}

// ملفات الوورد بتحفظ "لا" كشكل واحد، وبعضها بيطلع النص مقلوب:
// "االبتكاري" بدل "الابتكاري" و"التفصيالت" بدل "التفصيلات".
// القاعدة دي بترجّع الترتيب الصح من غير ما تلمس أي كلمة سليمة،
// لأن مفيش كلمة عربية فيها "اا" ولا "اأ" ولا "اإ" ولا "اآ".
function repairArabicText(text) {
  if (!text) return text;

  return text
    .replace(/\u0627([\u0627\u0623\u0625\u0622])\u0644/g, '\u0627\u0644$1')
    .replace(/\u064A\u0627\u0644(?=\u062A)/g, '\u064A\u0644\u0627');
}

// بنجمّع نص صفحة من عناصر pdf.js.
// بعض ملفات الـPDF بتخزّن الحروف بأشكالها المتصلة وبترتيب بصري،
// فبنجمّع كل سطر لوحده، ولو لقينا الأشكال المتصلة بنعكس السطر
// وبعدها بنحوّلها لحروف عادية (NFKC) عشان النص يبقى مقروء.
function pageTextFromItems(items) {
  const lines = [];

  items.forEach(function (item) {
    if (!item || typeof item.str !== 'string') return;
    const y = Math.round(item.transform[5] / 3) * 3;
    let line = null;
    for (let i = 0; i < lines.length; i++) {
      if (Math.abs(lines[i].y - y) < 2) {
        line = lines[i];
        break;
      }
    }
    if (!line) {
      line = { y: y, parts: [], sizes: [] };
      lines.push(line);
    }
    line.parts.push(item.str);
    line.sizes.push(Math.abs(item.transform[3]) || 0);
  });

  lines.sort(function (a, b) {
    return b.y - a.y;
  });

  // بنشيل سطور العناوين (خطها أكبر من باقي الصفحة) عشان ما تدخلش
  // وسط الجمل اللي بنعمل منها الأسئلة
  const lineSize = lines.map(function (line) {
    const sorted = line.sizes.slice().sort(function (x, y) {
      return x - y;
    });
    return sorted[Math.floor(sorted.length / 2)] || 0;
  });
  const sortedSizes = lineSize.slice().sort(function (x, y) {
    return x - y;
  });
  const medianSize = sortedSizes[Math.floor(sortedSizes.length / 2)] || 0;

  const bodyLines =
    medianSize > 0
      ? lines.filter(function (line, index) {
          return lineSize[index] <= medianSize * 1.1;
        })
      : lines;

  lines.length = 0;
  Array.prototype.push.apply(lines, bodyLines);

  return lines
    .map(function (line) {
      const raw = line.parts.join('');
      // لو النص متخزّن بأشكال الحروف المتصلة، ترتيب القطع بيبقى بصري
      // (من الشمال لليمين) فبنعكس ترتيب القطع نفسها، وبعدين نحوّلها لحروف عادية
      const ordered = /[\uFE70-\uFEFF]/.test(raw) ? line.parts.slice().reverse() : line.parts;
      return repairArabicText(ordered.join('').normalize('NFKC'));
    })
    .join('\n');
}

// بترجّع عدد الصفحات ونص كل صفحة، أو بترمي خطأ لو مقدرناش نقرا الملف
async function readPdfInfo(file) {
  const lib = await loadPdfJs();
  const data = await file.arrayBuffer();
  const doc = await lib.getDocument({ data: data }).promise;
  const count = doc.numPages;

  // بنقرا نص أول 200 صفحة بالكتير، وبنحفظ جزء من كل صفحة
  const limit = Math.min(count, 200);
  const texts = [];

  for (let index = 1; index <= limit; index++) {
    let text = '';
    try {
      const page = await doc.getPage(index);
      const content = await page.getTextContent();
      text = pageTextFromItems(content.items);
    } catch (error) {
      text = '';
    }
    texts.push(text.slice(0, QUIZ_TEXT_LIMIT));
  }

  if (doc.destroy) doc.destroy();
  return { pages: count, texts: texts };
}

/* ==========================================================
   (7) حساب التقدم
   ----------------------------------------------------------
   كل صفحة PDF = وحدة، وكل ملف مش PDF = وحدة واحدة.
   ========================================================== */

function subjectProgress(subject) {
  let pagesTotal = 0;
  let pagesDone = 0;
  let filesTotal = 0;
  let filesDone = 0;
  let pdfCount = 0;

  subject.files.forEach(function (file) {
    if (file.pages > 0) {
      pdfCount += 1;
      pagesTotal += file.pages;
      const done = subject.donePages[file.id] || [];
      pagesDone += done.filter(function (page) {
        return page >= 1 && page <= file.pages;
      }).length;
    } else {
      filesTotal += 1;
      if (subject.done[file.id]) filesDone += 1;
    }
  });

  const total = pagesTotal + filesTotal;
  const done = pagesDone + filesDone;

  return {
    total: total,
    done: done,
    percent: total ? Math.round((done / total) * 100) : 0,
    pagesTotal: pagesTotal,
    pagesDone: pagesDone,
    filesTotal: filesTotal,
    filesDone: filesDone,
    pdfCount: pdfCount
  };
}

// وصف مختصر لمحتوى المادة: "120 صفحة + ملفين"
function subjectContentLabel(subject) {
  const progress = subjectProgress(subject);

  if (progress.pagesTotal && progress.filesTotal) {
    return progress.pagesTotal + ' صفحة + ' + countLabel(progress.filesTotal, FILE_WORDS);
  }
  if (progress.pagesTotal) {
    return countLabel(progress.pagesTotal, { one: 'صفحة واحدة', two: 'صفحتين', few: 'صفحات', many: 'صفحة' });
  }
  if (progress.filesTotal) {
    return countLabel(progress.filesTotal, FILE_WORDS);
  }
  return 'مفيش ملفات';
}

/* ==========================================================
   (8) الصفحة الرئيسية: كارت لكل مادة
   ========================================================== */

function renderHome() {
  el.subjectsGrid.innerHTML = '';
  el.homeEmpty.hidden = state.subjects.length > 0;

  state.subjects.forEach(function (subject) {
    el.subjectsGrid.appendChild(buildSubjectCard(subject));
  });
}

function buildSubjectCard(subject) {
  const progress = subjectProgress(subject);

  const card = document.createElement('article');
  card.className = 'subject-card';

  // --- الجزء العلوي: الاسم + أزرار التعديل والحذف ---
  const top = document.createElement('div');
  top.className = 'subject-card-top';

  const name = document.createElement('h3');
  name.className = 'subject-name';
  name.textContent = subject.name;

  const actions = document.createElement('div');
  actions.className = 'subject-actions';
  actions.appendChild(
    iconButton('edit', 'تعديل الاسم', function () {
      openModal('rename', subject.id);
    })
  );
  actions.appendChild(
    iconButton(
      'trash',
      'حذف المادة',
      function () {
        deleteSubject(subject.id);
      },
      true
    )
  );

  top.appendChild(name);
  top.appendChild(actions);
  card.appendChild(top);

  // --- سطر المعلومات ---
  const meta = document.createElement('p');
  meta.className = 'subject-meta';
  if (progress.total === 0) {
    meta.textContent = 'مفيش ملفات لسه';
  } else if (subject.plan) {
    meta.textContent =
      subjectContentLabel(subject) + ' · خطة ' + countLabel(subject.plan.days.length, DAY_WORDS);
  } else {
    meta.textContent = subjectContentLabel(subject) + ' · لسه مفيش خطة';
  }
  card.appendChild(meta);

  // --- شريط التقدم ---
  const progressBar = document.createElement('div');
  progressBar.className = 'progress';
  const fill = document.createElement('div');
  fill.className = 'progress-bar';
  fill.style.width = progress.percent + '%';
  progressBar.appendChild(fill);
  card.appendChild(progressBar);

  // --- أسفل الكارت: النسبة + زر الفتح ---
  const bottom = document.createElement('div');
  bottom.className = 'subject-card-bottom';

  const percent = document.createElement('span');
  percent.className = 'percent';
  percent.textContent =
    progress.total === 0 ? '—' : progress.percent + '% (' + progress.done + '/' + progress.total + ')';

  const openBtn = document.createElement('button');
  openBtn.type = 'button';
  openBtn.className = 'btn btn-soft btn-sm';
  openBtn.textContent = 'افتحي المادة';
  openBtn.addEventListener('click', function () {
    openSubject(subject.id);
  });

  bottom.appendChild(percent);
  bottom.appendChild(openBtn);
  card.appendChild(bottom);

  return card;
}

// زر أيقونة صغير (تعديل / حذف)
function iconButton(iconName, label, onClick, isDanger) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'icon-btn' + (isDanger ? ' danger' : '');
  button.setAttribute('aria-label', label);
  button.title = label;
  button.innerHTML = ICONS[iconName];
  button.addEventListener('click', onClick);
  return button;
}

function deleteSubject(id) {
  const subject = getSubject(id);
  if (!subject) return;

  const sure = window.confirm('هتحذفي مادة «' + subject.name + '» وكل ملفاتها وخطتها. متأكدة؟');
  if (!sure) return;

  state.subjects = state.subjects.filter(function (item) {
    return item.id !== id;
  });

  if (currentSubjectId === id) {
    currentSubjectId = null;
    el.subjectView.hidden = true;
    el.homeView.hidden = false;
  }

  saveState();
  renderHome();
  toast('المادة اتشالت');
}

/* ==========================================================
   (9) صفحة المادة
   ========================================================== */

function openSubject(id) {
  const subject = getSubject(id);
  if (!subject) return;

  currentSubjectId = id;
  el.homeView.hidden = true;
  el.subjectView.hidden = false;
  el.subjectTitle.textContent = subject.name;

  fillPeriodForm(subject);
  renderFiles();
  renderPlan();
  window.scrollTo({ top: 0 });
}

function goHome() {
  currentSubjectId = null;
  el.subjectView.hidden = true;
  el.homeView.hidden = false;
  renderHome();
  window.scrollTo({ top: 0 });
}

/* ---------- الملفات ---------- */

function renderFiles() {
  const subject = currentSubject();
  if (!subject) return;

  el.fileList.innerHTML = '';
  el.filesEmpty.hidden = subject.files.length > 0;

  subject.files.forEach(function (file) {
    const row = document.createElement('li');
    row.className = 'file-row';

    const icon = document.createElement('span');
    icon.className = 'file-icon';
    icon.innerHTML = ICONS.file;

    const name = document.createElement('span');
    name.className = 'file-name';
    name.textContent = file.name;

    // الشيب ده بيقول الملف بيتقسم إزاي: بالصفحات ولا كامل
    const chip = document.createElement('span');
    chip.className = 'file-chip' + (file.pages > 0 ? '' : ' is-whole');
    chip.textContent = file.pages > 0 ? file.pages + ' صفحة' : 'ملف كامل';

    const size = document.createElement('span');
    size.className = 'file-size';
    size.textContent = formatSize(file.size);

    const remove = iconButton(
      'close',
      'حذف الملف',
      function () {
        removeFile(file.id);
      },
      true
    );

    const pdf = isPdfName(file);

    // زرار «اقرأي»: بيفتح قارئ الـPDF جوه الموقع
    const read = document.createElement('button');
    read.type = 'button';
    read.className = 'btn-quiz-file btn-read-file';
    read.textContent = 'اقرأي';
    read.title = 'اقرأي الملف جوه الموقع';
    read.addEventListener('click', function () {
      openReader(subject, file, null, null);
    });

    // زرار امتحان على الملف كله (بيشتغل للـPDF اللي فيه نص)
    const exam = document.createElement('button');
    exam.type = 'button';
    exam.className = 'btn-quiz-file';
    exam.textContent = 'امتحان';
    exam.title = 'امتحان على الملف كله';
    exam.addEventListener('click', function () {
      openQuiz(subject, file, null, null);
    });

    // ملف مش PDF: مفيش صفحات نعرضها، فبنعرض زرار تنزيل بدل القراءة والامتحان
    const download = document.createElement('button');
    download.type = 'button';
    download.className = 'btn-quiz-file';
    download.textContent = 'تنزيل';
    download.title = 'نزّلي الملف على جهازك';
    download.addEventListener('click', function () {
      downloadFile(file);
    });

    // الشيب والحجم وزرار الامتحان في حاوية واحدة، عشان ينزلوا سطر لوحدهم
    // على الموبايل بدل ما يزقّوا اسم الملف ويخلوه حرف في كل سطر
    const meta = document.createElement('span');
    meta.className = 'file-meta';
    meta.appendChild(chip);
    meta.appendChild(size);
    if (pdf) {
      meta.appendChild(read);
      meta.appendChild(exam);
    } else {
      meta.appendChild(download);
    }

    row.appendChild(icon);
    row.appendChild(name);
    row.appendChild(remove);
    row.appendChild(meta);
    el.fileList.appendChild(row);
  });
}

function removeFile(fileId) {
  const subject = currentSubject();
  if (!subject) return;

  subject.files = subject.files.filter(function (file) {
    return file.id !== fileId;
  });
  delete subject.done[fileId];
  delete subject.donePages[fileId];

  // بنشيل نسخة الملف من المتصفح كمان
  forgetFileBytes(fileId);

  // بنشيله كمان من الخطة لو كانت اتعملت
  if (subject.plan) {
    subject.plan.days.forEach(function (day) {
      day.items = day.items.filter(function (item) {
        return item.fileId !== fileId;
      });
    });
  }

  saveState();
  renderFiles();
  renderPlan();
  toast('الملف اتشال');
}

/* ---------- الفترة ---------- */

function setPeriodMode(mode) {
  periodMode = mode;

  $$('.seg').forEach(function (button) {
    button.classList.toggle('is-active', button.dataset.mode === mode);
  });

  el.modeDates.hidden = mode !== 'dates';
  el.modeDays.hidden = mode !== 'days';
}

// بنحط في الفورم الفترة المحفوظة للمادة (أو قيمة افتراضية)
function fillPeriodForm(subject) {
  const period = subject.period;
  const start = (period && period.start) || todayISO();
  const days = (period && period.days) || 14;
  const end = (period && period.end) || addDaysISO(start, days - 1);

  el.startDate.value = start;
  el.endDate.value = end;
  el.startDateDays.value = start;
  el.daysCount.value = days;
  el.hoursPerDay.value = period && period.hoursPerDay ? period.hoursPerDay : '';

  setPeriodMode((period && period.mode) || 'dates');
  el.periodError.hidden = true;
}

// بنقرا الفترة من الفورم ونتأكد إنها منطقية
function readPeriodForm() {
  const hoursText = el.hoursPerDay.value.trim();
  const hoursPerDay = hoursText === '' ? null : Number(hoursText);

  if (hoursPerDay !== null && (!Number.isFinite(hoursPerDay) || hoursPerDay <= 0 || hoursPerDay > 16)) {
    return { ok: false, message: 'ساعات المذاكرة في اليوم لازم تكون رقم بين 0.5 و16، أو سيبها فاضية.' };
  }

  if (periodMode === 'dates') {
    const start = el.startDate.value;
    const end = el.endDate.value;

    if (!start || !end) {
      return { ok: false, message: 'اختاري تاريخ البداية وتاريخ النهاية.' };
    }

    const startDate = parseISO(start);
    const endDate = parseISO(end);

    if (endDate < startDate) {
      return { ok: false, message: 'تاريخ النهاية لازم يكون بعد تاريخ البداية.' };
    }

    const count = Math.round((endDate - startDate) / 86400000) + 1;
    if (count > 365) {
      return { ok: false, message: 'الفترة طويلة أوي (أكتر من سنة). اختاري فترة أقصر.' };
    }

    return { ok: true, start: start, end: end, count: count, hoursPerDay: hoursPerDay };
  }

  // وضع "بعدد الأيام"
  const start = el.startDateDays.value;
  const days = Number(el.daysCount.value);

  if (!start) {
    return { ok: false, message: 'اختاري تاريخ البداية.' };
  }
  if (!Number.isInteger(days) || days < 1) {
    return { ok: false, message: 'عدد الأيام لازم يكون رقم صحيح 1 أو أكتر.' };
  }
  if (days > 365) {
    return { ok: false, message: 'عدد الأيام كبير أوي (أكتر من 365).' };
  }

  return {
    ok: true,
    start: start,
    end: addDaysISO(start, days - 1),
    count: days,
    hoursPerDay: hoursPerDay
  };
}

// بنعمل ليستة بكل أيام الفترة
function buildDayList(startISO, count) {
  const days = [];
  for (let i = 0; i < count; i++) {
    days.push(addDaysISO(startISO, i));
  }
  return days;
}

/* ==========================================================
   (10) تقسيم المذاكرة
   ----------------------------------------------------------
   بنحوّل كل ملف لوحدات (units):
   - ملف PDF: كل صفحة = وحدة.
   - أي ملف تاني: الملف كله = وحدة واحدة.
   بعد كده بنوزّع الوحدات على أيام الفترة بالتساوي، وبنلم
   صفحات نفس الملف اللي وقعت في نفس اليوم في مدى واحد.
   ========================================================== */

function buildUnits(files) {
  const units = [];
  files.forEach(function (file) {
    if (file.pages > 0) {
      for (let page = 1; page <= file.pages; page++) {
        units.push({ fileId: file.id, page: page });
      }
    } else {
      units.push({ fileId: file.id, page: null });
    }
  });
  return units;
}

function distributeUnits(units, daysCount) {
  const buckets = [];
  for (let i = 0; i < daysCount; i++) buckets.push([]);

  if (units.length === 0 || daysCount === 0) return buckets;

  units.forEach(function (unit, index) {
    // مكان الوحدة في الفترة: بنقسم الفترة على عدد الوحدات
    const dayIndex = Math.min(Math.floor((index * daysCount) / units.length), daysCount - 1);
    buckets[dayIndex].push(unit);
  });

  return buckets.map(groupUnitsByFile);
}

// بنلم وحدات نفس الملف في اليوم الواحد: صفحات 1-2-3 تبقى "صفحات 1-3"
function groupUnitsByFile(units) {
  const items = [];

  units.forEach(function (unit) {
    const last = items[items.length - 1];

    if (last && last.fileId === unit.fileId) {
      if (unit.page === null) return; // ملف كامل — مش هيتكرر
      if (last.to !== null && unit.page === last.to + 1) {
        last.to = unit.page; // نمدّ المدى
        return;
      }
    }

    items.push({ fileId: unit.fileId, from: unit.page, to: unit.page });
  });

  return items;
}

/* ---------- الخطة ---------- */

function buildPlan() {
  const subject = currentSubject();
  if (!subject) return;

  el.periodError.hidden = true;

  if (subject.files.length === 0) {
    showPeriodError('ضيفي ملف واحد على الأقل قبل ما نعمل الخطة.');
    return;
  }

  const period = readPeriodForm();
  if (!period.ok) {
    showPeriodError(period.message);
    return;
  }

  const dayList = buildDayList(period.start, period.count);
  const units = buildUnits(subject.files);
  const buckets = distributeUnits(units, dayList.length);

  // بنحفظ الفترة والخطة. العلامات ✓ مش بتتمسح لأنها محفوظة لوحدها
  subject.period = {
    mode: periodMode,
    start: period.start,
    end: period.end,
    days: period.count,
    hoursPerDay: period.hoursPerDay
  };
  subject.plan = {
    builtAt: new Date().toISOString(),
    units: units.length,
    days: dayList.map(function (date, index) {
      return { date: date, items: buckets[index] };
    })
  };

  saveState();
  renderPlan();
  toast('الخطة جاهزة ✓');
  el.planCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function showPeriodError(message) {
  el.periodError.textContent = message;
  el.periodError.hidden = false;
}

function renderPlan() {
  const subject = currentSubject();
  if (!subject || !subject.plan) {
    el.planCard.hidden = true;
    return;
  }

  el.planCard.hidden = false;
  updateProgressUI(subject);

  // تنبيه لو الملفات اتغيرت بعد ما الخطة اتعملت
  el.planStale.hidden = !isPlanStale(subject);

  el.planDays.innerHTML = '';
  const today = todayISO();

  subject.plan.days.forEach(function (day, index) {
    const item = document.createElement('li');
    item.className = 'plan-day';
    if (day.date === today) item.classList.add('is-today');
    if (day.items.length === 0) item.classList.add('is-rest');

    // رأس اليوم: رقم اليوم + التاريخ (+ شارة "النهاردة")
    const head = document.createElement('div');
    head.className = 'plan-day-head';

    const indexLabel = document.createElement('span');
    indexLabel.className = 'day-index';
    indexLabel.textContent = 'اليوم ' + (index + 1);

    const dateLabel = document.createElement('span');
    dateLabel.className = 'day-date';
    dateLabel.textContent = formatDay(day.date);

    head.appendChild(indexLabel);
    head.appendChild(dateLabel);

    if (day.date === today) {
      const badge = document.createElement('span');
      badge.className = 'today-badge';
      badge.textContent = 'النهاردة';
      head.appendChild(badge);
    }

    item.appendChild(head);

    if (day.items.length === 0) {
      const rest = document.createElement('p');
      rest.className = 'rest-note';
      rest.textContent = 'يوم راحة — مفيش حاجة مطلوبة.';
      item.appendChild(rest);
    } else {
      const list = document.createElement('ul');
      list.className = 'day-files';

      day.items.forEach(function (planItem) {
        const file = subject.files.find(function (f) {
          return f.id === planItem.fileId;
        });
        if (file) list.appendChild(buildPlanItem(subject, file, planItem, day.items.length));
      });

      item.appendChild(list);
    }

    el.planDays.appendChild(item);
  });
}

// سطر واحد في اليوم: ✓ + اسم الملف + المدى (صفحات 1-9 أو الملف كامل) + الوقت
function buildPlanItem(subject, file, planItem, itemsOnDay) {
  const isDone = isItemDone(subject, planItem);

  const row = document.createElement('li');
  row.className = 'day-file' + (isDone ? ' is-done' : '');

  const label = document.createElement('label');

  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.checked = isDone;
  checkbox.setAttribute('aria-label', 'خلصت ' + file.name + ' ' + pagesLabel(planItem.from, planItem.to));

  // لما نعلّم أو نشيل العلامة: بنحفظ الحالة وبنحدّث شريط التقدم
  checkbox.addEventListener('change', function () {
    setItemDone(subject, planItem, checkbox.checked);
    row.classList.toggle('is-done', checkbox.checked);
    updateProgressUI(subject);
    // بنعرض أو نشيل زرار الامتحان على طول من غير ما نعيد رسم الخطة
    renderRowActions(subject, file, planItem, row);
  });

  const name = document.createElement('span');
  name.className = 'name';
  name.textContent = file.name;

  const pages = document.createElement('span');
  pages.className = 'day-pages' + (planItem.from === null ? ' is-whole' : '');
  fillPagesChip(pages, planItem.from, planItem.to);

  label.appendChild(checkbox);
  label.appendChild(name);
  label.appendChild(pages);
  row.appendChild(label);

  // اسم المحاضرة لو الجزء جاي من خطة المحاضرات
  if (planItem.label) {
    const note = document.createElement('span');
    note.className = 'day-lecture';
    note.textContent = planItem.label;
    row.appendChild(note);
  }

  // لو حددت ساعات في اليوم، بنقسّمها على عدد الحاجات المطلوبة في اليوم
  const hours = subject.period && subject.period.hoursPerDay;
  if (hours) {
    const time = document.createElement('span');
    time.className = 'day-time';
    time.textContent = formatHours(hours / itemsOnDay);
    row.appendChild(time);
  }

  // لو الجزء ده اتعلّم ✓، بنعرض زرار امتحان عليه وآخر نتيجة
  renderRowActions(subject, file, planItem, row);

  return row;
}

// بنعيد رسم أزرار سطر الخطة:
//   • «اقرأي» للـPDF (بتفتح القارئ على صفحات الجزء) أو «تنزيل» لأي ملف تاني
//   • «امتحنّي» + آخر نتيجة، وبيظهروا بعد ما الجزء يتعلّم ✓
// (بنستخدمها لما نعلّم الجزء أو نشيل العلامة من غير ما نعيد رسم الخطة كلها)
function renderRowActions(subject, file, planItem, row) {
  const old = row.querySelector('.day-actions');
  if (old) old.remove();

  const done = isItemDone(subject, planItem);
  const actions = document.createElement('div');
  actions.className = 'day-actions';

  if (isPdfName(file)) {
    const readBtn = document.createElement('button');
    readBtn.type = 'button';
    readBtn.className = 'btn-read';
    readBtn.textContent = 'اقرأي';
    readBtn.title = 'اقرأي ' + pagesLabel(planItem.from, planItem.to) + ' جوه الموقع';
    readBtn.addEventListener('click', function () {
      openReader(subject, file, planItem.from, planItem.to);
    });
    actions.appendChild(readBtn);
  } else {
    const downloadBtn = document.createElement('button');
    downloadBtn.type = 'button';
    downloadBtn.className = 'btn-read';
    downloadBtn.textContent = 'تنزيل';
    downloadBtn.title = 'نزّلي الملف على جهازك';
    downloadBtn.addEventListener('click', function () {
      downloadFile(file);
    });
    actions.appendChild(downloadBtn);
  }

  if (done && isPdfName(file)) {
    const quizBtn = document.createElement('button');
    quizBtn.type = 'button';
    quizBtn.className = 'btn-quiz';
    quizBtn.textContent = 'امتحنّي';
    quizBtn.addEventListener('click', function () {
      openQuiz(subject, file, planItem.from, planItem.to);
    });
    actions.appendChild(quizBtn);

    const saved = quizScoreOf(subject, partKey(planItem.fileId, planItem.from, planItem.to));
    if (saved) {
      const chip = document.createElement('span');
      chip.className = 'quiz-score-chip';
      chip.textContent = 'آخر نتيجة ' + saved.correct + '/' + saved.total;
      chip.title = 'آخر امتحان على الجزء ده';
      actions.appendChild(chip);
    }
  }

  if (actions.children.length > 0) row.appendChild(actions);
}

/* ---------- العلامات ✓ ---------- */

// هل المدى ده كله متعلّم؟ (أو الملف الكامل متعلّم)
function isItemDone(subject, planItem) {
  if (planItem.from === null) {
    return Boolean(subject.done[planItem.fileId]);
  }

  const done = subject.donePages[planItem.fileId] || [];
  for (let page = planItem.from; page <= planItem.to; page++) {
    if (done.indexOf(page) === -1) return false;
  }
  return true;
}

// بنعلّم أو بنشيل علامة المدى كله
function setItemDone(subject, planItem, checked) {
  if (planItem.from === null) {
    if (checked) subject.done[planItem.fileId] = true;
    else delete subject.done[planItem.fileId];
    saveState();
    return;
  }

  if (!subject.donePages[planItem.fileId]) subject.donePages[planItem.fileId] = [];
  const done = subject.donePages[planItem.fileId];

  for (let page = planItem.from; page <= planItem.to; page++) {
    const at = done.indexOf(page);
    if (checked && at === -1) done.push(page);
    if (!checked && at !== -1) done.splice(at, 1);
  }

  saveState();
}

/* ---------- شريط التقدم والنص ---------- */

function updateProgressUI(subject) {
  const progress = subjectProgress(subject);

  el.planProgressBar.style.width = progress.percent + '%';
  el.planProgressText.textContent = progress.percent + '%';
  el.planProgress.setAttribute('aria-valuenow', String(progress.percent));

  const studyDays = subject.plan.days.filter(function (day) {
    return day.items.length > 0;
  }).length;
  const restDays = subject.plan.days.length - studyDays;
  const first = subject.plan.days[0].date;
  const last = subject.plan.days[subject.plan.days.length - 1].date;

  let text =
    'من ' +
    formatDay(first) +
    ' إلى ' +
    formatDay(last) +
    ' — ' +
    countLabel(subject.plan.days.length, DAY_WORDS) +
    '، فيهم ' +
    countLabel(studyDays, STUDY_DAY_WORDS);
  if (restDays > 0) text += ' و' + countLabel(restDays, REST_DAY_WORDS);
  text += '. ';

  // بنقول بوضوح إيه اتقسم بالصفحات وإيه بالملف
  if (progress.pagesTotal > 0 && progress.filesTotal > 0) {
    text +=
      'اتقسمت بالصفحات: ' +
      countLabel(progress.pdfCount, { one: 'ملف PDF واحد', two: 'ملفين PDF', few: 'ملفات PDF', many: 'ملف PDF' }) +
      ' (' +
      progress.pagesTotal +
      ' صفحة)، وبالملف الكامل: ' +
      countLabel(progress.filesTotal, FILE_WORDS) +
      '. ';
  } else if (progress.pagesTotal > 0) {
    text += 'كل الملفات PDF، فاتقسمت بالصفحات (' + progress.pagesTotal + ' صفحة). ';
  } else {
    text += 'كل الملفات بتتقسم كاملة، مفيش PDF فيها عدد صفحات. ';
  }

  text += 'علّمتي ' + progressDoneText(progress) + '.';

  el.planSummary.textContent = text;
}

function progressDoneText(progress) {
  const parts = [];
  if (progress.pagesTotal > 0) {
    parts.push(progress.pagesDone + ' من ' + progress.pagesTotal + ' صفحة');
  }
  if (progress.filesTotal > 0) {
    parts.push(progress.filesDone + ' من ' + countLabel(progress.filesTotal, FILE_WORDS));
  }
  return parts.join(' و');
}

// هل الخطة قديمة؟ (الملفات اتغيرت بعد ما اتعملت)
function isPlanStale(subject) {
  if (!subject.plan) return false;

  const planned = {};
  subject.plan.days.forEach(function (day) {
    day.items.forEach(function (item) {
      planned[item.fileId] = true;
    });
  });

  if (Object.keys(planned).length !== subject.files.length) return true;

  const stillThere = subject.files.every(function (file) {
    return planned[file.id];
  });
  if (!stillThere) return true;

  // لو عدد الوحدات اتغير (مثلًا ملف PDF اتشال وأتحمّل تاني بعدد صفحات مختلف)
  return subject.plan.units !== buildUnits(subject.files).length;
}

/* ==========================================================
   (11) نافذة إضافة / تعديل اسم مادة
   ========================================================== */

function openModal(mode, subjectId) {
  modalMode = mode;
  modalSubjectId = subjectId || null;

  const subject = modalSubjectId ? getSubject(modalSubjectId) : null;

  el.modalTitle.textContent = mode === 'add' ? 'إضافة مادة' : 'تعديل اسم المادة';
  el.modalInput.value = subject ? subject.name : '';
  el.modalError.hidden = true;
  el.modal.hidden = false;
  el.modalInput.focus();
  el.modalInput.select();
}

function closeModal() {
  el.modal.hidden = true;
  el.modalInput.value = '';
  el.modalError.hidden = true;
}

function saveModal() {
  const name = el.modalInput.value.trim();

  if (!name) {
    el.modalError.textContent = 'اكتبي اسم المادة الأول.';
    el.modalError.hidden = false;
    return;
  }

  const duplicate = state.subjects.some(function (subject) {
    return subject.name === name && subject.id !== modalSubjectId;
  });

  if (duplicate) {
    el.modalError.textContent = 'فيه مادة بنفس الاسم بالفعل.';
    el.modalError.hidden = false;
    return;
  }

  if (modalMode === 'add') {
    state.subjects.push({
      id: uid('s'),
      name: name,
      files: [],
      done: {},
      donePages: {},
      period: null,
      plan: null
    });
    saveState();
    renderHome();
    closeModal();
    toast('المادة اتضافت');
    return;
  }

  // تعديل اسم مادة موجودة
  const subject = getSubject(modalSubjectId);
  if (subject) {
    subject.name = name;
    saveState();
    renderHome();
    if (currentSubjectId === subject.id) {
      el.subjectTitle.textContent = name;
    }
  }
  closeModal();
  toast('الاسم اتعدّل');
}

/* ==========================================================
   (12) رفع الملفات
   ========================================================== */

function setUploadStatus(message) {
  if (!message) {
    el.uploadStatus.hidden = true;
    el.uploadStatus.textContent = '';
    return;
  }
  el.uploadStatus.textContent = message;
  el.uploadStatus.hidden = false;
}

async function handleFilesPicked(fileList) {
  const subject = currentSubject();
  if (!subject) return;

  const picked = Array.from(fileList || []);
  if (picked.length === 0) return;

  let added = 0;
  let skipped = 0;
  let pdfFailed = 0;
  let bigFiles = 0;

  // بنقفل زرار الخطة لحد ما نخلص قراءة عدد الصفحات
  el.buildPlanBtn.disabled = true;

  for (let index = 0; index < picked.length; index++) {
    const file = picked[index];

    const already = subject.files.some(function (item) {
      return item.name === file.name && item.size === file.size;
    });
    if (already) {
      skipped += 1;
      continue;
    }

    let pages = null;
    let textPages = null;

    if (isPdfFile(file)) {
      setUploadStatus('بنجيب صفحات ونص ' + file.name + '… (' + (index + 1) + ' من ' + picked.length + ')');
      try {
        const info = await readPdfInfo(file);
        pages = info.pages;
        textPages = info.texts;
      } catch (error) {
        console.warn('مش قادرين نقرا الـPDF:', error);
        pdfFailed += 1;
        pages = null;
        textPages = null;
      }
    }

    const record = {
      id: uid('f'),
      name: file.name,
      size: file.size,
      pages: pages,
      textPages: textPages,
      stored: false,
      storeReason: null
    };
    subject.files.push(record);

    // بنحفظ بايتات الملف نفسه في المتصفح (IndexedDB) عشان القارئ يشتغل
    // بعد ما نقفل الصفحة وتفتحها تاني، وزرار التنزيل يلاقي الملف
    setUploadStatus('بنحفظ ' + file.name + ' على جهازك…');
    const saved = await saveFileBytes(record.id, file);
    record.stored = saved.stored;
    record.storeReason = saved.reason || null;
    if (!saved.stored && saved.reason === 'big') bigFiles += 1;

    added += 1;
    renderFiles();
  }

  setUploadStatus('');
  el.buildPlanBtn.disabled = false;

  if (added > 0) saveState();
  renderFiles();
  renderPlan();

  if (added > 0 && skipped > 0) {
    toast('اتضاف ' + countLabel(added, FILE_WORDS) + '، و' + skipped + ' كانوا موجودين بالفعل');
  } else if (added > 0) {
    toast('اتضاف ' + countLabel(added, FILE_WORDS));
  } else if (skipped > 0) {
    toast('الملفات دي مضافة بالفعل');
  }

  if (pdfFailed > 0) {
    toast('مقدرناش نقرا عدد صفحات ' + pdfFailed + ' ملف PDF، فاتحسب كملف كامل. اتأكدي من النت.');
  }

  if (bigFiles > 0) {
    toast(
      countLabel(bigFiles, FILE_WORDS) +
        ' أكبر من ٣٠ ميجا، فمش اتحفظ في المتصفح — مش هينفع يتقرا أو يتنزّل من هنا.'
    );
  }
}

/* ==========================================================
   (13) الأحداث (أي حاجة بتحصل لما تدوسي)
   ========================================================== */

function bindEvents() {
  // إضافة مادة
  el.addSubjectBtn.addEventListener('click', function () {
    openModal('add');
  });

  // نافذة الإضافة / التعديل
  el.modalSave.addEventListener('click', saveModal);
  el.modalCancel.addEventListener('click', closeModal);
  el.modalInput.addEventListener('keydown', function (event) {
    if (event.key === 'Enter') saveModal();
    if (event.key === 'Escape') closeModal();
  });
  el.modal.addEventListener('click', function (event) {
    if (event.target === el.modal) closeModal(); // الضغط برّه الصندوق
  });

  // رجوع للرئيسية
  el.backBtn.addEventListener('click', goHome);

  // تعديل اسم المادة من صفحتها
  el.renameSubjectBtn.addEventListener('click', function () {
    if (currentSubjectId) openModal('rename', currentSubjectId);
  });

  // رفع الملفات
  el.fileInput.addEventListener('change', function (event) {
    // بناخد نسخة من الملفات الأول، لأن تفريغ الحقل بيفضّي القايمة نفسها
    const picked = Array.from(event.target.files || []);
    event.target.value = ''; // نفضّي الاختيار عشان تقدري تختاري نفس الملف تاني
    handleFilesPicked(picked);
  });

  // تغيير طريقة تحديد الفترة
  $$('.seg').forEach(function (button) {
    button.addEventListener('click', function () {
      const mode = button.dataset.mode;

      // بننقل الأرقام بين الوضعين عشان ما تكتبيهاش تاني
      if (mode === 'days' && periodMode === 'dates') {
        const start = el.startDate.value;
        const end = el.endDate.value;

        if (start && end && parseISO(end) >= parseISO(start)) {
          el.startDateDays.value = start;
          el.daysCount.value = Math.round((parseISO(end) - parseISO(start)) / 86400000) + 1;
        } else if (start) {
          el.startDateDays.value = start;
        }
      }

      if (mode === 'dates' && periodMode === 'days') {
        const start = el.startDateDays.value;
        const days = Number(el.daysCount.value);

        if (start) {
          el.startDate.value = start;
          if (Number.isFinite(days) && days > 0) {
            el.endDate.value = addDaysISO(start, days - 1);
          }
        }
      }

      setPeriodMode(mode);
      el.periodError.hidden = true;
    });
  });

  // زرار "اعمل خطة المذاكرة"
  el.buildPlanBtn.addEventListener('click', buildPlan);
}

/* ==========================================================
   (13ب) الوضع الليلي / النهاري
   ----------------------------------------------------------
   الاختيار بيتحفظ في المتصفح (THEME_KEY). أول زيارة من غير
   اختيار محفوظ، بنمشي على إعداد الجهاز نفسه (prefers-color-scheme)،
   ولو المستخدم دُس على الزرار بنحترم اختياره هو.
   ========================================================== */

const darkQuery = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

// بنقرا الاختيار المحفوظ (أو null لو مفيش)
function savedTheme() {
  try {
    const value = localStorage.getItem(THEME_KEY);
    return value === 'dark' || value === 'light' ? value : null;
  } catch (error) {
    return null;
  }
}

function currentTheme() {
  return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
}

// بنطبّق الوضع على الصفحة كلها، وبنظبط كلام الزرار لقارئ الشاشة
function applyTheme(theme, save) {
  document.documentElement.setAttribute('data-theme', theme);

  if (save) {
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch (error) {
      // لو المتصفح رافض التخزين، الوضع بيشتغل عادي لحد ما الصفحة تتقفل
    }
  }

  if (el.themeToggle) {
    const isDark = theme === 'dark';
    const label = isDark ? 'الوضع النهاري' : 'الوضع الليلي';
    el.themeToggle.setAttribute('aria-pressed', String(isDark));
    el.themeToggle.setAttribute('aria-label', label);
    el.themeToggle.setAttribute('title', label);
  }
}

function initTheme() {
  // الوضع اتحط قبل كده في الهيدر (سكريبت صغير) عشان ما يحصلش وميض
  applyTheme(currentTheme(), false);

  if (el.themeToggle) {
    el.themeToggle.addEventListener('click', function () {
      applyTheme(currentTheme() === 'dark' ? 'light' : 'dark', true);
    });
  }

  // لو مفيش اختيار محفوظ، بنتابع إعداد الجهاز لو اتغيّر
  if (darkQuery && darkQuery.addEventListener) {
    darkQuery.addEventListener('change', function (event) {
      if (!savedTheme()) applyTheme(event.matches ? 'dark' : 'light', false);
    });
  }
}


/* ==========================================================
   (16) الامتحان من الملف
   ----------------------------------------------------------
   بنعمل الأسئلة من نص الـPDF نفسه (بنقراه بمكتبة pdf.js وقت
   الرفع، وبنحفظ النص مع الملف في المتصفح):

   - بنقسّم نص الصفحات لجمل، وبنستبعد الجمل القصيرة أوي، أو
     الطويلة أوي، أو اللي أغلبها أرقام أو كلام إنجليزي.
   - بنشيل كلمة من الجملة ونخليها سؤال:
       * اختيار من متعدد: الإجابة + 3 كلمات من نفس الملف.
       * كمّلي الفراغ: تكتبي الكلمة بنفسك.
   - لو ملقيناش 3 بدائل معقولة، بنسيب الجملة دي ونروح لغيرها
     (عشان ما نعملش سؤال إجابته واضحة أوي).
   - مفيش سيرفر ومفيش مفتاح API: كل ده في المتصفح.
   ========================================================== */

const QUIZ_MIN_SENTENCE = 55;    // أقل عدد حروف نقبله في الجملة
const QUIZ_MAX_SENTENCE = 200;   // أطول جملة نقبلها
const QUIZ_MAX_QUESTIONS = 8;    // أقصى عدد أسئلة في الامتحان
const QUIZ_TEXT_LIMIT = 1400;    // أقصى نص بنحفظه من كل صفحة
const QUIZ_BLANK = '………';       // شكل الفراغ في السؤال

// كلمات وظيفية مش بنختارها كإجابة صح
const AR_STOPWORDS = new Set([
  'في', 'من', 'على', 'الي', 'عن', 'ان', 'انه', 'التي', 'الذي', 'هو', 'هي', 'هذا', 'هذه',
  'ذلك', 'تلك', 'ما', 'لا', 'لم', 'لن', 'قد', 'كان', 'كانت', 'يكون', 'تكون', 'مع', 'بين',
  'كل', 'بعض', 'او', 'ثم', 'حتي', 'بعد', 'قبل', 'عند', 'لدي', 'كما', 'لكن', 'حيث', 'بها',
  'به', 'له', 'لها', 'فيه', 'فيها', 'عليه', 'عليها', 'منه', 'منها', 'ايضا', 'جدا', 'حول',
  'خلال', 'دون', 'غير', 'نفس', 'ذات', 'هناك', 'هنا', 'اكثر', 'اقل', 'وهو', 'وهي', 'وهم',
  'حين', 'منذ', 'ضد', 'نحو', 'اما', 'اذا', 'فان', 'وقد', 'وكان', 'ويمكن', 'يمكن',
  'يقوم', 'تقوم', 'يتم', 'تتم', 'تحدث', 'يحدث', 'يعتبر', 'تعتبر', 'يوجد', 'توجد', 'جزء'
]);

// بنشيل التشكيل ومحارف الاتجاه الزيادة
function stripMarks(text) {
  return String(text || '')
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    .replace(/[\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

// بنوحّد شكل الكلمة عشان نقارن الإجابة (أ/ا، ة/ه، ى/ي)
function normalizeArabic(text) {
  return stripMarks(text)
    .replace(/[إأآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[ؤئ]/g, 'ء')
    .toLowerCase();
}

// بناخد الكلمة العربية بس من غير علامات الترقيم
function bareWord(raw) {
  return String(raw || '').replace(/^[^\u0621-\u064A]+|[^\u0621-\u064A]+$/g, '');
}

// بنقسّم نص الصفحة لجمل على علامات الترقيم
function splitSentences(text) {
  const clean = stripMarks(text);
  const out = [];
  let current = '';
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    current += ch;
    if ('.؟!؛:'.indexOf(ch) !== -1) {
      out.push(current);
      current = '';
    }
  }
  if (current.trim()) out.push(current);
  return out
    .map(function (s) {
      // بنشيل النقط والشرط اللي بتيجي في أول السطر في ملفات الوورد
      // (زي "o" أو "•" أو ")" أو رقم النقطة "1.")
      return s
        .trim()
        .replace(/^[oO\u2022\u25CF\-\u2013\u2014\)\(\]]+\s*/, '')
        .replace(/^\d+\s*[\.\)\-]\s*/, '')
        .trim();
    })
    .filter(Boolean);
}

// الجملة دي تصلح نعمل منها سؤال؟ (بنرجّع طولها أو -1)
function sentenceUsable(sentence) {
  let text = sentence.trim();

  // ساعات عنوان زي "2. المعدة" بيلزق في أول الجملة، فبيبقى أول كلمتين
  // زي بعض — بنشيل التكرار ده
  const words0 = text.split(' ');
  if (words0.length > 2 && normalizeArabic(bareWord(words0[0])) === normalizeArabic(bareWord(words0[1]))) {
    words0.shift();
    text = words0.join(' ');
  }

  if (text.length < QUIZ_MIN_SENTENCE || text.length > QUIZ_MAX_SENTENCE) return -1;

  const words = text.split(' ').filter(Boolean);
  if (words.length < 7 || words.length > 34) return -1;

  // جمل المراجع والروابط مش مفيدة
  if (/https?:|www\.|@|المراجع|المصادر|صفحة|Page/i.test(text)) return -1;

  const arabic = (text.match(/[\u0621-\u064A]/g) || []).length;
  if (arabic / text.length < 0.65) return -1;

  const digits = (text.match(/[0-9٠-٩]/g) || []).length;
  if (digits / text.length > 0.12) return -1;

  const latin = (text.match(/[A-Za-z]/g) || []).length;
  if (latin / text.length > 0.25) return -1;

  return text.length;
}

// بنختار الكلمة اللي هنسأل عليها: كلمة عربية واضحة، جوه الجملة مرة واحدة بس
function pickAnswerWord(sentence) {
  const words = sentence.split(' ');
  const counts = new Map();

  words.forEach(function (raw) {
    const norm = normalizeArabic(bareWord(raw));
    if (!norm) return;
    counts.set(norm, (counts.get(norm) || 0) + 1);
  });

  let best = null;
  words.forEach(function (raw, index) {
    if (index === 0) return; // أول كلمة غالبًا بداية جملة، مش مفهومة لوحدها
    const word = bareWord(raw);
    if (!word || word.length < 4 || word.length > 14) return;

    const norm = normalizeArabic(word);
    if (!norm || AR_STOPWORDS.has(norm)) return;
    if (counts.get(norm) !== 1) return; // متكررة → الفراغ هيبقى ملخبط

    // بنفضّل الكلمات اللي مش بادئة بـ"و" (واختلاطه / والبلعوم شكلهم غريب كإجابة)
    const penalty = /^و./.test(word) ? 4 : 0;
    const score = word.length + (word.length >= 6 ? 2 : 0) - penalty;
    if (!best || score > best.score) best = { word: word, score: score, index: index };
  });

  return best;
}

// كل كلمات الملف (عشان نجيب منها الاختيارات الغلط)
function fileVocabulary(file) {
  const map = new Map();
  (file.textPages || []).forEach(function (text) {
    stripMarks(text)
      .split(/[^\u0621-\u064A]+/)
      .forEach(function (word) {
        if (word.length < 4 || word.length > 14) return;
        const norm = normalizeArabic(word);
        if (!norm || AR_STOPWORDS.has(norm)) return;
        // "والموجودة" / "والتي" مش اختيارات كويسة
        if (AR_STOPWORDS.has(norm.replace(/^و/, ''))) return;
        if (!map.has(norm)) map.set(norm, word);
      });
  });
  return map;
}

// بنجيب 3 كلمات من نفس الملف، قريبة في الطول، ومش موجودة في الجملة
function pickDistractors(answer, sentence, vocab) {
  const normAnswer = normalizeArabic(answer);
  const inSentence = new Set(
    stripMarks(sentence)
      .split(' ')
      .map(function (w) {
        return normalizeArabic(bareWord(w));
      })
  );

  const plain = [];
  const withWaw = [];
  vocab.forEach(function (word, norm) {
    if (norm === normAnswer) return;
    if (inSentence.has(norm)) return;
    if (Math.abs(word.length - answer.length) > 2) return;
    // بنفضّل الكلمات العادية، واللي بادئة بـ"و" بتبقى آخر الاختيارات
    if (/^و./.test(word)) withWaw.push(word);
    else plain.push(word);
  });

  shuffle(plain);
  shuffle(withWaw);
  const pool = plain.concat(withWaw);

  const picked = [];
  const seen = new Set();
  pool.forEach(function (word) {
    if (picked.length >= 3) return;
    const norm = normalizeArabic(word);
    if (seen.has(norm)) return;
    seen.add(norm);
    picked.push(word);
  });

  return picked;
}

// بنحوّل الجملة لسؤال بفراغ مكان الكلمة
function sentenceWithBlank(sentence, index) {
  const words = sentence.split(' ');
  words[index] = QUIZ_BLANK;
  return words.join(' ');
}

// بنعمل أسئلة الجزء ده (من صفحة → لصفحة)
function buildQuizQuestions(file, from, to) {
  const pages = file.textPages || [];
  const start = from === null ? 1 : from;
  const end = to === null ? pages.length : to;

  const sentences = [];
  for (let page = start; page <= end; page++) {
    splitSentences(pages[page - 1] || '').forEach(function (sentence) {
      if (sentenceUsable(sentence) > 0) sentences.push({ text: sentence, page: page });
    });
  }

  shuffle(sentences);

  const vocab = fileVocabulary(file);
  const questions = [];
  let wantMcq = true;

  sentences.forEach(function (item) {
    if (questions.length >= QUIZ_MAX_QUESTIONS) return;

    const answer = pickAnswerWord(item.text);
    if (!answer) return;

    const distractors = pickDistractors(answer.word, item.text, vocab);
    if (distractors.length < 3) return; // مفيش بدائل معقولة → منسألش

    const prompt = sentenceWithBlank(item.text, answer.index);
    if (wantMcq) {
      const options = distractors.concat([answer.word]);
      shuffle(options);
      questions.push({
        kind: 'mcq',
        prompt: prompt,
        answer: answer.word,
        options: options,
        page: item.page
      });
    } else {
      questions.push({
        kind: 'fill',
        prompt: prompt,
        answer: answer.word,
        page: item.page
      });
    }
    wantMcq = !wantMcq;
  });

  return questions;
}

// هل عندنا نص نعمل منه امتحان في الملف ده؟
function fileHasText(file) {
  if (!file || !Array.isArray(file.textPages)) return false;
  return file.textPages.some(function (text) {
    return (text || '').replace(/[^\u0621-\u064A]/g, '').length > 120;
  });
}

/* ---------- تشغيل الامتحان ---------- */

let quizState = null;

// مفتاح نتيجة كل جزء (ملف + مدى الصفحات)
function partKey(fileId, from, to) {
  return from === null ? fileId + ':all' : fileId + ':' + from + '-' + to;
}

function quizScoreOf(subject, key) {
  return subject.quizScores && subject.quizScores[key] ? subject.quizScores[key] : null;
}

function quizTitle(file, from, to) {
  return 'امتحان: ' + file.name + ' — ' + pagesLabel(from, to);
}

// رسالة بسيطة جوه نافذة الامتحان (مفيش نص / نص قليل)
function showQuizNotice(title, message) {
  quizState = { notice: true };
  el.quizTitle.textContent = title;
  el.quizBody.innerHTML = '';
  el.quizFoot.innerHTML = '';

  const p = document.createElement('p');
  p.className = 'quiz-notice';
  p.textContent = message;
  el.quizBody.appendChild(p);

  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'btn btn-ghost';
  close.textContent = 'تمام، سيبها';
  close.addEventListener('click', closeQuiz);
  el.quizFoot.appendChild(close);

  el.quiz.hidden = false;
  close.focus();
}

function openQuiz(subject, file, from, to) {
  // غير الـPDF (أو PDF من غير نص) → بنقول بصراحة إن مفيش نص
  if (!fileHasText(file)) {
    showQuizNotice(
      'مفيش نص في الملف ده',
      'الامتحان بيتعمل من كلام الملف نفسه، و' +
        (/\.pdf$/i.test(file.name)
          ? 'الـPDF ده مفيش فيه نص مقروء (يمكن صور ممسوحة).'
          : 'الملف ده مش PDF فمفيش كلام نقدر نقراه.') +
        ' مش هنألّف أسئلة من عندنا — تقدري تكملي من غير امتحان.'
    );
    return;
  }

  const questions = buildQuizQuestions(file, from, to);

  if (questions.length < 3) {
    showQuizNotice(
      'النص قليل',
      'الجمل الواضحة في الجزء ده مش كفاية نعمل منها امتحان (لقينا ' +
        questions.length +
        ' سؤال). جرّبي امتحان على الملف كله، أو سيبها.'
    );
    return;
  }

  quizState = {
    subject: subject,
    file: file,
    from: from,
    to: to,
    questions: questions,
    index: 0,
    correct: 0,
    answered: false,
    result: null
  };

  el.quizTitle.textContent = quizTitle(file, from, to);
  el.quiz.hidden = false;
  renderQuiz();
}

function closeQuiz() {
  el.quiz.hidden = true;
  quizState = null;

  // بعد ما نقفل، بنحدّث الخطة عشان النتيجة الجديدة تبان جنب الجزء
  const subject = currentSubject();
  if (subject && subject.plan) renderPlan();
}

// بنرسم السؤال الحالي (أو النتيجة في الآخر)
function renderQuiz() {
  if (!quizState || quizState.notice) return;

  el.quizBody.innerHTML = '';
  el.quizFoot.innerHTML = '';

  // ---------- شاشة النتيجة ----------
  if (quizState.result) {
    const score = quizState.result;
    const box = document.createElement('div');
    box.className = 'quiz-result';

    const big = document.createElement('p');
    big.className = 'quiz-score-big';
    big.textContent = score.correct + ' من ' + score.total;
    box.appendChild(big);

    const line = document.createElement('p');
    line.className = 'quiz-score-line';
    const percent = Math.round((score.correct / score.total) * 100);
    line.textContent =
      percent >= 80
        ? 'شغل حلو، كده تمام.'
        : percent >= 50
        ? 'تمام، لسه محتاجة مراجعة بسيطة.'
        : 'محتاجة تراجعي الجزء ده تاني.';
    box.appendChild(line);

    const note = document.createElement('p');
    note.className = 'quiz-note';
    note.textContent = 'النتيجة اتحفظت جنب الجزء في الخطة.';
    box.appendChild(note);

    el.quizBody.appendChild(box);

    const again = document.createElement('button');
    again.type = 'button';
    again.className = 'btn btn-soft';
    again.textContent = 'امتحان تاني';
    again.addEventListener('click', function () {
      openQuiz(quizState.subject, quizState.file, quizState.from, quizState.to);
    });

    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'btn btn-primary';
    close.textContent = 'قفل';
    close.addEventListener('click', closeQuiz);

    el.quizFoot.appendChild(again);
    el.quizFoot.appendChild(close);
    close.focus();
    return;
  }

  // ---------- السؤال ----------
  const question = quizState.questions[quizState.index];
  const total = quizState.questions.length;

  const head = document.createElement('p');
  head.className = 'quiz-progress';
  head.textContent = 'سؤال ' + (quizState.index + 1) + ' من ' + total + ' · صفحة ' + question.page;
  el.quizBody.appendChild(head);

  const prompt = document.createElement('p');
  prompt.className = 'quiz-prompt';
  prompt.textContent = question.prompt;
  el.quizBody.appendChild(prompt);

  // صندوق الصح/الغلط (بنحطه بعد الاختيارات، مش قبلها)
  const feedback = document.createElement('div');
  feedback.className = 'quiz-feedback';
  feedback.hidden = true;

  if (question.kind === 'mcq') {
    const list = document.createElement('div');
    list.className = 'quiz-options';

    question.options.forEach(function (option) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'quiz-option';
      button.textContent = option;
      button.addEventListener('click', function () {
        if (quizState.answered) return;
        answerQuestion(option, list, feedback);
      });
      list.appendChild(button);
    });

    el.quizBody.appendChild(list);
  } else {
    const form = document.createElement('div');
    form.className = 'quiz-fill';

    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'quiz-input';
    input.placeholder = 'اكتبي الكلمة الناقصة';
    input.setAttribute('autocomplete', 'off');

    const check = document.createElement('button');
    check.type = 'button';
    check.className = 'btn btn-primary';
    check.textContent = 'تحقق';
    check.addEventListener('click', function () {
      if (quizState.answered) return;
      answerQuestion(input.value, null, feedback);
    });

    input.addEventListener('keydown', function (event) {
      if (event.key === 'Enter' && !quizState.answered) {
        answerQuestion(input.value, null, feedback);
      }
    });

    form.appendChild(input);
    form.appendChild(check);
    el.quizBody.appendChild(form);
    setTimeout(function () {
      input.focus();
    }, 50);
  }

  el.quizBody.appendChild(feedback);
}

// بنصحّح الإجابة، بنوري الصح/الغلط، وبنحضّر زرار "التالي"
function answerQuestion(given, optionsList, feedback) {
  const question = quizState.questions[quizState.index];
  const correct = normalizeArabic(given) === normalizeArabic(question.answer);
  quizState.answered = true;

  if (correct) quizState.correct += 1;

  if (optionsList) {
    Array.from(optionsList.children).forEach(function (button) {
      button.disabled = true;
      if (normalizeArabic(button.textContent) === normalizeArabic(question.answer)) {
        button.classList.add('is-right');
      } else if (button.textContent === given && !correct) {
        button.classList.add('is-wrong');
      }
    });
  } else {
    const input = el.quizBody.querySelector('.quiz-input');
    if (input) {
      input.disabled = true;
      input.classList.add(correct ? 'is-right' : 'is-wrong');
    }
  }

  feedback.hidden = false;
  feedback.className = 'quiz-feedback ' + (correct ? 'is-right' : 'is-wrong');

  const verdict = document.createElement('p');
  verdict.className = 'quiz-verdict';
  verdict.textContent = correct ? 'إجابة صح ✓' : 'إجابة غلط ✗';
  feedback.appendChild(verdict);

  const answerLine = document.createElement('p');
  answerLine.className = 'quiz-answer';
  answerLine.textContent = 'الإجابة الصح: ' + question.answer;
  feedback.appendChild(answerLine);

  el.quizFoot.innerHTML = '';
  const next = document.createElement('button');
  next.type = 'button';
  next.className = 'btn btn-primary';
  const isLast = quizState.index === quizState.questions.length - 1;
  next.textContent = isLast ? 'شوفي النتيجة' : 'السؤال اللي بعده';
  next.addEventListener('click', function () {
    quizState.answered = false;
    if (isLast) {
      finishQuiz();
    } else {
      quizState.index += 1;
      renderQuiz();
    }
  });
  el.quizFoot.appendChild(next);
  next.focus();
}

// بنحفظ النتيجة جنب الجزء وبنعرضها
function finishQuiz() {
  const subject = quizState.subject;
  const key = partKey(quizState.file.id, quizState.from, quizState.to);

  const score = {
    correct: quizState.correct,
    total: quizState.questions.length,
    at: new Date().toISOString()
  };

  if (!subject.quizScores) subject.quizScores = {};
  subject.quizScores[key] = score;
  saveState();

  quizState.result = score;
  renderQuiz();
}

function initQuiz() {
  if (el.quizClose) el.quizClose.addEventListener('click', closeQuiz);
  if (el.quiz) {
    el.quiz.addEventListener('click', function (event) {
      if (event.target === el.quiz) closeQuiz();
    });
  }
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && el.quiz && !el.quiz.hidden) closeQuiz();
  });
}

/* ==========================================================
   (15) قارئ الملفات (PDF) وتخزين الملفات في المتصفح
   ----------------------------------------------------------
   بايتات الملفات بتتحفظ في IndexedDB (localStorage صغير على
   النصوص بس). القارئ بيعرض صفحات الـPDF بـpdf.js جوه الموقع،
   ويقدر يعلّم جزء الخطة ✓ من جوه من غير ما يقفل.
   ========================================================== */

const FILE_DB_NAME = 'study-planner-files';
const FILE_DB_VERSION = 1;
const FILE_STORE = 'files';
const MAX_STORE_BYTES = 30 * 1024 * 1024; // 30 ميجا للملف الواحد

// رسايل بسيطة بنقولها لو الملف مش محفوظ، بدل شاشة فاضية
const STORE_REASON_TEXT = {
  big: 'الملف أكبر من ٣٠ ميجا، فمش بنحفظه في المتصفح.',
  quota: 'ذاكرة المتصفح اتملّت، فمش قادرين نحفظ الملف.',
  error: 'المتصفح مش سامح إننا نحفظ الملف (يمكن في وضع التصفح المتخفي).'
};

let fileDbPromise = null;

// بنفتح مخزن الملفات مرة واحدة وبنفضل نستخدمه
function openFileDb() {
  if (fileDbPromise) return fileDbPromise;

  fileDbPromise = new Promise(function (resolve, reject) {
    if (!window.indexedDB) {
      reject(new Error('المتصفح مش بيدعم IndexedDB'));
      return;
    }

    const request = indexedDB.open(FILE_DB_NAME, FILE_DB_VERSION);

    request.onupgradeneeded = function () {
      const db = request.result;
      if (!db.objectStoreNames.contains(FILE_STORE)) {
        db.createObjectStore(FILE_STORE, { keyPath: 'id' });
      }
    };
    request.onsuccess = function () {
      resolve(request.result);
    };
    request.onerror = function () {
      reject(request.error || new Error('مش قادرين نفتح مخزن الملفات'));
    };
  });

  // لو فشل، بنصفّر الوعد عشان نحاول تاني في المرة الجاية
  fileDbPromise.catch(function () {
    fileDbPromise = null;
  });

  return fileDbPromise;
}

// بنشغّل عملية واحدة على المخزن وبنرجّع وعد بنتيجتها
function withFileStore(mode, run) {
  return openFileDb().then(function (db) {
    return new Promise(function (resolve, reject) {
      const tx = db.transaction(FILE_STORE, mode);
      const store = tx.objectStore(FILE_STORE);
      let result;

      const request = run(store);
      if (request) {
        request.onsuccess = function () {
          result = request.result;
        };
        request.onerror = function () {
          reject(request.error);
        };
      }

      tx.oncomplete = function () {
        resolve(result);
      };
      tx.onerror = function () {
        reject(tx.error);
      };
      tx.onabort = function () {
        reject(tx.error);
      };
    });
  });
}

function getFileRecord(id) {
  return withFileStore('readonly', function (store) {
    return store.get(id);
  });
}

function deleteFileRecord(id) {
  return withFileStore('readwrite', function (store) {
    return store.delete(id);
  });
}

// بنحفظ الملف نفسه في المتصفح، وبترجّع { stored, reason }
async function saveFileBytes(fileId, file) {
  if (!file || typeof file.size !== 'number') return { stored: false, reason: 'error' };
  if (file.size > MAX_STORE_BYTES) return { stored: false, reason: 'big' };

  try {
    await withFileStore('readwrite', function (store) {
      return store.put({
        id: fileId,
        name: file.name,
        size: file.size,
        type: file.type,
        blob: file,
        savedAt: Date.now()
      });
    });
    return { stored: true };
  } catch (error) {
    console.warn('مش قادرين نحفظ الملف في المتصفح:', error);
    const quota = error && (error.name === 'QuotaExceededError' || error.code === 22);
    return { stored: false, reason: quota ? 'quota' : 'error' };
  }
}

function forgetFileBytes(fileId) {
  deleteFileRecord(fileId).catch(function () {});
}

// بننزّل الملف اللي محفوظ في المتصفح (للصور والـWord وأي حاجة مش PDF)
async function downloadFile(file) {
  let record = null;
  try {
    record = await getFileRecord(file.id);
  } catch (error) {
    record = null;
  }

  if ((!record || !record.blob) && file.url) {
    const blob = await fetchBundledFile(file);
    if (blob) record = { blob: blob, name: file.name };
  }

  if (!record || !record.blob) {
    toast(
      'الملف ده مش محفوظ في المتصفح' +
        (file.storeReason && STORE_REASON_TEXT[file.storeReason] ? ' — ' + STORE_REASON_TEXT[file.storeReason] : '') +
        ' ارفعيه تاني من جهازك لو محتاجاه.'
    );
    return;
  }

  const url = URL.createObjectURL(record.blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name || record.name || 'file';
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(function () {
    URL.revokeObjectURL(url);
  }, 4000);

  toast('بننزّل الملف…');
}

/* ---------- حالة القارئ ---------- */

let readerState = null;

function isPdfName(file) {
  return Boolean(file) && /\.pdf$/i.test(file.name || '');
}

function isReaderCurrent(state) {
  return Boolean(state) && readerState === state && el.reader && !el.reader.hidden;
}

// بنفتح القارئ على صفحات جزء معين (from/to) أو على الملف كله (from = null)
async function openReader(subject, file, from, to) {
  if (!file) return;

  if (!isPdfName(file)) {
    toast('الملف ده مش PDF، فمفيش صفحات نعرضها. تقدري تنزّليه من زرار «تنزيل».');
    return;
  }

  closeReader();

  const hasPart = from !== null && from !== undefined && to !== null && to !== undefined;

  const state = {
    subject: subject,
    file: file,
    item: { fileId: file.id, from: hasPart ? from : null, to: hasPart ? to : null },
    mode: hasPart ? 'part' : 'file',
    doc: null,
    total: typeof file.pages === 'number' && file.pages > 0 ? file.pages : null,
    scope: [],
    current: hasPart ? from : 1,
    observer: null,
    scrollHandler: null,
    liveBlob: null,
    lastWidth: 0
  };

  readerState = state;

  el.reader.hidden = false;
  document.body.classList.add('is-locked');
  el.readerProgressBar.style.width = '0%';
  setReaderHeader();
  updateReaderDoneButton();
  showReaderMessage('بنجهّز الصفحات…', 'استني لحظة، بنقرا الملف من المتصفح.');

  await startReaderDocument(state);
}

async function startReaderDocument(state) {
  const file = state.file;

  // (1) بايتات الملف: من الاختيار الحالي، أو من اللي محفوظ في المتصفح
  let blob = state.liveBlob;

  if (!blob) {
    let record = null;
    try {
      record = await getFileRecord(file.id);
    } catch (error) {
      record = null;
    }
    if (!isReaderCurrent(state)) return;
    blob = record && record.blob ? record.blob : null;
  }

  // ملف جوه الموقع (مش من رفعها): بنجيبه من نفس الموقع ونحفظه
  let bundledFailed = false;
  if (!blob && file.url) {
    blob = await fetchBundledFile(file);
    if (!isReaderCurrent(state)) return;
    if (!blob) bundledFailed = true;
  }

  if (!blob) {
    showReaderMissing(state, bundledFailed);
    return;
  }

  // (2) مكتبة pdf.js
  let lib;
  try {
    lib = await loadPdfJs();
  } catch (error) {
    if (!isReaderCurrent(state)) return;
    showReaderMessage(
      'مش قادرين نحمّل قارئ الـPDF',
      'القارئ محتاج نت أول مرة عشان يحمّل مكتبة pdf.js. جرّبي تاني والنت شغال.'
    );
    return;
  }
  if (!isReaderCurrent(state)) return;

  // (3) الملف نفسه
  try {
    const bytes = await blob.arrayBuffer();
    const doc = await lib.getDocument({ data: bytes }).promise;

    if (!isReaderCurrent(state)) {
      if (doc.destroy) doc.destroy();
      return;
    }

    state.doc = doc;
    state.total = doc.numPages;

    if (state.mode === 'part' && (state.item.to === null || state.item.to > doc.numPages)) {
      state.item.to = doc.numPages;
    }

    setReaderHeader();
    buildReaderPages(state);
  } catch (error) {
    console.warn('مش قادرين نفتح الـPDF:', error);
    if (!isReaderCurrent(state)) return;
    showReaderMessage(
      'الملف مش راضي يتفتح',
      'حاولنا نقراه من المتصفح بس مش عارفين نعرضه. يمكن الملف بايظ أو متشفر بكلمة سر.'
    );
  }
}

function setReaderHeader() {
  const state = readerState;
  if (!state) return;

  el.readerTitle.textContent = state.file.name;

  const parts = [];
  if (state.mode === 'part') {
    parts.push('جزء من الخطة: ' + pagesLabel(state.item.from, state.item.to));
  } else {
    parts.push('الملف كله');
  }
  if (state.total) parts.push(state.total + ' صفحة');
  el.readerSub.textContent = parts.join(' · ');

  // زرار «شوف الملف كله» مالوش لازمة لو القارئ مفتوح على الملف كله أصلًا
  el.readerScope.hidden = state.item.from === null;
  el.readerScope.textContent = state.mode === 'part' ? 'شوف الملف كله' : 'رجّع للجزء';
}

function showReaderMessage(title, message) {
  el.readerBody.innerHTML = '';
  el.readerBody.scrollTop = 0;

  const box = document.createElement('div');
  box.className = 'reader-msg';

  const strong = document.createElement('strong');
  strong.textContent = title;
  box.appendChild(strong);

  if (message) {
    const p = document.createElement('p');
    p.textContent = message;
    box.appendChild(p);
  }

  el.readerBody.appendChild(box);

  el.readerPos.textContent = '';
  el.readerPrev.disabled = true;
  el.readerNext.disabled = true;
}

// الملف مش محفوظ في المتصفح: بنقول كده بصراحة، وبنسمح تختاره تاني من الجهاز
function showReaderMissing(state, bundledFailed) {
  showReaderMessage('', '');

  const box = el.readerBody.querySelector('.reader-msg');
  box.innerHTML = '';

  const strong = document.createElement('strong');
  strong.textContent = bundledFailed ? 'مش قادرين نفتح الملف دلوقتي' : 'مش لاقيين الملف جوه المتصفح';
  box.appendChild(strong);

  const reason = bundledFailed
    ? 'الملف موجود جوه الموقع بس تحميله مش ناجح — يمكن النت واقف.'
    : state.file.storeReason && STORE_REASON_TEXT[state.file.storeReason]
      ? STORE_REASON_TEXT[state.file.storeReason]
      : 'مفيش نسخة من الملف محفوظة في المتصفح (يمكن رُفعت قبل ما نخزّن الملفات).';

  const p = document.createElement('p');
  p.textContent = reason + ' عشان تقراي هنا، اختاري الملف من جهازك تاني — بنحفظه ومش محتاجة تشيليه من المواد.';
  box.appendChild(p);

  const label = document.createElement('label');
  label.className = 'btn btn-primary btn-sm';
  label.setAttribute('for', 'reader-repick');
  label.textContent = 'اختاري الملف من جهازك';
  box.appendChild(label);

  el.readerRepick.onchange = function (event) {
    const picked = (event.target.files || [])[0];
    event.target.value = '';
    if (!picked) return;
    repickReaderFile(state, picked);
  };
}

async function repickReaderFile(state, picked) {
  if (!isReaderCurrent(state)) return;

  if (!isPdfFile(picked)) {
    toast('الملف ده مش PDF.');
    return;
  }

  // بنعرضه على طول من الملف اللي اتاختار، وبنحاول نحفظه كمان
  state.liveBlob = picked;
  showReaderMessage('بنحفظ الملف…', 'استني لحظة.');

  const saved = await saveFileBytes(state.file.id, picked);
  if (!isReaderCurrent(state)) return;

  state.file.stored = saved.stored;
  state.file.storeReason = saved.reason || null;
  if (saved.stored) saveState();

  await startReaderDocument(state);
}

function buildReaderPages(state) {
  if (state.observer) {
    state.observer.disconnect();
    state.observer = null;
  }

  el.readerBody.innerHTML = '';
  el.readerBody.scrollTop = 0;
  state.lastWidth = el.readerBody.clientWidth;

  const total = state.total || 0;
  const from = state.mode === 'part' ? Math.max(1, state.item.from) : 1;
  const to = state.mode === 'part' ? Math.min(total, state.item.to) : total;

  state.scope = [];
  for (let page = from; page <= to; page++) state.scope.push(page);

  if (state.scope.length === 0) {
    showReaderMessage('مفيش صفحات نعرضها', 'الجزء ده مش فيه صفحات.');
    return;
  }

  const partFrom = state.item.from;
  const partTo = state.item.to;

  state.observer = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) renderReaderPage(state, entry.target);
      });
    },
    { root: el.readerBody, rootMargin: '900px 0px' }
  );

  state.scope.forEach(function (pageNumber) {
    const wrap = document.createElement('div');
    wrap.className = 'reader-page';
    wrap.dataset.page = String(pageNumber);

    const tag = document.createElement('div');
    tag.className = 'reader-page-tag';

    const num = document.createElement('span');
    num.textContent = 'صفحة ' + pageNumber;
    tag.appendChild(num);

    // في وضع «الملف كله» بنعلّم الصفحات اللي في جزء الخطة
    if (state.mode === 'file' && partFrom !== null && pageNumber >= partFrom && pageNumber <= partTo) {
      const badge = document.createElement('span');
      badge.className = 'part-badge';
      badge.textContent = 'جزء الخطة';
      tag.appendChild(badge);
      wrap.classList.add('is-part');
    }

    const canvas = document.createElement('canvas');
    wrap.appendChild(tag);
    wrap.appendChild(canvas);

    el.readerBody.appendChild(wrap);
    state.observer.observe(wrap);
  });

  state.current = state.scope[0];
  updateReaderPos(state);
  bindReaderScroll(state);

  // بنبدأ رسم أول صفحة على طول
  renderReaderPage(state, el.readerBody.querySelector('.reader-page'));
}

async function renderReaderPage(state, wrap) {
  if (!wrap || wrap.dataset.state) return;

  wrap.dataset.state = 'pending';
  wrap.classList.add('is-loading');

  const pageNumber = Number(wrap.dataset.page);
  const canvas = wrap.querySelector('canvas');

  try {
    const page = await state.doc.getPage(pageNumber);
    if (!isReaderCurrent(state) || !canvas.isConnected) return;

    const base = page.getViewport({ scale: 1 });
    const cssWidth = Math.max(140, wrap.clientWidth || el.readerBody.clientWidth - 20);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const viewport = page.getViewport({ scale: (cssWidth / base.width) * dpr });

    canvas.width = Math.max(1, Math.round(viewport.width));
    canvas.height = Math.max(1, Math.round(viewport.height));
    canvas.style.width = '100%';
    canvas.style.height = 'auto';

    const context = canvas.getContext('2d', { alpha: false });
    await page.render({ canvasContext: context, viewport: viewport }).promise;

    if (!canvas.isConnected) return;

    wrap.dataset.state = 'rendered';
    wrap.classList.remove('is-loading');
    wrap.classList.add('is-ready');
    updateReaderPos(state);
  } catch (error) {
    console.warn('مش قادرين نعرض الصفحة ' + pageNumber + ':', error);
    wrap.dataset.state = 'failed';
    wrap.classList.remove('is-loading');
    wrap.classList.add('is-failed');

    const note = document.createElement('p');
    note.className = 'reader-page-fail';
    note.textContent = 'الصفحة ' + pageNumber + ' مش راضية تتعرض.';
    wrap.appendChild(note);
  }
}

function bindReaderScroll(state) {
  if (state.scrollHandler) {
    el.readerBody.removeEventListener('scroll', state.scrollHandler);
  }

  let ticking = false;

  state.scrollHandler = function () {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      if (!isReaderCurrent(state)) return;
      updateReaderPos(state);
    });
  };

  el.readerBody.addEventListener('scroll', state.scrollHandler, { passive: true });
}

// بيقول إحنا في أنهي صفحة، وبيحرّك الشريط الرفيع
function updateReaderPos(state) {
  const pages = Array.from(el.readerBody.querySelectorAll('.reader-page'));
  if (pages.length === 0) return;

  const bodyTop = el.readerBody.getBoundingClientRect().top;
  let current = pages[0];

  pages.forEach(function (page) {
    const top = page.getBoundingClientRect().top - bodyTop;
    if (top <= 40) current = page;
  });

  const pageNumber = Number(current.dataset.page);
  state.current = pageNumber;

  const total = state.total || pages.length;
  el.readerPos.textContent = 'صفحة ' + pageNumber + ' من ' + total;

  const index = pages.indexOf(current);
  const percent = pages.length > 1 ? Math.round((index / (pages.length - 1)) * 100) : 100;
  el.readerProgressBar.style.width = percent + '%';

  el.readerPrev.disabled = index <= 0;
  el.readerNext.disabled = index >= pages.length - 1;
}

function scrollToReaderPage(wrap) {
  if (!wrap) return;
  el.readerBody.scrollTo({ top: wrap.offsetTop - 8, behavior: 'smooth' });
}

// التنقل بين الصفحات (السابقة / التالية) جوه الجزء أو الملف
function readerStep(direction) {
  const state = readerState;
  if (!state) return;

  const pages = Array.from(el.readerBody.querySelectorAll('.reader-page'));
  if (pages.length === 0) return;

  let index = pages.findIndex(function (page) {
    return Number(page.dataset.page) === state.current;
  });
  if (index === -1) index = 0;

  const next = Math.min(pages.length - 1, Math.max(0, index + direction));
  scrollToReaderPage(pages[next]);
}

// التبديل بين «الجزء» و«الملف كله»
function toggleReaderScope() {
  const state = readerState;
  if (!state || state.item.from === null) return;

  state.mode = state.mode === 'part' ? 'file' : 'part';
  setReaderHeader();

  const keep = state.current;
  buildReaderPages(state);

  const target = el.readerBody.querySelector('.reader-page[data-page="' + keep + '"]');
  if (target) {
    el.readerBody.scrollTop = target.offsetTop - 8;
    updateReaderPos(state);
  }
}

/* ---------- علامة الإنجاز من جوه القارئ ---------- */

function updateReaderDoneButton() {
  const state = readerState;
  if (!state) return;

  const done = isItemDone(state.subject, state.item);
  const whole = state.item.from === null;

  if (done) {
    el.readerDone.className = 'btn btn-ghost btn-block';
    el.readerDone.textContent = (whole ? 'الملف متعلّم ✓' : 'الجزء متعلّم ✓') + ' — اضغطي تشيلي العلامة';
  } else {
    el.readerDone.className = 'btn btn-primary btn-block';
    el.readerDone.textContent = whole ? 'خلصت الملف كله ✓' : 'خلصت الجزء ده ✓';
  }
}

function toggleReaderDone() {
  const state = readerState;
  if (!state) return;

  const done = isItemDone(state.subject, state.item);
  setItemDone(state.subject, state.item, !done);

  updateReaderDoneButton();
  renderPlan();
  toast(done ? 'شيلنا علامة الجزء' : 'تمام، الجزء اتعلّم ✓');
}

function closeReader() {
  const state = readerState;
  readerState = null;

  if (state) {
    if (state.observer) state.observer.disconnect();
    if (state.scrollHandler) el.readerBody.removeEventListener('scroll', state.scrollHandler);
    if (state.doc && state.doc.destroy) {
      try {
        state.doc.destroy();
      } catch (error) {
        console.warn('مش قادرين نقفل ملف الـPDF:', error);
      }
    }
  }

  if (!el.reader) return;

  el.reader.hidden = true;
  el.readerBody.innerHTML = '';
  el.readerRepick.onchange = null;
  el.readerProgressBar.style.width = '0%';
  document.body.classList.remove('is-locked');
}

function initReader() {
  if (!el.reader) return;

  el.readerClose.addEventListener('click', closeReader);
  el.readerPrev.addEventListener('click', function () {
    readerStep(-1);
  });
  el.readerNext.addEventListener('click', function () {
    readerStep(1);
  });
  el.readerScope.addEventListener('click', toggleReaderScope);
  el.readerDone.addEventListener('click', toggleReaderDone);

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && !el.reader.hidden) closeReader();
  });

  // لو العرض اتغير (موبايل اتلف تاني مثلًا) بنعيد رسم الصفحات القريبة
  let resizeTimer = null;

  window.addEventListener('resize', function () {
    if (!readerState) return;

    const width = el.readerBody.clientWidth;
    if (Math.abs(width - (readerState.lastWidth || width)) < 8) return;
    readerState.lastWidth = width;

    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      const state = readerState;
      if (!state) return;

      const bodyRect = el.readerBody.getBoundingClientRect();
      const keep = state.current;

      Array.from(el.readerBody.querySelectorAll('.reader-page')).forEach(function (wrap) {
        const rect = wrap.getBoundingClientRect();
        const near = rect.bottom > bodyRect.top - 900 && rect.top < bodyRect.bottom + 900;

        delete wrap.dataset.state;
        wrap.classList.remove('is-ready');
        wrap.classList.remove('is-failed');

        const canvas = wrap.querySelector('canvas');
        if (canvas) {
          canvas.width = 1;
          canvas.height = 1;
        }

        if (near) renderReaderPage(state, wrap);
      });

      const target = el.readerBody.querySelector('.reader-page[data-page="' + keep + '"]');
      if (target) el.readerBody.scrollTop = target.offsetTop - 8;
      updateReaderPos(state);
    }, 250);
  });
}

/* ==========================================================
   (16) مادة جاهزة في الموقع (ملخص التفكير الابتكاري)
   ----------------------------------------------------------
   الملف ده جزء من الموقع نفسه (materials/...)، فبيظهر لأول
   مرة لوحده كأنها رفعته: ملف مقروء + خطة بالمحاضرات.
   البايتات بتتحفظ في المتصفح أول ما تفتح الصفحة (أو أول ما
   تفتحي القارئ)، وبعد كده بيشتغل من غير نت.
   ========================================================== */

const SEED_MATERIALS = [
  {
    key: 'creative-thinking',
    subjectName: 'التفكير الابتكاري',
    file: {
      id: 'seed-creative-thinking-file',
      name: 'ملخص مادة التفكير الابتكاري.pdf',
      size: 598286,
      pages: 22,
      url: 'materials/creative-thinking-summary.pdf'
    },
    // حدود المحاضرات من الملف نفسه (كل محاضرة في يوم)
    lectures: [
      { title: 'المحاضرة الأولى: التفكير والعقل والذكاء', from: 1, to: 2 },
      { title: 'المحاضرة الثانية: أنماط التفكير، الدماغ، والذاكرة', from: 3, to: 5 },
      { title: 'المحاضرة الثالثة: الذكاء، مقاييسه، تعليم التفكير، والبيئة الملائمة', from: 6, to: 8 },
      { title: 'المحاضرة الرابعة: التفكير الابتكاري والإبداعي', from: 9, to: 11 },
      { title: 'المحاضرة الخامسة: قواعد الإبداع، طرق توليد الأفكار', from: 12, to: 13 },
      { title: 'المحاضرة السادسة: مهارات التفكير الابتكاري والإبداعي، بلوم', from: 14, to: 22 }
    ]
  }
];

// بنضيف المواد الجاهزة مرة واحدة بس. لو اتمسحت، مش بترجع تاني.
function seedMaterials() {
  if (!state.seeded || typeof state.seeded !== 'object') state.seeded = {};

  let changed = false;

  SEED_MATERIALS.forEach(function (seed) {
    if (state.seeded[seed.key]) return;

    // اسم المادة: لو الاسم مشغول، بناخد اسم واضح يفرّقها
    let name = seed.subjectName;
    const taken = state.subjects.some(function (item) {
      return (item.name || '').trim() === name;
    });
    if (taken) name = seed.subjectName + ' — ملخص المحاضرات';

    const subject = {
      id: uid('s'),
      name: name,
      files: [
        {
          id: seed.file.id,
          name: seed.file.name,
          size: seed.file.size,
          pages: seed.file.pages,
          textPages: null,
          stored: false,
          storeReason: null,
          url: seed.file.url
        }
      ],
      done: {},
      donePages: {},
      quizScores: {},
      period: {
        mode: 'days',
        start: todayISO(),
        end: addDaysISO(todayISO(), seed.lectures.length - 1),
        days: seed.lectures.length,
        hoursPerDay: null
      },
      plan: {
        builtAt: new Date().toISOString(),
        units: seed.file.pages,
        days: seed.lectures.map(function (lecture, index) {
          return {
            date: addDaysISO(todayISO(), index),
            items: [{ fileId: seed.file.id, from: lecture.from, to: lecture.to, label: lecture.title }]
          };
        })
      }
    };

    state.subjects.push(subject);
    state.seeded[seed.key] = true;
    changed = true;

    // بنجهّز بايتات الملف ونصه في الخلفية
    hydrateSeededFile(subject, seed.file.id);
  });

  if (changed) saveState();
}

// بنجيب الملف من الموقع، بنحفظه في المتصفح، وبنقرا نصه للامتحان
async function hydrateSeededFile(subject, fileId) {
  const file = subject.files.find(function (item) {
    return item.id === fileId;
  });
  if (!file || !file.url) return;

  try {
    const response = await fetch(file.url);
    if (!response.ok) return;

    const blob = await response.blob();
    const saved = await saveFileBytes(file.id, blob);
    file.stored = saved.stored;
    file.storeReason = saved.reason || null;

    if (isPdfFile(blob)) {
      const info = await readPdfInfo(blob);
      file.pages = info.pages;
      file.textPages = info.texts;
    }

    saveState();

    if (currentSubjectId === subject.id) {
      renderFiles();
      renderPlan();
    }
  } catch (error) {
    console.warn('مش قادرين نجهّز الملف اللي جوه الموقع:', error);
  }
}

// بنجيب بايتات ملف موجود جوه الموقع (لو مش محفوظ في المتصفح)
async function fetchBundledFile(file) {
  if (!file || !file.url) return null;

  try {
    const response = await fetch(file.url);
    if (!response.ok) return null;

    const blob = await response.blob();

    saveFileBytes(file.id, blob)
      .then(function (saved) {
        file.stored = saved.stored;
        file.storeReason = saved.reason || null;
        saveState();
      })
      .catch(function () {});

    return blob;
  } catch (error) {
    console.warn('مش قادرين نجيب الملف من الموقع:', error);
    return null;
  }
}

/* ==========================================================
   (17) البداية
   ========================================================== */

// لو المتصفح جاب نسخة قديمة من style.css (كاش)، بنجيبها تاني مرة واحدة
// بباراميتر جديد عشان الشكل ما يفضلش مكسور لحد ما الكاش يخلص لوحده.
function refreshStaleStylesheet() {
  let loaded = '';
  try {
    loaded = getComputedStyle(document.documentElement).getPropertyValue('--build').trim();
  } catch (error) {
    return;
  }
  loaded = loaded.replace(/^["']|["']$/g, '');
  if (!loaded || loaded === APP_BUILD) return;

  const retryKey = 'study-planner-css-retry';
  let tried = false;
  try {
    tried = sessionStorage.getItem(retryKey) === APP_BUILD;
  } catch (error) {
    tried = false;
  }
  if (tried) return;

  try {
    sessionStorage.setItem(retryKey, APP_BUILD);
  } catch (error) {
    // مفيش sessionStorage؟ بنكمل عادي
  }

  const link = document.querySelector('link[href*="style.css"]');
  if (!link) return;
  link.href = 'style.css?v=' + encodeURIComponent(APP_BUILD) + '&t=' + Date.now();
}

function init() {
  refreshStaleStylesheet();
  state = loadState();
  seedMaterials();
  bindEvents();
  initTheme();
  initQuiz();
  initReader();
  renderHome();
}

init();
