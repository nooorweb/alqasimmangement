import seed from './data.json' with { type: 'json' };
import { DEMO_CREDENTIALS, DEMO_STORAGE_KEY } from './config.js';
import { samplePdf } from './pdf.js';

let database;
const clone = value => structuredClone(value);
const today = () => new Date().toISOString().slice(0, 10);
const nextId = (rows, key = 'id') => Math.max(0, ...rows.map(row => Number(row[key]))) + 1;
const fail = (message, status = 422) => {
  const error = new Error(message);
  error.response = { status, data: { message } };
  throw error;
};

function loadDatabase() {
  if (!database) {
    try {
      database = JSON.parse(localStorage.getItem(DEMO_STORAGE_KEY)) || clone(seed);
    } catch {
      database = clone(seed);
    }
  }
  return database;
}

function save() {
  // shortcut: restricted browsers keep edits in memory; enable storage to retain them after refresh.
  try { localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(database)); } catch { /* In-memory demo still works. */ }
}

function enrollmentView(row) {
  const course = database.courses.find(course => course.id === Number(row.course_id));
  return { ...row, name: row.full_name, student_name: row.full_name, student_email: row.email,
    enrollment_id: row.id, course_id: Number(row.course_id), course_title: course?.title || 'Removed course',
    course_name: course?.title || 'Removed course', course_fee: Number(row.total_fee ?? course?.fee ?? 0) };
}

function getEnrollment(id) {
  const row = database.enrollments.find(row => String(row.id) === String(id));
  return row ? enrollmentView(row) : fail('Enrollment not found.', 404);
}

function balance(enrollmentId, excludeFeeId) {
  const enrollment = getEnrollment(enrollmentId);
  const paid = database.fees.filter(fee => fee.enrollment_id === enrollment.id && fee.id !== excludeFeeId)
    .reduce((sum, fee) => sum + Number(fee.amount_paid), 0);
  const remaining = Math.max(0, enrollment.course_fee - Number(enrollment.discount || 0) - paid);
  return { total_fee: enrollment.course_fee, discount: Number(enrollment.discount || 0), remaining_fee: remaining,
    payment_status: remaining === 0 ? 'paid' : paid > 0 ? 'partial' : 'unpaid' };
}

function feeView(fee) {
  return { ...getEnrollment(fee.enrollment_id), ...fee, ...balance(fee.enrollment_id) };
}

function receiptView(receipt) {
  const summary = balance(receipt.enrollment_id);
  return { ...getEnrollment(receipt.enrollment_id), ...receipt, ...summary,
    total_course_fee: summary.total_fee, remaining_balance: summary.remaining_fee, status: summary.payment_status };
}

function certificateView(certificate) {
  return { ...getEnrollment(certificate.enrollment_id), ...certificate };
}

function list(rows, key, params = {}) {
  const filtered = rows.filter(row => {
    const search = String(params.search || '').toLowerCase();
    if (search && !Object.values(row).some(value => String(value ?? '').toLowerCase().includes(search))) return false;
    if (params.cnic && !String(row.cnic_no || '').includes(params.cnic)) return false;
    return ['course_id', 'student_id', 'enrollment_id', 'status', 'payment_status', 'level', 'cnic_no']
      .every(field => !params[field] || String(row[field]) === String(params[field]));
  });
  const limit = Math.max(1, Number(params.limit) || 100);
  const totalPages = Math.max(1, Math.ceil(filtered.length / limit));
  const page = Math.min(totalPages, Math.max(1, Number(params.page) || 1));
  return { [key]: filtered.slice((page - 1) * limit, page * limit),
    pagination: { total_items: filtered.length, total_pages: totalPages, current_page: page, per_page: limit } };
}

