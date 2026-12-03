import { Fragment, useState, useEffect } from 'react';
import PageHeader from './ui/PageHeader';
import { money, documentDate } from '../lib/documents';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { feesAPI, enrollmentsAPI } from '../lib/api';
import toast from 'react-hot-toast';
import {
  Plus,
  Search,
  Edit,
  Trash2,
  DollarSign,
  CreditCard,
  Calendar,
  User,
  ChevronDown,
  ChevronRight,
  History,
  Receipt
} from 'lucide-react';

const Fees = () => {
  const navigate = useNavigate();
  const { loading } = useAuth();
  const [fees, setFees] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [loadingFees, setLoadingFees] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedEnrollment, setSelectedEnrollment] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [editingFee, setEditingFee] = useState(null);
  const [selectedFee, setSelectedFee] = useState(null);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [expandedStudents, setExpandedStudents] = useState({});
  const [studentPaymentHistory, setStudentPaymentHistory] = useState({});
  const [loadingHistory, setLoadingHistory] = useState({});

  const [formData, setFormData] = useState({
    enrollment_id: '',
    amount_paid: '',
    payment_date: new Date().toISOString().split('T')[0],
    payment_method: 'cash',
    notes: ''
  });

  useEffect(() => {
    fetchFees();
    fetchEnrollments();
  }, [currentPage, searchTerm, selectedEnrollment, selectedStatus]);

  const fetchFees = async () => {
    try {
      setLoadingFees(true);
      const params = {
        page: currentPage,
        limit: 100, // Increased to get all records for grouping
        search: searchTerm || undefined,
        enrollment_id: selectedEnrollment || undefined,
        payment_status: selectedStatus || undefined
      };

      const response = await feesAPI.getAll(params);
      console.log('Fees API Response:', response.data);

      // Handle different response structures
      if (response.data.fees) {
        setFees(response.data.fees);
        setTotalPages(response.data.pagination?.total_pages || 1);
      } else if (Array.isArray(response.data)) {
        setFees(response.data);
        setTotalPages(1);
      } else {
        setFees([]);
        setTotalPages(1);
      }
    } catch (error) {
      console.error('Error fetching fees:', error);
      console.error('Error details:', error.response?.data);
      toast.error(`Error fetching fees: ${error.response?.data?.message || error.message}`);
      setFees([]);
      setTotalPages(1);
    } finally {
      setLoadingFees(false);
    }
  };

  const fetchEnrollments = async () => {
    try {
      const response = await enrollmentsAPI.getAll();
      setEnrollments(response.data.enrollments || []);
    } catch (error) {
      console.error('Error fetching enrollments:', error);
    }
  };

  const fetchStudentPaymentHistory = async (enrollmentId, studentName) => {
    try {
      setLoadingHistory((prev) => ({ ...prev, [enrollmentId]: true }));
      const response = await feesAPI.getByEnrollment(enrollmentId);
      setStudentPaymentHistory((prev) => ({
        ...prev,
        [enrollmentId]: response.data.fees || []
      }));
    } catch (error) {
      console.error('Error fetching payment history:', error);
      toast.error('Error fetching payment history');
      setStudentPaymentHistory((prev) => ({
        ...prev,
        [enrollmentId]: []
      }));
    } finally {
      setLoadingHistory((prev) => ({ ...prev, [enrollmentId]: false }));
    }
  };

  const toggleStudentExpansion = async (enrollmentId, studentName) => {
    const isExpanded = expandedStudents[enrollmentId];

    if (!isExpanded && !studentPaymentHistory[enrollmentId]) {
      await fetchStudentPaymentHistory(enrollmentId, studentName);
    }

    setExpandedStudents((prev) => ({
      ...prev,
      [enrollmentId]: !isExpanded
    }));
  };

  // Group fees by student enrollment to show summaries
  const getStudentFeeSummaries = () => {
    const summaries = {};

    fees.forEach((fee) => {
      const key = fee.enrollment_id;

      if (!summaries[key]) {
        summaries[key] = {
          enrollment_id: fee.enrollment_id,
          student_name: fee.student_name,
          student_email: fee.student_email,
          course_title: fee.course_title,
          enrollment_number: fee.enrollment_number,
          total_fee: fee.course_fee || fee.total_fee || 0,
          discount: parseFloat(fee.discount || 0), // Get discount from first fee record
          total_paid: 0,
          payment_history: []
        };
      }

      // Sum up all payments for this student
      summaries[key].total_paid += parseFloat(fee.amount_paid || 0);
      summaries[key].payment_history.push(fee);
    });

    return Object.values(summaries);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      // Round amount to whole number
      const roundedAmount = Math.round(parseFloat(formData.amount_paid) || 0);
      if (roundedAmount <= 0) {
        toast.error('Enter a payment greater than zero.');
        return;
      }

      // Get the enrollment details to calculate remaining fee
      const enrollment = enrollments.find((e) => e.id === parseInt(formData.enrollment_id));
      const totalFee = enrollment?.course_fee || selectedCourse?.course_fee || 0;

      // Check if this is a new payment (not editing existing)
      if (!editingFee && !showPaymentModal) {
        // For new payments, check if the amount would exceed the course fee
        if (roundedAmount > totalFee) {
          toast.error(
            `Cannot add payment: Amount (PKR ${roundedAmount.toLocaleString()}) exceeds course fee (PKR ${totalFee.toLocaleString()}).`
          );
          return;
        }

        // Check if there are existing payments that would make total exceed course fee after discount
        const existingPayments = fees.filter((fee) => fee.enrollment_id === parseInt(formData.enrollment_id));
        const firstFee = existingPayments[0];
        const discount = parseFloat(firstFee?.discount || 0);
        const totalPaidSoFar = existingPayments.reduce(
          (sum, fee) => sum + parseFloat(fee.amount_paid || 0),
          0
        );
        const newTotalPaid = totalPaidSoFar + roundedAmount;
        const amountAfterDiscount = totalFee - discount;

        if (newTotalPaid > amountAfterDiscount) {
          toast.error(
            `Cannot add payment: This would make total paid (PKR ${newTotalPaid.toLocaleString()}) exceed discounted fee (PKR ${amountAfterDiscount.toLocaleString()}). Remaining balance: PKR ${Math.max(0, amountAfterDiscount - totalPaidSoFar).toLocaleString()}`
          );
          return;
        }
      }

      let feeData;

      if (showPaymentModal && selectedFee) {
        // For additional payments, calculate new total paid and remaining
        const currentPaid = selectedFee.amount_paid || 0;
        const discount = parseFloat(selectedFee.discount || 0);
        const newTotalPaid = currentPaid + roundedAmount;
        const amountAfterDiscount = totalFee - discount;

        // Check if additional payment would exceed course fee after discount
        if (newTotalPaid > amountAfterDiscount) {
          toast.error(
            `Cannot add payment: This would make total paid (PKR ${newTotalPaid.toLocaleString()}) exceed discounted fee (PKR ${amountAfterDiscount.toLocaleString()}). Maximum additional amount: PKR ${Math.max(0, amountAfterDiscount - currentPaid).toLocaleString()}`
          );
          return;
        }

        const remainingFee = Math.max(0, amountAfterDiscount - newTotalPaid);

        feeData = {
          ...formData,
          amount_paid: newTotalPaid,
          total_fee: totalFee,
          remaining_fee: remainingFee,
          student_id: selectedFee.student_id || enrollment?.student_id
        };
      } else {
        // For new payments
        const remainingFee = Math.max(0, totalFee - roundedAmount);
        feeData = {
          ...formData,
          amount_paid: roundedAmount,
          total_fee: totalFee,
          remaining_fee: remainingFee
        };
      }

      console.log('Submitting fee data:', feeData);

      if (editingFee) {
        // For editing, we need to get the total fee and discount from the existing record
        const existingFee = fees.find((f) => f.id === editingFee.id);
        const totalFeeFromRecord = existingFee?.total_fee || totalFee;
        const discount = parseFloat(existingFee?.discount || 0);

        // Get total paid from all other payments (excluding this one)
        const otherPayments = fees.filter(
          (f) => f.enrollment_id === existingFee.enrollment_id && f.id !== editingFee.id
        );
        const totalPaidFromOthers = otherPayments.reduce(
          (sum, fee) => sum + parseFloat(fee.amount_paid || 0),
          0
        );
        const newTotalPaid = totalPaidFromOthers + roundedAmount;
        const remainingFee = Math.max(0, totalFeeFromRecord - discount - newTotalPaid);

        const updatePayload = {
          amount_paid: roundedAmount,
          payment_method: formData.payment_method,
          payment_date: formData.payment_date,
          notes: formData.notes,
          total_fee: totalFeeFromRecord,
          remaining_fee: remainingFee
        };

        console.log('Updating fee payment:', updatePayload);
        await feesAPI.update(editingFee.id, updatePayload);
        toast.success('Fee payment updated successfully');
      } else if (showPaymentModal && selectedFee) {
        // Create a new fee row; backend will compute total/remaining/status based on history
        const createPayload = {
          enrollment_id: selectedFee.enrollment_id,
          course_id: selectedFee.course_id,
          amount_paid: roundedAmount,
          payment_method: formData.payment_method,
          payment_date: formData.payment_date,
          notes: formData.notes
        };
        await feesAPI.create(createPayload);
        toast.success('Additional payment recorded successfully');
      } else {
        await feesAPI.create(feeData);
        toast.success('Fee payment recorded successfully');
      }

      setShowModal(false);
      setShowPaymentModal(false);
      setEditingFee(null);
      setSelectedFee(null);
      setSelectedCourse(null);
      setFormData({
        enrollment_id: '',
        amount_paid: '',
        payment_date: new Date().toISOString().split('T')[0],
        payment_method: 'cash',
        notes: ''
      });

      // Clear expanded states and refetch data
      setExpandedStudents({});
      setStudentPaymentHistory({});
      fetchFees();
    } catch (error) {
      console.error('Fee submission error:', error);
      toast.error(error.response?.data?.message || 'Error saving fee payment');
    }
  };

  const handleEdit = (fee) => {
    setEditingFee(fee);
    setSelectedCourse(enrollments.find((enrollment) => enrollment.id === fee.enrollment_id) || null);
    setFormData({
      enrollment_id: fee.enrollment_id,
      amount_paid: fee.amount_paid,
      payment_date: fee.payment_date,
      payment_method: fee.payment_method,
      notes: fee.notes || ''
    });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this fee payment?')) {
      try {
        await feesAPI.delete(id);
        toast.success('Fee payment deleted successfully');

        // Clear expanded states and refetch data
        setExpandedStudents({});
        setStudentPaymentHistory({});
        fetchFees();
      } catch (error) {
        toast.error('Error deleting fee payment');
      }
    }
  };

  const handleViewReceipt = (payment) => {
    navigate(payment?.enrollment_id ? `/receipts?enrollment_id=${payment.enrollment_id}` : '/receipts');
  };

  const handleViewStudentReceipts = (enrollmentId) => {
    navigate(`/receipts?enrollment_id=${enrollmentId}`);
  };

  const handleAddPayment = (studentSummary) => {
    // Calculate remaining fee accounting for discount
    const discount = parseFloat(studentSummary.discount || 0);
    const remainingFee = Math.max(0, studentSummary.total_fee - discount - studentSummary.total_paid);

    if (remainingFee <= 0) {
      toast.error(
        'Cannot add payment: Student has already paid the full course fee (after discount) or more.'
      );
      return;
    }

    // Find the enrollment for this student
    const enrollment = enrollments.find((e) => e.id === parseInt(studentSummary.enrollment_id));
    setSelectedFee({
      enrollment_id: studentSummary.enrollment_id,
      course_id: enrollment?.course_id,
      student_name: studentSummary.student_name,
      course_title: studentSummary.course_title,
      amount_paid: studentSummary.total_paid,
      total_fee: studentSummary.total_fee,
      discount: discount,
      remaining_fee: remainingFee
    });
    setSelectedCourse(enrollment);
    setFormData({
      enrollment_id: studentSummary.enrollment_id,
      amount_paid: '',
      payment_date: new Date().toISOString().split('T')[0],
      payment_method: 'cash',
      notes: ''
    });
    setShowPaymentModal(true);
  };

  const handleEnrollmentChange = (enrollmentId) => {
    const enrollment = enrollments.find((e) => e.id === parseInt(enrollmentId));
    setSelectedCourse(enrollment);
    setFormData({ ...formData, enrollment_id: enrollmentId });
  };

  const calculateRemainingBalance = () => {
    if (!selectedCourse) return 0;
    const totalFee = selectedCourse.course_fee || 0;
    const amountPaid = parseFloat(formData.amount_paid) || 0;
    // Get discount from first fee record if available
    const payments = fees.filter((fee) => fee.enrollment_id === Number(formData.enrollment_id));
    const firstFee = payments[0];
    const discount = parseFloat(firstFee?.discount || 0);
    const alreadyPaid = payments.filter((fee) => fee.id !== editingFee?.id).reduce((sum, fee) => sum + Number(fee.amount_paid || 0), 0);
    return Math.max(0, totalFee - discount - alreadyPaid - amountPaid);
  };

  const calculateNewRemainingBalance = () => {
    if (!selectedFee || !selectedCourse) return 0;
    const totalFee = selectedCourse.course_fee || 0;
    const discount = parseFloat(selectedFee.discount || 0);
    const currentPaid = selectedFee.amount_paid || 0;
    const additionalAmount = parseFloat(formData.amount_paid) || 0;
    const newTotalPaid = currentPaid + additionalAmount;
    return Math.max(0, totalFee - discount - newTotalPaid);
  };

  const getPaymentStatus = (totalFee, totalPaid) => {
    if (totalPaid >= totalFee) return 'paid';
    if (totalPaid > 0) return 'partial';
    return 'pending';
  };

  const studentSummaries = getStudentFeeSummaries();
  const netFees = studentSummaries.reduce(
    (sum, student) => sum + Number(student.total_fee || 0) - Number(student.discount || 0),
    0
  );
  const collected = studentSummaries.reduce((sum, student) => sum + student.total_paid, 0);
  const outstanding = studentSummaries.reduce(
    (sum, student) => sum + Math.max(0, student.total_fee - student.discount - student.total_paid),
    0
  );
  const collectionRate = netFees > 0 ? Math.min(100, Math.round((collected / netFees) * 100)) : 0;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="loading-spinner h-12 w-12"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Fee Management"
        description="Track collections, manage balances, and keep every payment in one place."
        actions={
          <>
            <button type="button" className="btn-secondary gap-2" onClick={() => navigate('/receipts')}>
              <Receipt className="h-4 w-4" />
              Fee vouchers
            </button>
            <button
              type="button"
              className="btn-primary gap-2"
              onClick={() => {
                setEditingFee(null);
                setSelectedCourse(null);
                setFormData({
                  enrollment_id: '',
                  amount_paid: '',
                  payment_date: new Date().toISOString().split('T')[0],
                  payment_method: 'cash',
                  notes: ''
                });
                setShowModal(true);
              }}
            >
              <Plus className="h-4 w-4" />
              Record payment
            </button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl bg-[#172940] p-5 text-white shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-300">
              Collected in this view
            </p>
            <CreditCard className="h-5 w-5 text-[#e0c275]" />
          </div>
          <p className="mt-4 text-2xl font-semibold tracking-tight tabular-nums">{money(collected)}</p>
          <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/15">
            <div className="h-full rounded-full bg-[#d2b163]" style={{ width: `${collectionRate}%` }} />
          </div>
          <p className="mt-2 text-xs text-slate-300">{collectionRate}% of net fees collected</p>
        </div>
        {[
          {
            label: 'Net course fees',
            value: money(netFees),
            sub: 'After student discounts',
            icon: DollarSign,
            color: 'text-primary-600 bg-primary-50 dark:bg-primary-900/30'
          },
          {
            label: 'Outstanding balance',
            value: money(outstanding),
            sub: 'Still to be collected',
            icon: Calendar,
            color: 'text-amber-700 bg-amber-50 dark:bg-amber-900/20'
          },
          {
            label: 'Student accounts',
            value: studentSummaries.length,
            sub: 'Accounts with payment records',
            icon: User,
            color: 'text-emerald-700 bg-emerald-50 dark:bg-emerald-900/20'
          }
        ].map(({ label, value, sub, icon: Icon, color }) => (
          <div key={label} className="card p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-secondary-400">
                {label}
              </p>
              <span className={`rounded-lg p-2 ${color}`}>
                <Icon className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-3 text-2xl font-semibold tracking-tight tabular-nums text-gray-950 dark:text-white">
              {value}
            </p>
            <p className="mt-4 text-xs text-gray-500 dark:text-secondary-400">{sub}</p>
          </div>
        ))}
      </div>

      <section className="card overflow-hidden" aria-label="Student fee balances">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-5 py-5 dark:border-secondary-800">
          <div>
            <h2 className="font-semibold text-gray-950 dark:text-white">Student balances</h2>
            <p className="mt-1 text-xs text-gray-500 dark:text-secondary-400">
              Open an account to view its payment history.
            </p>
          </div>
          <span className="rounded-full bg-secondary-100 px-3 py-1 text-xs font-medium text-secondary-600 dark:bg-secondary-800 dark:text-secondary-300">
            {studentSummaries.length} accounts
          </span>
        </div>
        <div className="grid gap-3 border-b border-gray-100 bg-gray-50/60 p-4 dark:border-secondary-800 dark:bg-secondary-800/20 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,.8fr)_auto]">
          <div>
            <label htmlFor="fee-search" className="sr-only">
              Search student accounts
            </label>
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <input
                id="fee-search"
                type="search"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
                className="input-field pl-10"
                placeholder="Search student, course, or enrollment..."
              />
            </div>
          </div>
          <div>
            <label htmlFor="fee-enrollment" className="sr-only">
              Enrollment
            </label>
            <select
              id="fee-enrollment"
              value={selectedEnrollment}
              onChange={(e) => {
                setSelectedEnrollment(e.target.value);
                setCurrentPage(1);
              }}
              className="input-field"
            >
              <option value="">All student accounts</option>
              {enrollments.map((enrollment) => (
                <option key={enrollment.id} value={enrollment.id}>
                  {enrollment.student_name} - {enrollment.course_title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="fee-status" className="sr-only">
              Payment status
            </label>
            <select
              id="fee-status"
              value={selectedStatus}
              onChange={(e) => {
                setSelectedStatus(e.target.value);
                setCurrentPage(1);
              }}
              className="input-field"
            >
              <option value="">All payment statuses</option>
              <option value="paid">Fully paid</option>
              <option value="partial">Partially paid</option>
              <option value="pending">Pending</option>
            </select>
          </div>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => {
              setSearchTerm('');
              setSelectedEnrollment('');
              setSelectedStatus('');
              setCurrentPage(1);
            }}
          >
            Clear
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full whitespace-nowrap text-sm">
            <thead>
              <tr>
                <th className="table-header !px-3">Student / enrollment</th>
                <th className="table-header !px-3">Course</th>
                <th className="table-header !px-3 text-right">Net fee</th>
                <th className="table-header !px-3 text-right">Collected</th>
                <th className="table-header !px-3 text-right">Balance</th>
                <th className="table-header !px-3">Status</th>
                <th className="table-header !px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-secondary-800">
              {loadingFees ? (
                <tr>
                  <td colSpan="7" className="p-12 text-center">
                    <div className="loading-spinner mx-auto h-8 w-8" />
                  </td>
                </tr>
              ) : studentSummaries.length > 0 ? (
                studentSummaries.map((student) => {
                  const isExpanded = expandedStudents[student.enrollment_id];
                  const netFee = student.total_fee - student.discount;
                  const remaining = Math.max(0, netFee - student.total_paid);
                  const status = getPaymentStatus(netFee, student.total_paid);
                  const progress =
                    netFee > 0 ? Math.min(100, Math.round((student.total_paid / netFee) * 100)) : 100;
                  const history = studentPaymentHistory[student.enrollment_id] || [];
                  return (
                    <Fragment key={student.enrollment_id}>
                      <tr className="table-row">
                        <td className="px-5 py-5">
                          <button
                            type="button"
                            onClick={() =>
                              toggleStudentExpansion(student.enrollment_id, student.student_name)
                            }
                            aria-expanded={!!isExpanded}
                            aria-label={`View payment history for ${student.student_name}`}
                            className="flex items-center gap-3 text-left"
                          >
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 font-semibold text-primary-700 dark:bg-primary-900/30 dark:text-primary-200">
                              {student.student_name?.[0] || 'S'}
                            </span>
                            <span>
                              <span className="block font-semibold text-gray-950 dark:text-white">
                                {student.student_name}
                              </span>
                              <span className="mt-1 block font-mono text-[11px] text-gray-500 dark:text-secondary-400">
                                {student.enrollment_number}
                              </span>
                            </span>
                            {isExpanded ? (
                              <ChevronDown className="ml-1 h-4 w-4 text-gray-400" />
                            ) : (
                              <ChevronRight className="ml-1 h-4 w-4 text-gray-400" />
                            )}
                          </button>
                        </td>
                        <td className="table-cell !px-3">
                          <span className="block max-w-[170px] truncate font-medium" title={student.course_title}>{student.course_title}</span>
                        </td>
                        <td className="table-cell !px-3 text-right tabular-nums">
                          <span className="font-medium">{money(netFee)}</span>
                          {student.discount > 0 && (
                            <span className="mt-1 block text-[11px] text-emerald-700 dark:text-emerald-400">
                              {money(student.discount)} discount
                            </span>
                          )}
                        </td>
                        <td className="table-cell !px-3 text-right tabular-nums">
                          <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                            {money(student.total_paid)}
                          </span>
                          <div className="ml-auto mt-2 h-1 w-20 overflow-hidden rounded-full bg-gray-100 dark:bg-secondary-800">
                            <div
                              className="h-full rounded-full bg-emerald-500"
                              style={{ width: `${progress}%` }}
                            />
                          </div>
                        </td>
                        <td
                          className={`table-cell !px-3 text-right font-semibold tabular-nums ${remaining > 0 ? 'text-amber-700 dark:text-amber-400' : 'text-gray-400'}`}
                        >
                          {money(remaining)}
                        </td>
                        <td className="table-cell !px-3">
                          <span
                            className={`badge ${status === 'paid' ? 'badge-success' : status === 'partial' ? 'badge-warning' : 'badge-danger'}`}
                          >
                            <span className="mr-1.5 h-1.5 w-1.5 rounded-full bg-current" />
                            {status === 'paid'
                              ? 'Fully paid'
                              : status === 'partial'
                                ? 'Partial'
                                : 'Pending'}
                          </span>
                        </td>
                        <td className="table-cell !px-3">
                          <div className="flex justify-end gap-1">
                            <button
                              type="button"
                              className="btn-icon text-primary-700 disabled:opacity-30"
                              onClick={() => handleAddPayment(student)}
                              disabled={remaining <= 0}
                              title="Add payment"
                              aria-label={`Add payment for ${student.student_name}`}
                            >
                              <Plus className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              className="btn-icon"
                              onClick={() => handleViewStudentReceipts(student.enrollment_id)}
                              title="View fee vouchers"
                              aria-label={`View fee vouchers for ${student.student_name}`}
                            >
                              <Receipt className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                      {isExpanded && (
                        <tr>
                          <td colSpan="7" className="bg-secondary-50/70 px-5 py-5 dark:bg-secondary-800/25">
                            <div className="mb-4 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-secondary-500">
                              <History className="h-4 w-4" />
                              Payment history
                            </div>
                            {loadingHistory[student.enrollment_id] ? (
                              <div className="loading-spinner mx-auto h-6 w-6" />
                            ) : history.length ? (
                              <table className="w-full text-xs">
                                <thead>
                                  <tr className="text-left text-gray-500 dark:text-secondary-400">
                                    <th className="pb-3 font-medium">Payment date</th>
                                    <th className="pb-3 font-medium">Method</th>
                                    <th className="pb-3 text-right font-medium">Amount paid</th>
                                    <th className="pb-3 text-right font-medium">Manage</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {history.map((payment) => (
                                    <tr
                                      key={payment.id}
                                      className="border-t border-gray-200 dark:border-secondary-700"
                                    >
                                      <td className="py-3 text-gray-700 dark:text-secondary-200">
                                        {documentDate(payment.payment_date)}
                                      </td>
                                      <td className="py-3 capitalize text-gray-500 dark:text-secondary-300">
                                        {payment.payment_method?.replaceAll('_', ' ')}
                                      </td>
                                      <td className="py-3 text-right font-semibold tabular-nums text-gray-900 dark:text-white">
                                        {money(payment.amount_paid)}
                                      </td>
                                      <td className="py-2">
                                        <div className="flex justify-end gap-1">
                                          <button
                                            type="button"
                                            className="btn-icon"
                                            title="Edit payment"
                                            onClick={() => handleEdit(payment)}
                                          >
                                            <Edit className="h-3.5 w-3.5" />
                                          </button>
                                          <button
                                            type="button"
                                            className="btn-icon"
                                            title="View voucher"
                                            onClick={() => handleViewReceipt(payment)}
                                          >
                                            <Receipt className="h-3.5 w-3.5" />
                                          </button>
                                          <button
                                            type="button"
                                            className="btn-icon text-red-600"
                                            title="Delete payment"
                                            onClick={() => handleDelete(payment.id)}
                                          >
                                            <Trash2 className="h-3.5 w-3.5" />
                                          </button>
                                        </div>
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            ) : (
                              <p className="py-4 text-sm text-gray-500">No payment history found.</p>
                            )}
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="7" className="px-5 py-14 text-center">
                    <CreditCard className="mx-auto mb-3 h-9 w-9 text-gray-300" />
                    <h3 className="font-semibold text-gray-900 dark:text-white">No fee records found</h3>
                    <p className="mt-2 text-sm text-gray-500">
                      Try another filter or record a student's first payment.
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-gray-100 p-4 dark:border-secondary-800">
            <span className="text-xs text-gray-500">
              Page {currentPage} of {totalPages}
            </span>
            <div className="flex gap-2">
              <button
                className="btn-secondary"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(currentPage - 1)}
              >
                Previous
              </button>
              <button
                className="btn-secondary"
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage(currentPage + 1)}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Add/Edit Payment Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-secondary-900 rounded-2xl shadow-xl max-w-md w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900">
                {editingFee ? 'Edit Payment' : 'Add Payment'}
              </h3>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {/* Enrollment Selection */}
              <div>
                <label className="table-label mb-2">Enrollment *</label>
                <select
                  required
                  disabled={!!editingFee}
                  value={formData.enrollment_id}
                  onChange={(e) => handleEnrollmentChange(e.target.value)}
                  className="input-field"
                >
                  <option value="">Select enrollment</option>
                  {enrollments.map((enrollment) => (
                    <option key={enrollment.id} value={enrollment.id}>
                      {enrollment.student_name} - {enrollment.course_title}
                    </option>
                  ))}
                </select>
              </div>

              {/* Course Details */}
              {selectedCourse && (
                <div className="bg-primary-50 p-4 rounded-lg">
                  <h4 className="font-medium text-primary-900 mb-2">Course Details</h4>
                  <p className="text-sm text-primary-700">
                    <strong>Course:</strong> {selectedCourse.course_title}
                  </p>
                  <p className="text-sm text-primary-700">
                    <strong>Total Fee:</strong> PKR{' '}
                    {Number(selectedCourse.course_fee || 0).toLocaleString('en-PK')}
                  </p>
                </div>
              )}

              {/* Amount Paid */}
              <div>
                <label className="table-label mb-2">Amount Paid *</label>
                <input
                  type="number"
                  required
                  inputMode="numeric"
                  min="1"
                  step="1"
                  pattern="\d*"
                  value={formData.amount_paid}
                  onChange={(e) => {
                    const value = e.target.value.replace(/\D/g, '');
                    setFormData({ ...formData, amount_paid: value });
                  }}
                  className="input-field"
                  placeholder="Enter amount"
                />
              </div>

              {/* Remaining Balance */}
              {selectedCourse && (
                <div className="bg-gray-50 p-3 rounded-lg">
                  <p className="text-sm text-gray-600">
                    <strong>Remaining Balance:</strong> PKR{' '}
                    {Number(Math.round(calculateRemainingBalance() || 0)).toLocaleString('en-PK')}
                  </p>
                </div>
              )}

              {/* Payment Date */}
              <div>
                <label className="table-label mb-2">Payment Date *</label>
                <input
                  type="date"
                  required
                  value={formData.payment_date}
                  onChange={(e) => setFormData({ ...formData, payment_date: e.target.value })}
                  className="input-field"
                />
              </div>

              {/* Payment Method */}
              <div>
                <label className="table-label mb-2">Payment Method *</label>
                <select
                  required
                  value={formData.payment_method}
                  onChange={(e) => setFormData({ ...formData, payment_method: e.target.value })}
                  className="input-field"
                >
                  <option value="cash">Cash</option>
                  <option value="bank_transfer">Bank Transfer</option>
                  <option value="credit_card">Credit Card</option>
                  <option value="check">Check</option>
                  <option value="other">Other</option>
                </select>
              </div>

              {/* Notes */}
              <div>
                <label className="table-label mb-2">Notes</label>
                <textarea
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="input-field"
                  rows={3}
                  placeholder="Additional notes..."
                />
              </div>

              {/* Buttons */}
              <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    setEditingFee(null);
                    setSelectedCourse(null);
                  }}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  {editingFee ? 'Update Payment' : 'Add Payment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Additional Payment Modal */}
      {showPaymentModal && selectedFee && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-secondary-900 rounded-2xl shadow-xl max-w-md w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900">Add Additional Payment</h3>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="bg-primary-50 p-4 rounded-lg">
                <h4 className="font-medium text-primary-900 mb-2">Current Payment Details</h4>
                <p className="text-sm text-primary-700">
                  <strong>Student:</strong> {selectedFee.student_name}
                </p>
                <p className="text-sm text-primary-700">
                  <strong>Course:</strong> {selectedFee.course_title}
                </p>
                <p className="text-sm text-primary-700">
                  <strong>Total Fee:</strong> PKR {Math.round(selectedFee.total_fee || 0).toLocaleString()}
                </p>
                {selectedFee.discount > 0 && (
                  <p className="text-sm text-green-700">
                    <strong>Discount:</strong> -PKR {Math.round(selectedFee.discount || 0).toLocaleString()}
                  </p>
                )}
                <p className="text-sm text-primary-700">
                  <strong>Amount After Discount:</strong> PKR{' '}
                  {Math.round((selectedFee.total_fee || 0) - (selectedFee.discount || 0)).toLocaleString()}
                </p>
                <p className="text-sm text-primary-700">
                  <strong>Already Paid:</strong> PKR{' '}
                  {Math.round(selectedFee.amount_paid || 0).toLocaleString()}
                </p>
                <p className="text-sm text-primary-700">
                  <strong>Current Remaining:</strong> PKR{' '}
                  {Math.round(selectedFee.remaining_fee || 0).toLocaleString()}
                </p>
              </div>

              <div>
                <label className="table-label mb-2">Additional Amount *</label>
                <input
                  type="number"
                  required
                  step="1"
                  min="1"
                  value={formData.amount_paid}
                  onChange={(e) => setFormData({ ...formData, amount_paid: e.target.value })}
                  className="input-field"
                  placeholder="Enter additional amount"
                />
              </div>

              <div className="bg-gray-50 p-3 rounded-lg">
                <p className="text-sm text-gray-600">
                  <strong>New Remaining Balance:</strong> PKR{' '}
                  {Math.round(calculateNewRemainingBalance()).toLocaleString()}
                </p>
              </div>

              <div>
                <label className="table-label mb-2">Payment Date *</label>
                <input
                  type="date"
                  required
                  value={formData.payment_date}
                  onChange={(e) => setFormData({ ...formData, payment_date: e.target.value })}
                  className="input-field"
                />
              </div>

              <div>
                <label className="table-label mb-2">Payment Method *</label>
                <select
                  required
                  value={formData.payment_method}
                  onChange={(e) => setFormData({ ...formData, payment_method: e.target.value })}
                  className="input-field"
                >
                  <option value="cash">Cash</option>
                  <option value="bank_transfer">Bank Transfer</option>
                  <option value="credit_card">Credit Card</option>
                  <option value="check">Check</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div>
                <label className="table-label mb-2">Notes</label>
                <textarea
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="input-field"
                  rows={3}
                  placeholder="Additional notes..."
                />
              </div>

              <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
                <button
                  type="button"
                  onClick={() => {
                    setShowPaymentModal(false);
                    setSelectedFee(null);
                    setSelectedCourse(null);
                  }}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  Add Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Fees;
