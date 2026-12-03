import { activeAcademy } from '../config/academy';
import { documentDate, money, receiptAmounts } from '../lib/documents';
import { DEMO_MODE } from '../lib/api';
import '../styles/documents.css';

export default function ReceiptVoucher({ receipt }) {
  const { total, discount, net, paid, remaining } = receiptAmounts(receipt);
  return (
    <div className="voucher-sheet">
      {['Student copy', 'Office copy'].map((copy) => (
        <article className="voucher" key={copy}>
          <header className="voucher-brand">
            <p>{activeAcademy.shortName}</p>
            <h3>Fee payment voucher</h3>
            <span>{activeAcademy.academyName}</span>
          </header>
          <div className="voucher-content">
            <div className="voucher-serial">
              <span>{copy}</span>
              <strong>{receipt.receipt_number}</strong>
            </div>
            <dl className="voucher-details">
              <div className="voucher-wide">
                <dt>Student name</dt>
                <dd>{receipt.student_name}</dd>
              </div>
              <div>
                <dt>Enrollment</dt>
                <dd>{receipt.enrollment_number}</dd>
              </div>
              <div>
                <dt>Payment date</dt>
                <dd>{documentDate(receipt.payment_date)}</dd>
              </div>
              <div className="voucher-wide">
                <dt>Course</dt>
                <dd>{receipt.course_name || receipt.course_title}</dd>
              </div>
              <div>
                <dt>Batch</dt>
                <dd>{receipt.batch_name || 'Regular batch'}</dd>
              </div>
              <div>
                <dt>Payment method</dt>
                <dd className="voucher-method">
                  {String(receipt.payment_method || 'cash').replaceAll('_', ' ')}
                </dd>
              </div>
            </dl>
            <div className="voucher-amounts">
              <div>
                <span>Course fee</span>
                <strong>{money(total)}</strong>
              </div>
              <div>
                <span>Discount</span>
                <strong>{money(-discount)}</strong>
              </div>
              <div>
                <span>Net course fee</span>
                <strong>{money(net)}</strong>
              </div>
            </div>
            <div className="voucher-paid">
              <span>Paid this receipt</span>
              <strong>{money(paid)}</strong>
            </div>
            <div className="voucher-balance">
              <span>Remaining balance</span>
              <strong>{money(remaining)}</strong>
            </div>
            <div className="voucher-signatures">
              <span>{receipt.received_by || 'Accounts office'}</span>
              <span>Authorized signature / stamp</span>
            </div>
            <footer>
              Keep this voucher for your records.
              {DEMO_MODE && <small>Client preview · Fictional payment record</small>}
            </footer>
          </div>
        </article>
      ))}
    </div>
  );
}