function addPayment(payload) {
  const enrollment = getEnrollment(payload.enrollment_id);
  const amount = Number(payload.amount_paid);
  if (!Number.isFinite(amount) || amount <= 0) fail('Enter a payment greater than zero.');
  if (amount > balance(enrollment.id).remaining_fee) fail('Payment exceeds the remaining balance.');
  const fee = { id: nextId(database.fees), enrollment_id: enrollment.id, amount_paid: amount,
    payment_date: payload.payment_date || today(), payment_method: payload.payment_method || 'cash', notes: payload.notes || '' };
  database.fees.push(fee);
  const receipt = { id: nextId(database.receipts), fee_id: fee.id, enrollment_id: enrollment.id,
    receipt_number: `DEMO-RCP-${String(nextId(database.receipts)).padStart(4, '0')}`,
    receipt_type: payload.receipt_type || 'installment', amount_paid: amount,
    payment_date: fee.payment_date, payment_method: fee.payment_method, received_by: payload.received_by || 'Demo Admin', notes: fee.notes };
  database.receipts.push(receipt);
  return { fee, receipt };
}

function dashboardStats() {
  const enrollments = database.enrollments.map(enrollmentView);
  const enrollmentStatus = { total: enrollments.length };
  for (const status of ['pending', 'enrolled', 'completed', 'cancelled']) {
    enrollmentStatus[status] = enrollments.filter(row => row.status === status).length;
  }
  const active = enrollments.filter(row => ['enrolled', 'completed'].includes(row.status));
  const summaries = active.map(row => balance(row.id));
  const perCourse = database.courses.map(course => {
    const rows = enrollments.filter(row => row.course_id === course.id);
    return { course: course.title, count: rows.length,
      pending: rows.filter(row => row.status === 'pending').length,
      enrolled: rows.filter(row => row.status === 'enrolled').length,
      completed: rows.filter(row => row.status === 'completed').length,
      collected: database.fees.filter(fee => rows.some(row => row.id === fee.enrollment_id)).reduce((sum, fee) => sum + fee.amount_paid, 0),
      expected: rows.filter(row => row.status !== 'pending').reduce((sum, row) => sum + row.course_fee - Number(row.discount || 0), 0) };
  });
  return { enrollmentStatus, enrollmentsPerCourse: perCourse, feePerCourse: perCourse, recentAdmissions: perCourse,
    feeStats: { total_collected: database.fees.reduce((sum, fee) => sum + fee.amount_paid, 0),
      fully_paid: summaries.filter(row => row.payment_status === 'paid').length,
      partial: summaries.filter(row => row.payment_status === 'partial').length,
      unpaid: summaries.filter(row => row.payment_status === 'unpaid').length },
    certificateStats: { total_generated: database.certificates.length, downloaded: database.certificates.filter(row => row.status === 'downloaded').length },
    monthlyTrend: ['2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12'].map(month => {
      const rows = enrollments.filter(row => row.created_at.startsWith(month));
      return { month: new Date(`${month}-01T12:00:00Z`).toLocaleString('en', { month: 'short' }), applications: rows.length,
        enrollments: rows.filter(row => row.status !== 'pending').length, completions: rows.filter(row => row.status === 'completed').length };
    }) };
}

