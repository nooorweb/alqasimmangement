import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { certificatePdf, receiptPdf } from '../src/lib/demo/pdf.js';
import { certificateFields, receiptAmounts } from '../src/lib/documents.js';

function checkPdf(bytes) {
  const content = bytes.toString('latin1');
  const start = Number(content.match(/startxref\n(\d+)\n%%EOF$/)[1]);
  const lines = bytes.subarray(start).toString('latin1').split('\n');
  assert.equal(lines[0], 'xref');
  const size = Number(lines[1].split(' ')[1]);
  for (let id = 1; id < size; id++) {
    const offset = Number(lines[id + 2].slice(0, 10));
    assert.ok(
      bytes.subarray(offset).toString('latin1').startsWith(`${id} 0 obj\n`),
      `Object ${id} has a valid binary offset`
    );
  }
  return content;
}

test('voucher PDF includes both copies, discount, and installment totals', async () => {
  const receipt = {
    student_name: 'Ayesha (Test)',
    enrollment_number: 'ENR-001',
    receipt_number: 'RCP-001',
    course_name: 'Advanced Web Applications',
    total_course_fee: 30000,
    discount: 2000,
    amount_paid: 5000,
    remaining_balance: 12000,
    payment_date: '2026-12-03',
    payment_method: 'bank_transfer'
  };
  assert.deepEqual(receiptAmounts(receipt), {
    total: 30000,
    discount: 2000,
    net: 28000,
    paid: 5000,
    remaining: 12000
  });
  const pdf = receiptPdf(receipt);
  const content = checkPdf(Buffer.from(await pdf.arrayBuffer()));
  assert.equal(pdf.type, 'application/pdf');
  assert.match(content, /DEMO ACADEMY/);
  assert.doesNotMatch(content, /GLOBAL.*ACADEMY/i);
  assert.match(content, /MediaBox \[0 0 841\.89 595\.28\]/);
  for (const label of [
    'STUDENT COPY',
    'OFFICE COPY',
    'PKR 30,000',
    'PKR -2,000',
    'PKR 28,000',
    'PKR 5,000',
    'PKR 12,000'
  ])
    assert.ok(content.includes(label), label);
  assert.ok(content.includes('Ayesha \\(Test\\)'));
  assert.equal((content.match(/PAID THIS RECEIPT/g) || []).length, 2);
});

test('certificate PDF embeds the Demo Academy artwork and populated fields', async () => {
  const artwork = await readFile(new URL('../public/documents/demo-certificate.jpeg', import.meta.url));
  globalThis.fetch = async (url) => {
    assert.equal(url, '/documents/demo-certificate.jpeg');
    return new Response(artwork);
  };
  const certificate = {
    student_name: 'Fatima Ahmed',
    father_name: 'Demo Guardian',
    course_title: 'Web Development',
    certificate_number: 'CERT-001',
    enrollment_number: 'ENR-001',
    issued_date: '2026-12-03'
  };
  const bytes = Buffer.from(await (await certificatePdf(certificate)).arrayBuffer());
  const content = checkPdf(bytes);
  assert.match(content, /MediaBox \[0 0 595\.28 841\.89\]/);
  assert.match(content, /\/Filter \/DCTDecode/);
  assert.notEqual(bytes.indexOf(artwork), -1);
  for (const value of [
    'Fatima Ahmed',
    'Demo Guardian',
    'Web Development',
    'CERT-001',
    'ENR-001',
    '03 Dec 2026'
  ])
    assert.ok(content.includes(value), value);
  for (const field of certificateFields(certificate)) {
    assert.ok(field.x >= 0 && field.x + field.width <= 2480);
    assert.ok(field.y > 0 && field.y < 3508);
  }
});
