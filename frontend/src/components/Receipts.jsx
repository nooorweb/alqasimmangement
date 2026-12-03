import { useEffect, useState } from 'react';
import { receiptsAPI, enrollmentsAPI, API_BASE_URL, DEMO_MODE } from '../lib/api';
import PageHeader from './ui/PageHeader';
import toast from 'react-hot-toast';
import {
  Receipt,
  Plus,
  Search,
  Filter,
  Eye,
  Download,
  Printer,
  X,
  CreditCard,
  DollarSign,
  User,
  BookOpen,
  Calendar,
  CheckCircle,
  Clock,
  AlertCircle
} from 'lucide-react';
import { activeAcademy } from '../config/academy';

const Receipts = () => {
  const [receipts, setReceipts] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Modals
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [selectedReceipt, setSelectedReceipt] = useState(null);
  const [generating, setGenerating] = useState(false);

  // Generate Receipt Form State
  const [formData, setFormData] = useState({
    enrollment_id: '',
    receipt_type: 'installment',
    amount_paid: '',
    payment_method: 'cash',
    payment_date: new Date().toISOString().split('T')[0],
    notes: '',
    received_by: 'Admin'
  });

  useEffect(() => {
    fetchReceipts();
    fetchEnrollments();
  }, [currentPage, searchTerm, statusFilter]);

  const fetchReceipts = async () => {
    try {
      setLoading(true);
      const params = {
        page: currentPage,
        limit: 10,
        search: searchTerm || undefined,
        status: statusFilter || undefined
      };
      const response = await receiptsAPI.getAll(params);
      if (response.data?.receipts) {
        setReceipts(response.data.receipts);
        setTotalPages(response.data.pagination?.total_pages || 1);
      } else if (Array.isArray(response.data)) {
        setReceipts(response.data);
        setTotalPages(1);
      } else {
        setReceipts([]);
        setTotalPages(1);
      }
    } catch (error) {
      console.error('Error fetching receipts:', error);
      // Fallback empty if backend receipts table is newly created
      setReceipts([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchEnrollments = async () => {
    try {
      const response = await enrollmentsAPI.getAll({ limit: 100 });
      if (response.data?.enrollments) {
        setEnrollments(response.data.enrollments);
      } else if (Array.isArray(response.data)) {
        setEnrollments(response.data);
      }
    } catch (error) {
      console.error('Error fetching enrollments for receipt generator:', error);
    }
  };

  const handleEnrollmentSelect = (e) => {
    const enrollmentId = e.target.value;
    const selected = enrollments.find((enr) => String(enr.id) === String(enrollmentId));
    setFormData((prev) => ({
      ...prev,
      enrollment_id: enrollmentId,
      amount_paid: selected ? selected.course_fee || '' : ''
    }));
  };

  const handleGenerateSubmit = async (e) => {
    e.preventDefault();
    if (!formData.enrollment_id) {
      toast.error('Please select an enrolled student');
      return;
    }
    if (!formData.amount_paid || Number(formData.amount_paid) <= 0) {
      toast.error('Please enter a valid amount paid');
      return;
    }

    try {
      setGenerating(true);
      const payload = {
        ...formData,
        amount_paid: Number(formData.amount_paid)
      };
      const response = await receiptsAPI.generate(payload);
      toast.success(response.data?.message || 'Receipt generated successfully!');
      setShowGenerateModal(false);
      setFormData({
        enrollment_id: '',
        receipt_type: 'installment',
        amount_paid: '',
        payment_method: 'cash',
        payment_date: new Date().toISOString().split('T')[0],
        notes: '',
        received_by: 'Admin'
      });
      fetchReceipts();

      // Open preview directly if created
      if (response.data?.receipt) {
        setSelectedReceipt(response.data.receipt);
        setShowPreviewModal(true);
      }
    } catch (error) {
      console.error('Error generating receipt:', error);
      toast.error(error.response?.data?.message || 'Error generating fee receipt');
    } finally {
      setGenerating(false);
    }
  };

  const handleDownloadPdf = async (receipt) => {
    try {
      toast.loading('Preparing receipt PDF...', { id: 'pdf-toast' });
      await receiptsAPI.downloadBlob(receipt.id, receipt.receipt_number || `Receipt-${receipt.id}`);
      toast.success('Receipt PDF downloaded successfully', { id: 'pdf-toast' });
    } catch (error) {
      console.error('Download error:', error);
      if (DEMO_MODE) {
        toast.error('Unable to download this demo receipt.', { id: 'pdf-toast' });
        return;
      }
      // Fallback: direct window.open
      window.open(`${API_BASE_URL}/receipts/${receipt.id}/pdf`, '_blank');
      toast.dismiss('pdf-toast');
    }
  };

  const handlePrint = () => {
    const printContent = document.getElementById('printable-receipt');
    if (!printContent) return;

    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>${selectedReceipt?.receipt_number || 'Fee Receipt'} - ${activeAcademy.shortName}</title>
          <style>
            @page { size: A4 landscape; margin: 10mm; }
            body { font-family: 'Segoe UI', Arial, sans-serif; margin: 0; padding: 10px; color: #1e293b; background: #fff; }
            .receipt-grid { display: flex; gap: 20px; }
            .voucher-box { flex: 1; border: 2px dashed #94a3b8; border-radius: 8px; padding: 16px; background: #fafafa; }
            .voucher-header { display: flex; justify-content: space-between; border-bottom: 2px solid #6d28d9; padding-bottom: 10px; margin-bottom: 12px; }
            .voucher-title { font-size: 16px; font-weight: bold; color: #6d28d9; }
            .badge-copy { font-size: 10px; text-transform: uppercase; background: #ede9fe; color: #6d28d9; padding: 3px 8px; border-radius: 4px; font-weight: bold; }
            table { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 12px; }
            th, td { padding: 6px 8px; text-align: left; }
            .amount-table { margin-top: 12px; border: 1px solid #cbd5e1; }
            .amount-table th { background: #f1f5f9; border-bottom: 1px solid #cbd5e1; }
            .amount-table td { border-bottom: 1px solid #e2e8f0; }
            .highlight-row { font-weight: bold; background: #f8fafc; font-size: 13px; }
            .footer-stamps { margin-top: 24px; display: flex; justify-content: space-between; font-size: 11px; color: #64748b; }
            .stamp-line { border-top: 1px solid #94a3b8; width: 140px; text-align: center; padding-top: 4px; }
          </style>
        </head>
        <body>
          ${printContent.innerHTML}
          <script>
            window.onload = function() { window.print(); window.close(); }
          <\/script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <PageHeader
          title="Fee Receipts & Vouchers"
          description="Generate, view, and print official fee receipts and challan vouchers."
        />
        <button
          onClick={() => setShowGenerateModal(true)}
          className="btn-primary inline-flex items-center gap-2 self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          Generate Receipt
        </button>
      </div>

      {/* Filter / Search Bar */}
      <div className="card p-4">
        <div className="flex flex-wrap gap-4 items-center">
          <div className="flex-1 min-w-[240px]">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
                className="input-field pl-9"
                placeholder="Search by student name, enrollment #, or receipt #..."
              />
            </div>
          </div>
          <div className="w-48">
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="input-field"
            >
              <option value="">All Statuses</option>
              <option value="paid">Paid</option>
              <option value="partial">Partial</option>
              <option value="pending">Pending</option>
            </select>
          </div>
          {(searchTerm || statusFilter) && (
            <button
              onClick={() => {
                setSearchTerm('');
                setStatusFilter('');
                setCurrentPage(1);
              }}
              className="btn-secondary text-xs py-2"
            >
              Clear Filters
            </button>
          )}
        </div>
      </div>

      {/* Receipts Table */}
      <div className="card overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-48">
            <div className="loading-spinner h-8 w-8" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-secondary-800">
              <thead className="bg-gray-50 dark:bg-secondary-900">
                <tr>
                  <th className="table-header">Receipt #</th>
                  <th className="table-header">Date</th>
                  <th className="table-header">Student</th>
                  <th className="table-header">Enrollment #</th>
                  <th className="table-header">Course</th>
                  <th className="table-header text-right">Amount Paid</th>
                  <th className="table-header text-right">Balance</th>
                  <th className="table-header">Method</th>
                  <th className="table-header">Status</th>
                  <th className="table-header text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-secondary-800 bg-white dark:bg-secondary-900">
                {receipts.length > 0 ? (
                  receipts.map((rcp) => (
                    <tr key={rcp.id} className="table-row hover:bg-gray-50 dark:hover:bg-secondary-800/50">
                      <td className="table-cell font-mono font-semibold text-primary-600 dark:text-primary-400">
                        {rcp.receipt_number || `RCP-${rcp.id}`}
                      </td>
                      <td className="table-cell text-sm text-gray-600 dark:text-secondary-300">
                        {rcp.payment_date ? new Date(rcp.payment_date).toLocaleDateString() : '-'}
                      </td>
                      <td className="table-cell font-medium text-gray-900 dark:text-white">
                        {rcp.student_name || '-'}
                      </td>
                      <td className="table-cell font-mono text-xs text-gray-500 dark:text-secondary-400">
                        {rcp.enrollment_number || '-'}
                      </td>
                      <td className="table-cell text-sm text-gray-600 dark:text-secondary-300">
                        {rcp.course_name || '-'}
                      </td>
                      <td className="table-cell text-right font-bold text-emerald-600 dark:text-emerald-400">
                        Rs {Number(rcp.amount_paid || 0).toLocaleString()}
                      </td>
                      <td className="table-cell text-right text-sm text-gray-500 dark:text-secondary-400">
                        Rs {Number(rcp.remaining_balance || 0).toLocaleString()}
                      </td>
                      <td className="table-cell capitalize text-xs text-gray-600 dark:text-secondary-300">
                        {String(rcp.payment_method || 'cash').replace('_', ' ')}
                      </td>
                      <td className="table-cell">
                        <span
                          className={`badge ${
                            rcp.status === 'paid'
                              ? 'badge-success'
                              : rcp.status === 'partial'
                              ? 'badge-warning'
                              : 'badge-danger'
                          }`}
                        >
                          {rcp.status || 'paid'}
                        </span>
                      </td>
                      <td className="table-cell text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedReceipt(rcp);
                              setShowPreviewModal(true);
                            }}
                            className="btn-icon p-1.5"
                            title="View / Print Receipt"
                          >
                            <Eye className="h-4 w-4 text-primary-600" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDownloadPdf(rcp)}
                            className="btn-icon p-1.5"
                            title="Download PDF"
                          >
                            <Download className="h-4 w-4 text-emerald-600" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="10" className="px-4 py-12 text-center">
                      <Receipt className="mx-auto mb-3 h-12 w-12 text-gray-300 dark:text-secondary-600" />
                      <h3 className="text-base font-semibold text-gray-900 dark:text-white">No fee receipts found</h3>
                      <p className="text-xs text-gray-500 dark:text-secondary-400 mt-1">
                        Generate official receipts for enrolled student fee payments.
                      </p>
                      <button
                        onClick={() => setShowGenerateModal(true)}
                        className="btn-primary mt-4 inline-flex items-center gap-2 text-xs"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Generate First Receipt
                      </button>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Generate Receipt Modal */}
      {showGenerateModal && (
        <div className="modal-overlay">
          <div className="modal-content max-w-lg">
            <div className="flex items-center justify-between border-b border-gray-200 dark:border-secondary-800 p-4">
              <h2 className="text-lg font-semibold text-gray-950 dark:text-white flex items-center gap-2">
                <Receipt className="h-5 w-5 text-primary-600" />
                Generate Fee Receipt / Voucher
              </h2>
              <button
                type="button"
                onClick={() => setShowGenerateModal(false)}
                className="btn-icon"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleGenerateSubmit} className="p-6 space-y-4">
              <div>
                <label className="form-label">Select Enrolled Student *</label>
                <select
                  required
                  value={formData.enrollment_id}
                  onChange={handleEnrollmentSelect}
                  className="input-field"
                >
                  <option value="">-- Choose Student Enrollment --</option>
                  {enrollments.map((enr) => (
                    <option key={enr.id} value={enr.id}>
                      {enr.full_name || enr.name} — {enr.course_title || enr.course_name} ({enr.enrollment_number || `ENR-${enr.id}`})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="form-label">Receipt Type *</label>
                  <select
                    value={formData.receipt_type}
                    onChange={(e) => setFormData({ ...formData, receipt_type: e.target.value })}
                    className="input-field"
                  >
                    <option value="installment">Installment Payment</option>
                    <option value="admission">Admission Fee</option>
                    <option value="challan">Fee Challan</option>
                    <option value="full_payment">Full Payment</option>
                  </select>
                </div>

                <div>
                  <label className="form-label">Amount Paid (Rs) *</label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={formData.amount_paid}
                    onChange={(e) => setFormData({ ...formData, amount_paid: e.target.value })}
                    className="input-field"
                    placeholder="e.g. 5000"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="form-label">Payment Method *</label>
                  <select
                    value={formData.payment_method}
                    onChange={(e) => setFormData({ ...formData, payment_method: e.target.value })}
                    className="input-field"
                  >
                    <option value="cash">Cash</option>
                    <option value="bank_transfer">Bank Transfer</option>
                    <option value="easypaisa">EasyPaisa</option>
                    <option value="jazzcash">JazzCash</option>
                    <option value="online">Online Payment</option>
                  </select>
                </div>

                <div>
                  <label className="form-label">Payment Date *</label>
                  <input
                    type="date"
                    required
                    value={formData.payment_date}
                    onChange={(e) => setFormData({ ...formData, payment_date: e.target.value })}
                    className="input-field"
                  />
                </div>
              </div>

              <div>
                <label className="form-label">Received By</label>
                <input
                  type="text"
                  value={formData.received_by}
                  onChange={(e) => setFormData({ ...formData, received_by: e.target.value })}
                  className="input-field"
                  placeholder="Cashier / Admin name"
                />
              </div>

              <div>
                <label className="form-label">Notes / Remarks</label>
                <textarea
                  rows="2"
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="input-field"
                  placeholder="Optional notes or transaction ID..."
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-gray-100 dark:border-secondary-800">
                <button
                  type="button"
                  onClick={() => setShowGenerateModal(false)}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={generating}
                  className="btn-primary"
                >
                  {generating ? 'Generating...' : 'Issue Receipt'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Styled Dual-Slip Receipt Preview Modal */}
      {showPreviewModal && selectedReceipt && (
        <div className="modal-overlay">
          <div className="modal-content max-w-4xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-gray-200 dark:border-secondary-800 p-4">
              <h2 className="text-lg font-semibold text-gray-950 dark:text-white flex items-center gap-2">
                <Receipt className="h-5 w-5 text-primary-600" />
                Receipt #{selectedReceipt.receipt_number || selectedReceipt.id}
              </h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePrint}
                  className="btn-primary text-xs py-1.5 px-3 flex items-center gap-1.5"
                >
                  <Printer className="h-4 w-4" />
                  Print Receipt
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadPdf(selectedReceipt)}
                  className="btn-secondary text-xs py-1.5 px-3 flex items-center gap-1.5"
                >
                  <Download className="h-4 w-4" />
                  Download PDF
                </button>
                <button
                  type="button"
                  onClick={() => setShowPreviewModal(false)}
                  className="btn-icon"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Printable Receipt Layout (Dual Copies: Student Copy & Office Copy) */}
            <div id="printable-receipt" className="p-6 bg-slate-50 dark:bg-secondary-950">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* ── Copy 1: Student Copy ── */}
                <div className="border-2 border-dashed border-primary-200 dark:border-secondary-700 bg-white dark:bg-secondary-900 rounded-xl p-5 shadow-sm">
                  <div className="flex justify-between items-start border-b border-primary-100 dark:border-secondary-800 pb-3 mb-3">
                    <div>
                      <h3 className="font-bold text-primary-700 dark:text-primary-400 text-base leading-tight">
                        {activeAcademy.academyName}
                      </h3>
                      <p className="text-xs text-gray-500 dark:text-secondary-400">{activeAcademy.portalTitle}</p>
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-wider bg-primary-100 dark:bg-primary-900/50 text-primary-700 dark:text-primary-300 px-2 py-0.5 rounded">
                      Student Copy
                    </span>
                  </div>

                  <div className="text-xs space-y-1.5 text-gray-700 dark:text-secondary-300">
                    <div className="flex justify-between">
                      <span className="text-gray-500">Receipt No:</span>
                      <span className="font-mono font-bold text-primary-600">{selectedReceipt.receipt_number || `RCP-${selectedReceipt.id}`}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Date:</span>
                      <span>{selectedReceipt.payment_date ? new Date(selectedReceipt.payment_date).toLocaleDateString() : '-'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Student Name:</span>
                      <span className="font-semibold text-gray-900 dark:text-white">{selectedReceipt.student_name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Enrollment No:</span>
                      <span className="font-mono">{selectedReceipt.enrollment_number}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Course / Class:</span>
                      <span className="font-semibold">{selectedReceipt.course_name}</span>
                    </div>
                    {selectedReceipt.batch_name && (
                      <div className="flex justify-between">
                        <span className="text-gray-500">Batch:</span>
                        <span>{selectedReceipt.batch_name}</span>
                      </div>
                    )}
                  </div>

                  <div className="mt-4 border border-gray-200 dark:border-secondary-800 rounded-lg overflow-hidden text-xs">
                    <table className="w-full">
                      <thead className="bg-gray-100 dark:bg-secondary-800 text-gray-700 dark:text-secondary-200">
                        <tr>
                          <th className="p-2 text-left">Description</th>
                          <th className="p-2 text-right">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 dark:divide-secondary-800">
                        <tr>
                          <td className="p-2">Course Total Fee</td>
                          <td className="p-2 text-right">Rs {Number(selectedReceipt.total_course_fee || 0).toLocaleString()}</td>
                        </tr>
                        {Number(selectedReceipt.discount || 0) > 0 && (
                          <tr className="text-amber-600 dark:text-amber-400">
                            <td className="p-2">Special Discount</td>
                            <td className="p-2 text-right">- Rs {Number(selectedReceipt.discount).toLocaleString()}</td>
                          </tr>
                        )}
                        <tr className="font-bold bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400">
                          <td className="p-2">Amount Paid (This Slip)</td>
                          <td className="p-2 text-right">Rs {Number(selectedReceipt.amount_paid || 0).toLocaleString()}</td>
                        </tr>
                        <tr className="font-semibold text-gray-700 dark:text-secondary-200">
                          <td className="p-2">Remaining Balance</td>
                          <td className="p-2 text-right">Rs {Number(selectedReceipt.remaining_balance || 0).toLocaleString()}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  <div className="mt-6 flex justify-between items-end text-[10px] text-gray-500 pt-4 border-t border-gray-100 dark:border-secondary-800">
                    <div>
                      <p>Payment: <span className="capitalize font-semibold">{String(selectedReceipt.payment_method || 'cash')}</span></p>
                      <p>Received By: {selectedReceipt.received_by || 'Cashier'}</p>
                    </div>
                    <div className="text-right">
                      <div className="w-24 border-b border-gray-400 mb-1" />
                      <p>Authorized Stamp / Sign</p>
                    </div>
                  </div>
                </div>

                {/* ── Copy 2: Office Copy ── */}
                <div className="border-2 border-dashed border-gray-300 dark:border-secondary-700 bg-white dark:bg-secondary-900 rounded-xl p-5 shadow-sm">
                  <div className="flex justify-between items-start border-b border-gray-200 dark:border-secondary-800 pb-3 mb-3">
                    <div>
                      <h3 className="font-bold text-gray-800 dark:text-gray-200 text-base leading-tight">
                        {activeAcademy.academyName}
                      </h3>
                      <p className="text-xs text-gray-500 dark:text-secondary-400">{activeAcademy.portalTitle}</p>
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-wider bg-gray-100 dark:bg-secondary-800 text-gray-700 dark:text-gray-300 px-2 py-0.5 rounded">
                      Office Copy
                    </span>
                  </div>

                  <div className="text-xs space-y-1.5 text-gray-700 dark:text-secondary-300">
                    <div className="flex justify-between">
                      <span className="text-gray-500">Receipt No:</span>
                      <span className="font-mono font-bold text-primary-600">{selectedReceipt.receipt_number || `RCP-${selectedReceipt.id}`}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Date:</span>
                      <span>{selectedReceipt.payment_date ? new Date(selectedReceipt.payment_date).toLocaleDateString() : '-'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Student Name:</span>
                      <span className="font-semibold text-gray-900 dark:text-white">{selectedReceipt.student_name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Enrollment No:</span>
                      <span className="font-mono">{selectedReceipt.enrollment_number}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Course / Class:</span>
                      <span className="font-semibold">{selectedReceipt.course_name}</span>
                    </div>
                    {selectedReceipt.batch_name && (
                      <div className="flex justify-between">
                        <span className="text-gray-500">Batch:</span>
                        <span>{selectedReceipt.batch_name}</span>
                      </div>
                    )}
                  </div>

                  <div className="mt-4 border border-gray-200 dark:border-secondary-800 rounded-lg overflow-hidden text-xs">
                    <table className="w-full">
                      <thead className="bg-gray-100 dark:bg-secondary-800 text-gray-700 dark:text-secondary-200">
                        <tr>
                          <th className="p-2 text-left">Description</th>
                          <th className="p-2 text-right">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 dark:divide-secondary-800">
                        <tr>
                          <td className="p-2">Course Total Fee</td>
                          <td className="p-2 text-right">Rs {Number(selectedReceipt.total_course_fee || 0).toLocaleString()}</td>
                        </tr>
                        {Number(selectedReceipt.discount || 0) > 0 && (
                          <tr className="text-amber-600 dark:text-amber-400">
                            <td className="p-2">Special Discount</td>
                            <td className="p-2 text-right">- Rs {Number(selectedReceipt.discount).toLocaleString()}</td>
                          </tr>
                        )}
                        <tr className="font-bold bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400">
                          <td className="p-2">Amount Paid (This Slip)</td>
                          <td className="p-2 text-right">Rs {Number(selectedReceipt.amount_paid || 0).toLocaleString()}</td>
                        </tr>
                        <tr className="font-semibold text-gray-700 dark:text-secondary-200">
                          <td className="p-2">Remaining Balance</td>
                          <td className="p-2 text-right">Rs {Number(selectedReceipt.remaining_balance || 0).toLocaleString()}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  <div className="mt-6 flex justify-between items-end text-[10px] text-gray-500 pt-4 border-t border-gray-100 dark:border-secondary-800">
                    <div>
                      <p>Payment: <span className="capitalize font-semibold">{String(selectedReceipt.payment_method || 'cash')}</span></p>
                      <p>Cashier Sign: __________________</p>
                    </div>
                    <div className="text-right">
                      <div className="w-24 border-b border-gray-400 mb-1" />
                      <p>Accounts Officer Stamp</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Receipts;