function handle(config) {
  loadDatabase();
  const method = (config.method || 'get').toLowerCase();
  const parts = config.url.split('?')[0].split('/').filter(Boolean).map(decodeURIComponent);
  const [resource, id, action] = parts;
  const payload = typeof config.data === 'string' ? JSON.parse(config.data) : config.data || {};
  const params = config.params || {};

  if (resource === 'auth') {
    if (id === 'verify') return { user: database.user };
    if (id === 'login' && (payload.username !== DEMO_CREDENTIALS.username || payload.password !== DEMO_CREDENTIALS.password)) {
      fail('Use the demo credentials shown on the login screen.', 401);
    }
    if (id === 'signup') fail('Use the demo login to explore this preview.');
    return { token: 'demo-preview-token', user: database.user };
  }
  if (resource === 'dashboard') return dashboardStats();
  if (resource === 'verify') return getEnrollment(database.enrollments.find(row => row.enrollment_number === id)?.id);

  if (resource === 'courses') {
    const index = database.courses.findIndex(row => String(row.id) === id);
    if (method === 'get') return id ? database.courses[index] || fail('Course not found.', 404) : list(database.courses, 'courses', params);
    if (method === 'post' || method === 'put') {
      if (!payload.title?.trim() || !Number.isFinite(Number(payload.fee)) || Number(payload.fee) < 0) fail('Enter a course title and valid fee.');
      if (method === 'put' && index < 0) fail('Course not found.', 404);
      const course = { ...(database.courses[index] || {}), ...payload, id: method === 'post' ? nextId(database.courses) : Number(id), fee: Number(payload.fee) };
      if (method === 'post') database.courses.push(course); else database.courses[index] = course;
      return course;
    }
    if (method === 'delete') {
      if (database.enrollments.some(row => row.course_id === Number(id))) fail('This course has applicants or enrollments.');
      database.courses = database.courses.filter(row => String(row.id) !== id);
      return { success: true };
    }
  }

  if (resource === 'students' || resource === 'enrollments') {
    const index = database.enrollments.findIndex(row => String(row.id) === id || row.email === id || row.cnic_no === id);
    if (method === 'get') {
      if (id === 'stats') return dashboardStats().enrollmentStatus;
      if (!id) return list(database.enrollments.map(enrollmentView), resource, params);
      const row = database.enrollments[index];
      if (!row) fail('Student not found.', 404);
      return { ...enrollmentView(row), enrollments: database.enrollments.filter(item => item.cnic_no === row.cnic_no).map(enrollmentView) };
    }
    if (method === 'post') {
      const applicant = database.enrollments.find(row => row.id === Number(payload.student_id));
      const course = database.courses.find(row => row.id === Number(payload.course_id));
      if (!course || !(payload.full_name || applicant?.full_name)) fail('A name and course are required.');
      const newId = nextId(database.enrollments);
      const row = { ...applicant, ...payload, id: newId, student_id: applicant?.student_id || newId,
        full_name: payload.full_name || applicant?.full_name, course_id: course.id, status: payload.status || 'pending',
        total_fee: course.fee, discount: 0, enrollment_number: `DEMO-2026-${String(newId).padStart(3, '0')}`,
        created_at: new Date().toISOString(), admission_date: payload.enrollment_date || today() };
      database.enrollments.push(row);
      return enrollmentView(row);
    }
    if (index < 0) fail('Enrollment not found.', 404);
    const row = database.enrollments[index];
    if (method === 'delete') {
      database.enrollments.splice(index, 1);
      for (const key of ['fees', 'receipts', 'certificates']) database[key] = database[key].filter(item => item.enrollment_id !== row.id);
      return { success: true };
    }
    if (action === 'toggle-status') {
      row.status = row.status === 'completed' ? 'enrolled' : 'completed';
      return { success: true, message: 'Demo status updated.', enrollment: enrollmentView(row) };
    }
    if (method === 'put') {
      const courseId = Number(payload.course_id || row.course_id);
      if (!database.courses.some(course => course.id === courseId)) fail('Course not found.');
      const total = Number(payload.total_fee ?? row.total_fee);
      const discount = Number(payload.discount ?? row.discount ?? 0);
      const initial = Number(payload.initial_fee || 0);
      const alreadyPaid = database.fees.filter(fee => fee.enrollment_id === row.id).reduce((sum, fee) => sum + fee.amount_paid, 0);
      if (![total, discount, initial].every(Number.isFinite) || discount < 0 || initial < 0 || total < discount + alreadyPaid + initial) fail('Invalid fee or initial payment.');
      Object.assign(row, payload, { course_id: courseId, total_fee: total, discount });
      if (action === 'enroll') {
        row.status = 'enrolled';
        if (initial > 0) addPayment({ ...payload, enrollment_id: row.id, amount_paid: initial });
      }
      return { ...enrollmentView(row), success: true };
    }
  }

  if (resource === 'fees') {
    if (method === 'get') return list(database.fees.map(feeView), 'fees', id === 'enrollment' ? { ...params, enrollment_id: action } : params);
    if (method === 'post') return feeView(addPayment(payload).fee);
    const fee = database.fees.find(row => String(row.id) === id);
    if (!fee) fail('Payment not found.', 404);
    if (method === 'delete') {
      database.fees = database.fees.filter(row => row.id !== fee.id);
      database.receipts = database.receipts.filter(row => row.fee_id !== fee.id);
      return { success: true };
    }
    if (method === 'put') {
      const amount = Number(payload.amount_paid);
      if (!Number.isFinite(amount) || amount <= 0 || amount > balance(fee.enrollment_id, fee.id).remaining_fee) fail('Invalid payment amount.');
      Object.assign(fee, { amount_paid: amount, payment_date: payload.payment_date, payment_method: payload.payment_method, notes: payload.notes });
      const receipt = database.receipts.find(row => row.fee_id === fee.id);
      if (receipt) Object.assign(receipt, { amount_paid: amount, payment_date: fee.payment_date, payment_method: fee.payment_method });
      return feeView(fee);
    }
  }

  if (resource === 'receipts') {
    if (method === 'post' && id === 'generate') return { receipt: receiptView(addPayment(payload).receipt), message: 'Demo receipt generated.' };
    if (!id || id === 'enrollment') return list(database.receipts.map(receiptView), 'receipts', id ? { ...params, enrollment_id: action } : params);
    const receipt = database.receipts.find(row => String(row.id) === id);
    if (!receipt) fail('Receipt not found.', 404);
    const view = receiptView(receipt);
    if (action === 'pdf') return samplePdf('Al Qasim - Sample Fee Receipt', [view.receipt_number, `Student: ${view.student_name}`, `Course: ${view.course_title}`, `Amount paid: PKR ${view.amount_paid}`, `Remaining: PKR ${view.remaining_balance}`, `Date: ${view.payment_date}`]);
    return view;
  }

  if (resource === 'certificates') {
    if (method === 'post' && id === 'generate') {
      const enrollment = getEnrollment(payload.enrollment_id);
      if (enrollment.status !== 'completed') fail('Complete the enrollment before generating a certificate.');
      let certificate = database.certificates.find(row => row.enrollment_id === enrollment.id);
      if (!certificate) {
        const certificateId = nextId(database.certificates, 'certificate_id');
        certificate = { certificate_id: certificateId, enrollment_id: enrollment.id,
          certificate_number: `DEMO-CERT-${String(certificateId).padStart(4, '0')}`, issued_date: today(), status: 'generated', remarks: 'Client preview sample' };
        database.certificates.push(certificate);
      }
      return certificateView(certificate);
    }
    if (id === 'download') {
      const certificate = database.certificates.find(row => `${row.certificate_number}.pdf` === action);
      if (!certificate) fail('Certificate not found.', 404);
      certificate.status = 'downloaded';
      const view = certificateView(certificate);
      return samplePdf('Al Qasim - Sample Certificate', [view.certificate_number, `Student: ${view.student_name}`, `Guardian: ${view.father_name}`, `Course: ${view.course_title}`, `Issued: ${view.issued_date}`]);
    }
    return list(id === 'generated' ? database.certificates.map(certificateView) : database.enrollments.filter(row => row.status === 'completed').map(enrollmentView), 'certificates', params);
  }
  fail(`This action is unavailable in the demo: ${method.toUpperCase()} ${config.url}`, 404);
}

export async function demoAdapter(config) {
  // Roll back failed mutations so validation errors never leave partial demo records.
  loadDatabase();
  const before = clone(database);
  try {
    const data = handle(config);
    save();
    return { data: data instanceof Blob ? data : clone(data), status: 200, statusText: 'OK', headers: {}, config };
  } catch (error) {
    database = before;
    throw error;
  }
}
