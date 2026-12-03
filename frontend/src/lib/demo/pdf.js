import academyConfig from '../../config/academy.json' with { type: 'json' };
import {
  CERTIFICATE_SIZE,
  CERTIFICATE_IMAGE_SIZE,
  CERTIFICATE_TEMPLATE_URL,
  certificateFields,
  documentDate,
  money,
  receiptAmounts
} from '../documents.js';

const academy = academyConfig.academies[academyConfig.activeAcademyId];
const encoder = new TextEncoder();
const encode = (value) => encoder.encode(value);
const escape = (value) =>
  String(value ?? '')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/[\\()]/g, '\\$&');
const navy = '0.09 0.16 0.25';
const gold = '0.72 0.58 0.26';
const muted = '0.39 0.45 0.53';

function pdfBlob(content, width, height, image) {
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${width} ${height}] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> ${image ? '/XObject << /Img1 7 0 R >>' : ''} >> /Contents 6 0 R >>`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>',
    `<< /Length ${encode(content).length} >>\nstream\n${content}\nendstream`
  ];
  if (image)
    objects.push([
      encode(
        `<< /Type /XObject /Subtype /Image /Width ${CERTIFICATE_IMAGE_SIZE.width} /Height ${CERTIFICATE_IMAGE_SIZE.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${image.length} >>\nstream\n`
      ),
      image,
      encode('\nendstream')
    ]);
  const chunks = [encode('%PDF-1.4\n')];
  let length = chunks[0].length;
  const offsets = [];
  objects.forEach((object, index) => {
    offsets.push(length);
    const parts = [
      encode(`${index + 1} 0 obj\n`),
      ...(Array.isArray(object) ? object : [encode(object)]),
      encode('\nendobj\n')
    ];
    chunks.push(...parts);
    length += parts.reduce((sum, part) => sum + part.length, 0);
  });
  const xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`).join('')}`;
  chunks.push(
    encode(`${xref}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${length}\n%%EOF`)
  );
  return new Blob(chunks, { type: 'application/pdf' });
}

// Base-14 font estimates keep long names and course titles inside their allocated fields.
function textWidth(text, size) {
  return (
    [...String(text ?? '')].reduce(
      (width, char) =>
        width +
        (/\s|[ilI.,:!'|]/.test(char) ? 0.25 : /[MW@]/.test(char) ? 0.85 : /[A-Z0-9]/.test(char) ? 0.65 : 0.5),
      0
    ) * size
  );
}

function text(value, x, y, size = 10, { bold = false, color = navy, width, align = 'left' } = {}) {
  const fittedSize = width ? Math.min(size, (size * width) / Math.max(1, textWidth(value, size))) : size;
  const measured = textWidth(value, fittedSize);
  const start =
    align === 'right' ? x + width - measured : align === 'center' ? x + (width - measured) / 2 : x;
  return `BT ${color} rg /${bold ? 'F2' : 'F1'} ${fittedSize.toFixed(2)} Tf 1 0 0 1 ${start.toFixed(2)} ${y.toFixed(2)} Tm (${escape(value)}) Tj ET\n`;
}

let templatePromise;
export async function certificatePdf(certificate) {
  if (!templatePromise) {
    templatePromise = fetch(CERTIFICATE_TEMPLATE_URL)
      .then((response) => {
        if (!response.ok) throw new Error('Unable to load the certificate artwork.');
        return response.arrayBuffer();
      })
      .catch((error) => {
        templatePromise = undefined;
        throw error;
      });
  }
  const image = new Uint8Array(await templatePromise);
  const width = 595.28;
  const height = 841.89;
  const scale = width / CERTIFICATE_SIZE.width;
  let content = `q ${width} 0 0 ${height} 0 0 cm /Img1 Do Q\n`;
  for (const field of certificateFields(certificate)) {
    content += text(
      field.text,
      field.x * scale,
      height - (field.y * height) / CERTIFICATE_SIZE.height,
      field.size * scale,
      { bold: field.bold, width: field.width * scale, align: field.align }
    );
  }
  content += text('Client preview - Fictional student record', 180, 15, 6, { color: muted });
  return pdfBlob(content, width, height, image);
}

export function receiptPdf(receipt) {
  const width = 841.89;
  const height = 595.28;
  const { total, discount, net, paid, remaining } = receiptAmounts(receipt);
  const box = (x, top, w, h, color) => `q ${color} rg ${x} ${height - top - h} ${w} ${h} re f Q\n`;
  const line = (x, top, w, color = '0.86 0.88 0.91') =>
    `q ${color} RG 0.5 w ${x} ${height - top} m ${x + w} ${height - top} l S Q\n`;
  const write = (value, x, top, size = 10, options) => text(value, x, height - top, size, options);
  let content = '';
  ['STUDENT COPY', 'OFFICE COPY'].forEach((copy, index) => {
    const x = 24 + index * 409;
    const w = 385;
    const inner = x + 18;
    content += box(x, 24, w, 83, navy) + box(x, 107, w, 3, gold);
    content += write(academy.shortName.toUpperCase(), inner, 47, 10, { bold: true, color: '0.88 0.76 0.46' });
    content += write('Fee payment voucher', inner, 70, 20, { bold: true, color: '1 1 1' });
    content += write(academy.academyName, inner, 91, 8, { color: '0.83 0.86 0.9', width: w - 36 });
    content += write(copy, inner, 132, 8, { bold: true, color: gold });
    content += write(receipt.receipt_number, inner + 130, 132, 8, {
      bold: true,
      width: w - 166,
      align: 'right'
    });
    const field = (label, value, top, fx = inner, fw = w - 36) => {
      content += write(label.toUpperCase(), fx, top, 7, { color: muted });
      content += write(value || '-', fx, top + 16, 10, { bold: true, width: fw });
    };
    field('Student name', receipt.student_name, 158);
    field('Enrollment', receipt.enrollment_number, 200, inner, 165);
    field('Payment date', documentDate(receipt.payment_date), 200, inner + 185, 160);
    field('Course', receipt.course_name || receipt.course_title, 242);
    field('Batch', receipt.batch_name || 'Regular batch', 284, inner, 165);
    field(
      'Payment method',
      String(receipt.payment_method || 'cash').replaceAll('_', ' '),
      284,
      inner + 185,
      160
    );
    content += line(inner, 319, w - 36);
    [
      ['Course fee', total],
      ['Discount', -discount],
      ['Net course fee', net]
    ].forEach(([label, amount], i) => {
      content += write(label, inner, 340 + i * 21, 9, { color: muted });
      content += write(money(amount), inner + 160, 340 + i * 21, 10, {
        bold: i === 2,
        width: w - 196,
        align: 'right'
      });
    });
    content += box(inner, 396, w - 36, 43, '0.92 0.97 0.95');
    content += write('PAID THIS RECEIPT', inner + 12, 414, 7, { bold: true, color: '0.06 0.42 0.31' });
    content += write(money(paid), inner + 128, 424, 19, {
      bold: true,
      color: '0.06 0.42 0.31',
      width: w - 178,
      align: 'right'
    });
    content += write('Remaining balance', inner, 463, 9, { color: muted });
    content += write(money(remaining), inner + 160, 463, 11, { bold: true, width: w - 196, align: 'right' });
    content += line(inner, 506, 145) + line(inner + 205, 506, w - 241);
    content += write(receipt.received_by || 'Accounts office', inner, 520, 8, { width: 145 });
    content += write('Authorized signature / stamp', inner + 205, 520, 7, { color: muted, width: w - 241 });
    content += write('Keep this voucher for your records.', inner, 548, 7, { color: muted });
    content += write('Client preview - Fictional payment record', inner, 561, 6, { color: muted });
  });
  content += 'q 0.7 0.72 0.76 RG [3 4] 0 d 0.5 w 421 24 m 421 571 l S Q\n';
  return pdfBlob(content, width, height);
}
