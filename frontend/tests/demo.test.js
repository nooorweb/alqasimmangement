import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DEMO_STORAGE_KEY } from '../src/lib/demo/config.js';
import { readFile } from 'node:fs/promises';

globalThis.fetch = async url => {
  assert.equal(url, '/documents/demo-certificate.jpeg');
  return new Response(await readFile(new URL('../public/documents/demo-certificate.jpeg', import.meta.url)));
};

const storage = new Map();
globalThis.localStorage = {
  getItem: key => storage.get(key) ?? null,
  setItem: (key, value) => storage.set(key, value),
};
const { demoAdapter } = await import('../src/lib/demo/adapter.js');
const request = async (method, url, data, params) => (await demoAdapter({ method, url, data: JSON.stringify(data), params })).data;

test('JSON demo supports the client walkthrough without an API server', async () => {
  await assert.rejects(request('post', '/auth/login', { username: 'demo', password: 'wrong' }), /demo credentials/);
  const login = await request('post', '/auth/login', { username: 'demo', password: 'demo123' });
  assert.equal(login.user.role, 'admin');

  const first = await request('get', '/students', undefined, { status: 'pending', page: 1, limit: 10 });
  const second = await request('get', '/students', undefined, { status: 'pending', page: 2, limit: 10 });
  assert.equal(first.students.length, 10);
  assert.equal(second.students.length, 2);
  assert.equal(first.pagination.total_pages, 2);
  const search = await request('get', '/students', undefined, { search: 'Ayesha' });
  assert.equal(search.students[0].full_name, 'Ayesha Khan');
  const filtered = await request('get', '/courses', undefined, { level: 'advanced' });
  assert.equal(filtered.courses.length, 1);

  const course = await request('post', '/courses', { title: 'Demo Test Course', fee: 12000, level: 'beginner' });
  await request('put', `/courses/${course.id}`, { ...course, title: 'Edited Demo Course' });
  const applicant = await request('post', '/students', {
    full_name: 'Test Applicant', email: 'test@example.com', cnic_no: '00000-9999999-0', course_id: course.id,
  });
  await request('put', '/students/test@example.com', { full_name: 'Edited Applicant', course_id: course.id });
  await request('put', `/enrollments/${applicant.id}/enroll`, { course_id: course.id, total_fee: 12000, discount: 2000, initial_fee: 3000, batch_name: 'Demo Batch' });
  let profile = await request('get', '/students/00000-9999999-0');
  assert.equal(profile.full_name, 'Edited Applicant');
  assert.equal(profile.enrollments[0].status, 'enrolled');
  let history = await request('get', `/fees/enrollment/${applicant.id}`);
  assert.equal(history.fees[0].remaining_fee, 7000);
  await assert.rejects(request('post', '/fees', { enrollment_id: applicant.id, amount_paid: 7001 }), /remaining balance/);
  await assert.rejects(request('put', `/enrollments/${applicant.id}/enroll`, { total_fee: 12000, discount: 15000 }), /Invalid fee/);
  assert.equal((await request('get', `/enrollments/${applicant.id}`)).discount, 2000);

  const generated = await request('post', '/receipts/generate', { enrollment_id: applicant.id, amount_paid: 7000, payment_method: 'cash' });
  assert.equal(generated.receipt.remaining_balance, 0);
  assert.equal(generated.receipt.status, 'paid');
  const pdf = await request('get', `/receipts/${generated.receipt.id}/pdf`);
  assert.equal(pdf.type, 'application/pdf');
  assert.match(await pdf.text(), /^%PDF-1\.4/);
  assert.match(await pdf.text(), /STUDENT COPY/);
  assert.match(await pdf.text(), /OFFICE COPY/);
  history = await request('get', `/fees/enrollment/${applicant.id}`);
  assert.equal(history.fees.length, 2);
  assert.equal(history.fees.reduce((sum, fee) => sum + fee.amount_paid, 0), 10000);
  await request('put', `/fees/${history.fees[1].id}`, { amount_paid: 6000, payment_method: 'cash', payment_date: '2026-12-03' });
  assert.equal((await request('get', `/receipts/${generated.receipt.id}`)).remaining_balance, 1000);

  await assert.rejects(request('post', '/certificates/generate', { enrollment_id: applicant.id }), /Complete the enrollment/);
  await request('put', `/enrollments/${applicant.id}/toggle-status`);
  const certificate = await request('post', '/certificates/generate', { enrollment_id: applicant.id });
  const again = await request('post', '/certificates/generate', { enrollment_id: applicant.id });
  assert.equal(certificate.certificate_number, again.certificate_number);
  const certificatePdf = await request('get', `/certificates/download/${certificate.certificate_number}.pdf`);
  assert.match(await certificatePdf.text(), /Edited Applicant/);

  const stats = await request('get', '/dashboard/stats');
  const allFees = await request('get', '/fees');
  assert.equal(stats.feeStats.total_collected, allFees.fees.reduce((sum, fee) => sum + fee.amount_paid, 0));
  assert.equal(stats.enrollmentStatus.total, 25);
  assert.equal(stats.monthlyTrend.length, 6);
  assert.ok(storage.has(DEMO_STORAGE_KEY));
  const reloaded = await import('../src/lib/demo/adapter.js?reload');
  const persisted = await reloaded.demoAdapter({ method: 'get', url: `/enrollments/${applicant.id}` });
  assert.equal(persisted.data.status, 'completed');

  await assert.rejects(request('delete', `/courses/${course.id}`), /applicants or enrollments/);
  await request('delete', `/students/${applicant.id}`);
  assert.equal((await request('get', `/fees/enrollment/${applicant.id}`)).fees.length, 0);
  assert.equal((await request('get', '/certificates/generated', undefined, { enrollment_id: applicant.id })).certificates.length, 0);
  await request('delete', `/courses/${course.id}`);
  await assert.rejects(request('get', `/courses/${course.id}`), /Course not found/);
  await assert.rejects(request('get', '/unimplemented'), /unavailable in the demo/);
});
