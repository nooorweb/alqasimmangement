import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { feesAPI, enrollmentsAPI, API_BASE_URL, DEMO_MODE } from '../lib/api';
import toast from 'react-hot-toast';
import {
  Plus,
  Search,
  Filter,
  Edit,
  Trash2,
  DollarSign,
  CreditCard,
  Calendar,
  User,
  BookOpen,
  ChevronDown,
  ChevronRight,
  History,
  Receipt
} from 'lucide-react';

const Fees = () => {
  const navigate = useNavigate();
  const { isAuthenticated, loading } = useAuth();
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
      setLoadingHistory(prev => ({ ...prev, [enrollmentId]: true }));
      const response = await feesAPI.getByEnrollment(enrollmentId);
      setStudentPaymentHistory(prev => ({
        ...prev,
        [enrollmentId]: response.data.fees || []
      }));
    } catch (error) {
      console.error('Error fetching payment history:', error);
      toast.error('Error fetching payment history');
      setStudentPaymentHistory(prev => ({
        ...prev,
        [enrollmentId]: []
      }));
    } finally {
      setLoadingHistory(prev => ({ ...prev, [enrollmentId]: false }));
    }
  };

  const toggleStudentExpansion = async (enrollmentId, studentName) => {
    const isExpanded = expandedStudents[enrollmentId];
    
    if (!isExpanded && !studentPaymentHistory[enrollmentId]) {
      await fetchStudentPaymentHistory(enrollmentId, studentName);
    }
    
    setExpandedStudents(prev => ({
      ...prev,
      [enrollmentId]: !isExpanded
    }));
  };

  // Group fees by student enrollment to show summaries
  const getStudentFeeSummaries = () => {
    const summaries = {};
    
    fees.forEach(fee => {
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
      
      // Get the enrollment details to calculate remaining fee
      const enrollment = enrollments.find(e => e.id === parseInt(formData.enrollment_id));
      const totalFee = enrollment?.course_fee || selectedCourse?.course_fee || 0;
      
      // Check if this is a new payment (not editing existing)
      if (!editingFee && !showPaymentModal) {
        // For new payments, check if the amount would exceed the course fee
        if (roundedAmount > totalFee) {
          toast.error(`Cannot add payment: Amount (PKR ${roundedAmount.toLocaleString()}) exceeds course fee (PKR ${totalFee.toLocaleString()}).`);
          return;
        }
        
        // Check if there are existing payments that would make total exceed course fee after discount
        const existingPayments = fees.filter(fee => fee.enrollment_id === parseInt(formData.enrollment_id));
        const firstFee = existingPayments[0];
        const discount = parseFloat(firstFee?.discount || 0);
        const totalPaidSoFar = existingPayments.reduce((sum, fee) => sum + parseFloat(fee.amount_paid || 0), 0);
        const newTotalPaid = totalPaidSoFar + roundedAmount;
        const amountAfterDiscount = totalFee - discount;
        
        if (newTotalPaid > amountAfterDiscount) {
          toast.error(`Cannot add payment: This would make total paid (PKR ${newTotalPaid.toLocaleString()}) exceed discounted fee (PKR ${amountAfterDiscount.toLocaleString()}). Remaining balance: PKR ${Math.max(0, amountAfterDiscount - totalPaidSoFar).toLocaleString()}`);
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
          toast.error(`Cannot add payment: This would make total paid (PKR ${newTotalPaid.toLocaleString()}) exceed discounted fee (PKR ${amountAfterDiscount.toLocaleString()}). Maximum additional amount: PKR ${Math.max(0, amountAfterDiscount - currentPaid).toLocaleString()}`);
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
        const existingFee = fees.find(f => f.id === editingFee.id);
        const totalFeeFromRecord = existingFee?.total_fee || totalFee;
        const discount = parseFloat(existingFee?.discount || 0);
        
        // Get total paid from all other payments (excluding this one)
        const otherPayments = fees.filter(f => 
          f.enrollment_id === existingFee.enrollment_id && f.id !== editingFee.id
        );
        const totalPaidFromOthers = otherPayments.reduce((sum, fee) => sum + parseFloat(fee.amount_paid || 0), 0);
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
      }
      else if (showPaymentModal && selectedFee) {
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
    if (DEMO_MODE) {
      navigate('/receipts');
      return;
    }
    if (payment?.id) {
      window.open(`${API_BASE_URL}/receipts/${payment.id}/pdf`, '_blank');
    } else {
      navigate('/receipts');
    }
  };

  const handleViewStudentReceipts = (enrollmentId) => {
    navigate('/receipts');
  };

  const handleAddPayment = (studentSummary) => {
    // Calculate remaining fee accounting for discount
    const discount = parseFloat(studentSummary.discount || 0);
    const remainingFee = Math.max(0, studentSummary.total_fee - discount - studentSummary.total_paid);
    
    if (remainingFee <= 0) {
      toast.error('Cannot add payment: Student has already paid the full course fee (after discount) or more.');
      return;
    }
    
    // Find the enrollment for this student
    const enrollment = enrollments.find(e => e.id === parseInt(studentSummary.enrollment_id));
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
    const enrollment = enrollments.find(e => e.id === parseInt(enrollmentId));
    setSelectedCourse(enrollment);
    setFormData({ ...formData, enrollment_id: enrollmentId });
  };

  const calculateRemainingBalance = () => {
    if (!selectedCourse) return 0;
    const totalFee = selectedCourse.course_fee || 0;
    const amountPaid = parseFloat(formData.amount_paid) || 0;
    // Get discount from first fee record if available
    const firstFee = fees.find(f => f.enrollment_id === parseInt(formData.enrollment_id));
    const discount = parseFloat(firstFee?.discount || 0);
    return Math.max(0, totalFee - discount - amountPaid);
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

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="loading-spinner h-12 w-12"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Fee Management</h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage student fee payments and track financial records
          </p>
        </div>
        
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="stat-card">
          <div className="flex items-center">
            <div className="p-3 bg-primary-100 rounded-xl">
              <DollarSign className="h-6 w-6 text-primary-700" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-semibold text-gray-600">Total Fees</p>
              <p className="text-2xl font-bold text-gray-900">
                PKR {studentSummaries.reduce((sum, student) => sum + Math.round(student.total_fee || 0), 0).toLocaleString()}
              </p>
            </div>
          </div>
        </div>
        <div className="stat-card">
          <div className="flex items-center">
            <div className="p-3 bg-green-100 rounded-xl">
              <CreditCard className="h-6 w-6 text-green-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-semibold text-gray-600">Paid Amount</p>
              <p className="text-2xl font-bold text-gray-900">
                PKR {studentSummaries.reduce((sum, student) => sum + Math.round(student.total_paid || 0), 0).toLocaleString()}
              </p>
            </div>
          </div>
        </div>
        <div className="stat-card">
          <div className="flex items-center">
            <div className="p-3 bg-orange-100 rounded-xl">
              <Calendar className="h-6 w-6 text-orange-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-semibold text-gray-600">Remaining</p>
              <p className="text-2xl font-bold text-gray-900">
                PKR {studentSummaries.reduce((sum, student) => sum + Math.round(Math.max(0, (student.total_fee - (student.discount || 0) - student.total_paid) || 0)), 0).toLocaleString()}
              </p>
            </div>
          </div>
        </div>
        <div className="stat-card">
          <div className="flex items-center">
            <div className="p-3 bg-purple-100 rounded-xl">
              <User className="h-6 w-6 text-purple-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-semibold text-gray-600">Total Students</p>
              <p className="text-2xl font-bold text-gray-900">{studentSummaries.length}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white shadow sm:rounded-md p-4">
        <div className="flex flex-wrap gap-4">
          <div className="flex-1 min-w-[200px]">
            <label className="block text-sm font-medium text-gray-700 mb-1">Search</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full border border-gray-300 rounded-md shadow-sm focus:ring-primary-500 focus:border-primary-500 pl-10 px-3 py-2"
                placeholder="Search by student, course, or enrollment..."
              />
            </div>
          </div>
          <div className="flex-1 min-w-[200px]">
            <label className="block text-sm font-medium text-gray-700 mb-1">Enrollment</label>
            <select
              value={selectedEnrollment}
              onChange={(e) => setSelectedEnrollment(e.target.value)}
              className="w-full border border-gray-300 rounded-md shadow-sm focus:ring-primary-500 focus:border-primary-500 px-3 py-2"
            >
              <option value="">All Enrollments</option>
              {enrollments.map((enrollment) => (
                <option key={enrollment.id} value={enrollment.id}>
                  {enrollment.student_name} - {enrollment.course_title}
                </option>
              ))}
            </select>
          </div>
          <div className="flex-1 min-w-[200px]">
            <label className="block text-sm font-medium text-gray-700 mb-1">Payment Status</label>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-full border border-gray-300 rounded-md shadow-sm focus:ring-primary-500 focus:border-primary-500 px-3 py-2"
            >
              <option value="">All Statuses</option>
              <option value="paid">✓ Paid</option>
              <option value="partial">⏳ Partial</option>
              <option value="pending">❌ Pending</option>
            </select>
          </div>
          <div className="flex items-end">
            <button
              onClick={() => {
                setSearchTerm('');
                setSelectedEnrollment('');
                setSelectedStatus('');
              }}
              className="btn-secondary px-4 py-2"
            >
              Clear Filters
            </button>
          </div>
        </div>
      </div>

      {/* Student Fee Summaries Table */}
      <div className="card">
        <div className="overflow-x-auto">
          <table className="w-full table-auto">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="table-header text-left w-8"></th>
                <th className="table-header text-left">Student</th>
                <th className="table-header text-left">Course</th>
                <th className="table-header text-left">Enrollment #</th>
                <th className="table-header text-right">Total Fee</th>
                <th className="table-header text-right">Paid Amount</th>
                <th className="table-header text-right">Remaining</th>
                <th className="table-header text-center">Status</th>
                <th className="table-header text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loadingFees ? (
                <tr>
                  <td colSpan="9" className="px-4 py-8 text-center">
                    <div className="loading-spinner h-8 w-8 mx-auto"></div>
                  </td>
                </tr>
              ) : studentSummaries.length > 0 ? (
                studentSummaries.map((student) => {
                  const isExpanded = expandedStudents[student.enrollment_id];
                  const discount = parseFloat(student.discount || 0);
                  const remainingFee = Math.max(0, student.total_fee - discount - student.total_paid);
                  const paymentStatus = getPaymentStatus(student.total_fee - discount, student.total_paid);
                  const history = studentPaymentHistory[student.enrollment_id] || [];

                  return (
                    <>
                      {/* Student Summary Row */}
                      <tr key={student.enrollment_id} className="table-row hover:bg-gray-50">
                        <td className="px-4 py-4">
                          <button
                            onClick={() => toggleStudentExpansion(student.enrollment_id, student.student_name)}
                            className="text-gray-500 hover:text-gray-700 transition-colors"
                          >
                            {isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                          </button>
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex items-center">
                            <div className="h-10 w-10 rounded-full bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center text-white font-bold text-sm mr-3">
                              {student.student_name ? student.student_name[0]?.toUpperCase() : 'S'}
                            </div>
                            <div>
                              <div className="text-sm font-medium text-gray-900">{student.student_name}</div>
                              <div className="text-sm text-gray-500">{student.student_email}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <div className="text-sm font-medium text-gray-900">{student.course_title}</div>
                        </td>
                        <td className="px-4 py-4">
                          <div className="text-sm text-gray-600">{student.enrollment_number}</div>
                        </td>
                        <td className="px-4 py-4 text-right">
                          <div className="text-sm font-bold text-gray-900">
                            Pkr {Math.round(student.total_fee || 0).toLocaleString()}
                          </div>
                          {student.discount > 0 && (
                            <div className="text-xs text-green-600 mt-1">
                              Discount: -PKR {Math.round(student.discount).toLocaleString()}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-4 text-right">
                          <div className="text-sm font-bold text-gray-900">
                            PKR {Math.round(student.total_paid || 0).toLocaleString()}
                          </div>
                        </td>
                        <td className="px-4 py-4 text-right">
                          <div className="text-sm font-medium text-gray-900">
                            PKR {Math.round(remainingFee || 0).toLocaleString()}
                          </div>
                        </td>
                        <td className="px-4 py-4 text-center">
                          <span className={`badge ${
                            paymentStatus === 'paid' ? 'badge-success' :
                            paymentStatus === 'partial' ? 'badge-warning' :
                            'badge-danger'
                          }`}>
                            {paymentStatus === 'paid' ? '✓ Paid' :
                             paymentStatus === 'partial' ? '⏳ Partial' :
                             '❌ Pending'}
                          </span>
                        </td>
                        <td className="px-4 py-4 text-center">
                          <div className="flex items-center justify-center space-x-2">
                            <button
                              onClick={() => handleAddPayment(student)}
                              disabled={remainingFee <= 0}
                              className={`transition-colors ${
                                remainingFee <= 0
                                  ? 'text-gray-400 cursor-not-allowed'
                                  : 'text-green-600 hover:text-green-800'
                              }`}
                              title={remainingFee <= 0 ? 'Student has paid full course fee' : 'Add payment'}
                              aria-label={`Add payment for ${student.student_name}`}
                            >
                              <Plus className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => toggleStudentExpansion(student.enrollment_id, student.student_name)}
                              className="text-primary-700 hover:text-primary-800 transition-colors"
                              title="View payment history"
                              aria-label={`View payment history for ${student.student_name}`}
                            >
                              <History className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => handleViewStudentReceipts(student.enrollment_id)}
                              className="text-emerald-600 hover:text-emerald-800 transition-colors"
                              title="View fee receipts"
                              aria-label={`View fee receipts for ${student.student_name}`}
                            >
                              <Receipt className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>

                      {/* Payment History Row */}
                      {isExpanded && (
                        <tr>
                          <td colSpan="9" className="px-4 py-4 bg-gray-50">
                            <div className="ml-8">
                              <h4 className="font-semibold text-gray-900 mb-3 flex items-center">
                                <History className="h-4 w-4 mr-2" />
                                Payment History for {student.student_name}
                              </h4>
                              
                              {/* Payment Summary */}
                              {history.length > 0 && (
                                <div className="bg-gray-50 p-3 rounded-lg mb-4 grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                                  <div>
                                    <span className="text-gray-600">Total Fee:</span>
                                    <span className="font-semibold ml-2">PKR {Math.round(student.total_fee || 0).toLocaleString()}</span>
                                  </div>
                                  {student.discount > 0 && (
                                    <div>
                                      <span className="text-gray-600">Discount:</span>
                                      <span className="font-semibold ml-2 text-green-600">-PKR {Math.round(student.discount || 0).toLocaleString()}</span>
                                    </div>
                                  )}
                                  <div>
                                    <span className="text-gray-600">Total Paid:</span>
                                    <span className="font-semibold ml-2">PKR {Math.round(student.total_paid || 0).toLocaleString()}</span>
                                  </div>
                                  <div>
                                    <span className="text-gray-600">Remaining:</span>
                                    <span className="font-semibold ml-2">PKR {Math.round(Math.max(0, student.total_fee - (student.discount || 0) - student.total_paid) || 0).toLocaleString()}</span>
                                  </div>
                                </div>
                              )}
                              
                              {loadingHistory[student.enrollment_id] ? (
                                <div className="flex justify-center py-4">
                                  <div className="loading-spinner h-6 w-6"></div>
                                </div>
                              ) : history.length > 0 ? (
                                <div className="overflow-x-auto">
                                  <table className="w-full text-sm">
                                    <thead>
                                      <tr className="border-b border-gray-200">
                                        <th className="text-left py-2 font-medium text-gray-700">Payment Date</th>
                                        <th className="text-right py-2 font-medium text-gray-700">Amount Paid</th>
                                        <th className="text-right py-2 font-medium text-gray-700">Total Fee</th>
                                        <th className="text-right py-2 font-medium text-gray-700">Discount</th>
                                        <th className="text-right py-2 font-medium text-gray-700">Remaining</th>
                                        <th className="text-center py-2 font-medium text-gray-700">Method</th>
                                        <th className="text-center py-2 font-medium text-gray-700">Status</th>
                                        <th className="text-center py-2 font-medium text-gray-700">Actions</th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {history.map((payment) => (
                                        <tr key={payment.id} className="border-b border-gray-100">
                                          <td className="py-2 text-gray-600">
                                            {new Date(payment.payment_date).toLocaleDateString()}
                                          </td>
                                          <td className="py-2 text-right font-medium text-gray-900">
                                            PKR {Math.round(payment.amount_paid || 0).toLocaleString()}
                                          </td>
                                          <td className="py-2 text-right text-gray-600">
                                            PKR {Math.round(payment.total_fee || 0).toLocaleString()}
                                          </td>
                                          <td className="py-2 text-right text-green-600 font-medium">
                                            {payment.discount > 0 ? `-PKR ${Math.round(payment.discount || 0).toLocaleString()}` : '-'}
                                          </td>
                                          <td className="py-2 text-right text-gray-600">
                                            PKR {Math.round(payment.remaining_fee || 0).toLocaleString()}
                                          </td>
                                          <td className="py-2 text-center text-gray-600 capitalize">
                                            {payment.payment_method?.replace('_', ' ')}
                                          </td>
                                          <td className="py-2 text-center">
                                            <span className={`badge ${
                                              payment.payment_status === 'paid' ? 'badge-success' :
                                              payment.payment_status === 'partial' ? 'badge-warning' :
                                              'badge-danger'
                                            }`}>
                                              {payment.payment_status === 'paid' ? '✓ Paid' :
                                               payment.payment_status === 'partial' ? '⏳ Partial' :
                                               '❌ Pending'}
                                            </span>
                                          </td>
                                          <td className="py-2 text-center">
                                            <div className="flex items-center justify-center space-x-2">
                                              <button
                                                onClick={() => handleEdit(payment)}
                                                className="text-primary-700 hover:text-primary-800 transition-colors"
                                                title="Edit payment"
                                                aria-label={`Edit payment of PKR ${Math.round(payment.amount_paid || 0).toLocaleString()}`}
                                              >
                                                <Edit className="h-3 w-3" />
                                              </button>
                                              <button
                                                onClick={() => handleDelete(payment.id)}
                                                className="text-red-600 hover:text-red-800 transition-colors"
                                                title="Delete payment"
                                                aria-label={`Delete payment of PKR ${Math.round(payment.amount_paid || 0).toLocaleString()}`}
                                              >
                                                <Trash2 className="h-3 w-3" />
                                              </button>
                                              <button
                                                onClick={() => handleViewReceipt(payment)}
                                                className="text-emerald-600 hover:text-emerald-800 transition-colors"
                                                title="Print / View Receipt"
                                                aria-label={`Print receipt for payment of PKR ${Math.round(payment.amount_paid || 0).toLocaleString()}`}
                                              >
                                                <Receipt className="h-3 w-3" />
                                              </button>
                                            </div>
                                          </td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              ) : (
                                <div className="text-center py-4 text-gray-500">
                                  <CreditCard className="h-8 w-8 mx-auto mb-2 text-gray-300" />
                                  <p>No payment history found</p>
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="9" className="px-4 py-8 text-center">
                    <div className="text-gray-500">
                      <CreditCard className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                      <h3 className="text-lg font-medium text-gray-900 mb-2">No fee records found</h3>
                      <p className="text-gray-500">Get started by adding a new fee payment.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <div className="text-sm text-gray-700">
            Showing page {currentPage} of {totalPages}
          </div>
          <div className="flex space-x-2">
            <button
              onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
              disabled={currentPage === 1}
              className="btn-secondary disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Previous
            </button>
            <button
              onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
              disabled={currentPage === totalPages}
              className="btn-secondary disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Add/Edit Payment Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900">
                {editingFee ? "Edit Payment" : "Add Payment"}
              </h3>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {/* Enrollment Selection */}
              <div>
                <label className="table-label mb-2">Enrollment *</label>
                <select
                  required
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
                    <strong>Total Fee:</strong> PKR{" "}
                    {Number(selectedCourse.course_fee || 0)
                      .toLocaleString("en-PK")}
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
                  min="0"
                  step="1"
                  pattern="\d*"
                  value={formData.amount_paid}
                  onChange={(e) => {
                    const value = e.target.value.replace(/\D/g, "");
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
                    <strong>Remaining Balance:</strong> PKR{" "}
                    {Number(Math.round(calculateRemainingBalance() || 0))
                      .toLocaleString("en-PK")}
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
                  onChange={(e) =>
                    setFormData({ ...formData, payment_date: e.target.value })
                  }
                  className="input-field"
                />
              </div>

              {/* Payment Method */}
              <div>
                <label className="table-label mb-2">Payment Method *</label>
                <select
                  required
                  value={formData.payment_method}
                  onChange={(e) =>
                    setFormData({ ...formData, payment_method: e.target.value })
                  }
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
                  onChange={(e) =>
                    setFormData({ ...formData, notes: e.target.value })
                  }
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
                  {editingFee ? "Update Payment" : "Add Payment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Additional Payment Modal */}
      {showPaymentModal && selectedFee && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4 max-h-[90vh] overflow-y-auto">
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
                  <strong>Amount After Discount:</strong> PKR {Math.round((selectedFee.total_fee || 0) - (selectedFee.discount || 0)).toLocaleString()}
                </p>
                <p className="text-sm text-primary-700">
                  <strong>Already Paid:</strong> PKR {Math.round(selectedFee.amount_paid || 0).toLocaleString()}
                </p>
                <p className="text-sm text-primary-700">
                  <strong>Current Remaining:</strong> PKR {Math.round(selectedFee.remaining_fee || 0).toLocaleString()}
                </p>
              </div>

              <div>
                <label className="table-label mb-2">Additional Amount *</label>
                <input
                  type="number"
                  required
                  step="1"
                  min="0"
                  value={formData.amount_paid}
                  onChange={(e) => setFormData({ ...formData, amount_paid: e.target.value })}
                  className="input-field"
                  placeholder="Enter additional amount"
                />
              </div>

              <div className="bg-gray-50 p-3 rounded-lg">
                <p className="text-sm text-gray-600">
                  <strong>New Remaining Balance:</strong> PKR {Math.round(calculateNewRemainingBalance()).toLocaleString()}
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
