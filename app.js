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
      if (!Array.isArray(subject.files)) subject.files = [];

      subject.files.forEach(function (file) {
        if (typeof file.pages !== 'number') file.pages = null;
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

// بترجّع عدد الصفحات، أو null لو مقدرناش نقراه
async function readPdfPageCount(file) {
  const lib = await loadPdfJs();
  const data = await file.arrayBuffer();
  const doc = await lib.getDocument({ data: data }).promise;
  const count = doc.numPages;
  if (doc.destroy) doc.destroy();
  return count;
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

    row.appendChild(icon);
    row.appendChild(name);
    row.appendChild(chip);
    row.appendChild(size);
    row.appendChild(remove);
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

  // لو حددت ساعات في اليوم، بنقسّمها على عدد الحاجات المطلوبة في اليوم
  const hours = subject.period && subject.period.hoursPerDay;
  if (hours) {
    const time = document.createElement('span');
    time.className = 'day-time';
    time.textContent = formatHours(hours / itemsOnDay);
    row.appendChild(time);
  }

  return row;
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

    if (isPdfFile(file)) {
      setUploadStatus('بنجيب عدد صفحات ' + file.name + '… (' + (index + 1) + ' من ' + picked.length + ')');
      try {
        pages = await readPdfPageCount(file);
      } catch (error) {
        console.warn('مش قادرين نقرا عدد صفحات الـPDF:', error);
        pdfFailed += 1;
        pages = null;
      }
    }

    // بنحفظ الاسم والحجم وعدد الصفحات بس — الملف نفسه مش بيتحفظ
    subject.files.push({ id: uid('f'), name: file.name, size: file.size, pages: pages });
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
   (14) البداية
   ========================================================== */

function init() {
  state = loadState();
  bindEvents();
  initTheme();
  renderHome();
}

init();
