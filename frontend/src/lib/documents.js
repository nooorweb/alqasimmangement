export const CERTIFICATE_TEMPLATE_URL = '/documents/demo-certificate.jpeg';
export const CERTIFICATE_IMAGE_SIZE = { width: 1054, height: 1492 };
export const CERTIFICATE_SIZE = { width: 2480, height: 3508 };
export const money = (value) =>
  `PKR ${Number(value || 0).toLocaleString('en-PK', { maximumFractionDigits: 0 })}`;
export const documentDate = (value) =>
  value
    ? new Date(value).toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        timeZone: 'UTC'
      })
    : '-';

// Positions follow the blank lines in the management system's original certificate artwork.
export function certificateFields(data) {
  return [
    { key: 'number', text: data.certificate_number, x: 1200, y: 1072, width: 475, size: 35 },
    { key: 'enrollment', text: data.enrollment_number, x: 1200, y: 1243, width: 475, size: 35 },
    {
      key: 'student',
      text: data.student_name,
      x: 650,
      y: 1658,
      width: 740,
      size: 58,
      bold: true,
      align: 'center'
    },
    {
      key: 'father',
      text: data.father_name,
      x: 1640,
      y: 1658,
      width: 750,
      size: 55,
      bold: true,
      align: 'center'
    },
    {
      key: 'course',
      text: data.course_title,
      x: 735,
      y: 1958,
      width: 1660,
      size: 66,
      bold: true,
      align: 'center'
    },
    { key: 'date', text: documentDate(data.issued_date), x: 1015, y: 2899, width: 295, size: 37 }
  ];
}

export function receiptAmounts(receipt) {
  const total = Number(receipt.total_course_fee ?? receipt.total_fee ?? 0);
  const discount = Number(receipt.discount || 0);
  const paid = Number(receipt.amount_paid || 0);
  const remaining = Number(receipt.remaining_balance ?? receipt.remaining_fee ?? 0);
  return { total, discount, net: Math.max(0, total - discount), paid, remaining };
}
