import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { studentsAPI, enrollmentsAPI, feesAPI } from '../lib/api';
import toast from 'react-hot-toast';
import {
  ArrowLeft, Mail, Phone, MapPin, DollarSign, CheckCircle, Clock, GraduationCap, CreditCard,
} from 'lucide-react';

const toNumber = (value) => {
  if (value === null || value === undefined) return 0;
  const num = parseFloat(String(value).replace(/,/g, ''));
  return isFinite(num) ? num : 0;
};

const StudentDetails = ({ cnic: propCnic }) => {
  const { cnic: paramCnic } = useParams();
  const navigate = useNavigate();
  const [student, setStudent] = useState(null);
  const [enrollments, setEnrollments] = useState([]);
  const [fees, setFees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showFeeModal, setShowFeeModal] = useState(false);
  const [selectedEnrollment, setSelectedEnrollment] = useState(null);
  const [feeFormData, setFeeFormData] = useState({
    amount_paid: '',
    payment_date: new Date().toISOString().split('T')[0],
    payment_method: 'cash',
    notes: ''
  });
  const [feeError, setFeeError] = useState('');

  // Use prop cnic if provided, otherwise use URL param
  const studentCnic = propCnic || paramCnic;

  useEffect(() => {
    if (studentCnic) {
      fetchStudentDetails();
    }
  }, [studentCnic]);

  const fetchStudentDetails = async () => {
    try {
      setLoading(true);
      const studentResponse = await studentsAPI.getByCnic(studentCnic);
      setStudent(studentResponse.data);

      // Get enrollments for this student
      if (studentResponse.data && studentResponse.data.enrollments) {
        setEnrollments(studentResponse.data.enrollments || []);
      }

      // Fetch fees for all enrollments of this student
      const feesResponse = await feesAPI.getAll({ cnic_no: studentCnic });
      setFees(feesResponse.data.fees || []);

    } catch (error) {
      console.error('Error fetching student details:', error);
      toast.error('Error fetching student details');
    } finally {
      setLoading(false);
    }
  };

  const calculateTotalFees = () => {
    return enrollments
      .filter(enrollment => enrollment.status === 'enrolled')
      .reduce((total, enrollment) => total + toNumber(enrollment.course_fee), 0);
  };

  const calculatePaidAmount = () => {
    return fees.reduce((total, fee) => total + toNumber(fee.amount_paid), 0);
  };

  const calculateRemainingBalance = () => {
    return Math.max(0, calculateTotalFees() - calculatePaidAmount());
  };

  const handleAddFee = (enrollment) => {
    setSelectedEnrollment(enrollment);
    setFeeFormData({
      amount_paid: '',
      payment_date: new Date().toISOString().split('T')[0],
      payment_method: 'cash',
      notes: ''
    });
    setFeeError('');
    setShowFeeModal(true);
  };

  const handleFeeAmountChange = (value) => {
    setFeeFormData({ ...feeFormData, amount_paid: value });
    
    if (selectedEnrollment) {
      const amount = parseFloat(value) || 0;
      const courseFee = selectedEnrollment.course_fee || 0;
      
      if (amount > courseFee) {
        setFeeError(`Amount cannot exceed course fee (PKR ${courseFee.toLocaleString()})`);
      } else {
        setFeeError('');
      }
    }
  };

  const handleFeeSubmit = async (e) => {
    e.preventDefault();
    
    if (feeError) {
      toast.error(feeError);
      return;
    }

    try {
      const feeData = {
        enrollment_id: selectedEnrollment.id,
        course_id: selectedEnrollment.course_id,
        amount_paid: parseFloat(feeFormData.amount_paid),
        payment_date: feeFormData.payment_date,
        payment_method: feeFormData.payment_method,
        notes: feeFormData.notes,
        total_fee: selectedEnrollment.course_fee,
        remaining_fee: Math.max(0, selectedEnrollment.course_fee - parseFloat(feeFormData.amount_paid))
      };

      await feesAPI.create(feeData);
      toast.success('Fee payment recorded successfully');
      setShowFeeModal(false);
      fetchStudentDetails(); // Refresh data
    } catch (error) {
      console.error('Error adding fee:', error);
      toast.error(error.response?.data?.message || 'Error adding fee payment');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="loading-spinner h-12 w-12"></div>
      </div>
    );
  }

  if (!student) {
    return (
      <div className="text-center py-12">
        <h3 className="text-xl font-semibold text-gray-900">Student Not Found</h3>
        <p className="mt-1 text-sm text-gray-500">The student profile could not be loaded.</p>
        {propCnic ? (
          <button onClick={() => window.close()} className="btn-primary mt-4">
             Close
          </button>
        ) : (
          <button onClick={() => navigate('/students')} className="btn-primary mt-4">
            <ArrowLeft className="h-5 w-5 mr-2" /> Back to Applicants
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-gray-900">Student Profile: {student.full_name}</h1>
        {propCnic ? (
          <button onClick={() => window.close()} className="btn-secondary">
            <ArrowLeft className="h-5 w-5 mr-2" /> Close
          </button>
        ) : (
          <button onClick={() => navigate('/students')} className="btn-secondary">
            <ArrowLeft className="h-5 w-5 mr-2" /> Back to Applicants
          </button>
        )}
      </div>

      {/* Student Basic Info */}
      <div className="card p-6">
        <div className="flex items-start space-x-6">
          <div className="flex-shrink-0">
            <div className="h-20 w-20 rounded-full bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center shadow-lg">
              <span className="text-white font-bold text-2xl">
                {student.full_name ? student.full_name[0]?.toUpperCase() : 'S'}
              </span>
            </div>
          </div>
          <div className="flex-1">
            <h4 className="text-xl font-bold text-gray-900">{student.full_name}</h4>
            <p className="text-gray-600">{student.father_name}</p>
            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex items-center text-sm text-gray-600">
                <Mail className="h-4 w-4 mr-2 text-gray-400" />
                <span>{student.email || 'No email'}</span>
              </div>
              <div className="flex items-center text-sm text-gray-600">
                <Phone className="h-4 w-4 mr-2 text-gray-400" />
                <span>{student.phone || 'No phone'}</span>
              </div>
              <div className="flex items-center text-sm text-gray-600">
                <span className="inline-block w-4 h-4 mr-2 rounded bg-gray-300" />
                <span>{student.cnic_no || 'No CNIC'}</span>
              </div>
              <div className="flex items-center text-sm text-gray-600 md:col-span-2">
                <MapPin className="h-4 w-4 mr-2 text-gray-400" />
                <span>{student.address || 'No address'}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Course Fee Summary - Only show if enrolled */}
      {enrollments.filter(enrollment => enrollment.status === 'enrolled').length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="stat-card">
            <div className="flex items-center">
              <div className="p-3 bg-green-100 rounded-xl">
                <DollarSign className="h-6 w-6 text-green-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-semibold text-gray-600">Total Fees</p>
                <p className="text-2xl font-bold text-gray-900">
                  PKR {Math.round(calculateTotalFees()).toLocaleString()}
                </p>
              </div>
            </div>
          </div>
          <div className="stat-card">
            <div className="flex items-center">
              <div className="p-3 bg-primary-100 rounded-xl">
                <CheckCircle className="h-6 w-6 text-primary-700" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-semibold text-gray-600">Paid Amount</p>
                <p className="text-2xl font-bold text-gray-900">
                  PKR {Math.round(calculatePaidAmount()).toLocaleString()}
                </p>
              </div>
            </div>
          </div>
          <div className="stat-card">
            <div className="flex items-center">
              <div className="p-3 bg-red-100 rounded-xl">
                <Clock className="h-6 w-6 text-red-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-semibold text-gray-600">Remaining</p>
                <p className="text-2xl font-bold text-gray-900">
                  PKR {Math.round(calculateRemainingBalance()).toLocaleString()}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Enrollment Records - Only show enrolled courses */}
      <div className="card">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-bold text-gray-900 flex items-center">
            <GraduationCap className="h-5 w-5 mr-2" />
            Enrolled Courses
          </h3>
        </div>
        <div className="p-6">
          {enrollments.filter(enrollment => enrollment.status === 'enrolled').length > 0 ? (
            <div className="space-y-4">
              {enrollments
                .filter(enrollment => enrollment.status === 'enrolled')
                .map((enrollment) => (
                <div key={enrollment.id} className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h5 className="font-semibold text-gray-900 text-lg">{enrollment.course_title}</h5>
                      <div className="mt-2 grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                        <div>
                          <span className="text-gray-600">Enrollment Number:</span>
                          <p className="font-medium text-gray-900">{enrollment.enrollment_number}</p>
                        </div>
                        <div>
                          <span className="text-gray-600">Course Fee:</span>
                          <p className="font-medium text-gray-900">PKR {Math.round(enrollment.course_fee || 0).toLocaleString()}</p>
                        </div>
                        <div>
                          <span className="text-gray-600">Enrollment Date:</span>
                          <p className="font-medium text-gray-900">
                            {new Date(enrollment.created_at).toLocaleDateString()}
                          </p>
                        </div>
                        <div>
                          <span className="text-gray-600">Status:</span>
                          <span className="badge badge-success">
                            Enrolled
                          </span>
                        </div>
                        {enrollment.batch_name && (
                          <div>
                            <span className="text-gray-600">Batch:</span>
                            <p className="font-medium text-gray-900">{enrollment.batch_name}</p>
                          </div>
                        )}
                        {enrollment.starting_date && (
                          <div>
                            <span className="text-gray-600">Starting Date:</span>
                            <p className="font-medium text-gray-900">
                              {new Date(enrollment.starting_date).toLocaleDateString()}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex-shrink-0">
                      <button
                        onClick={() => handleAddFee(enrollment)}
                        className="btn-primary text-sm px-3 py-2"
                      >
                        <DollarSign className="h-4 w-4 mr-1" />
                        Add Fee
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <GraduationCap className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">No enrolled courses</h3>
              <p className="mt-1 text-sm text-gray-500">
                This applicant is not enrolled in any courses yet.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Payment History Section */}
      <div className="card">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-bold text-gray-900 flex items-center">
            <CreditCard className="h-5 w-5 mr-2" />
            Payment History
          </h3>
        </div>
        <div className="p-6">
          {fees.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full table-auto">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="table-header text-left">Payment Date</th>
                    <th className="table-header text-left">Course</th>
                    <th className="table-header text-right">Amount Paid</th>
                    <th className="table-header text-center">Method</th>
                    <th className="table-header text-center">Status</th>
                    <th className="table-header text-right">Total Fee</th>
                    <th className="table-header text-right">Remaining</th>
                    <th className="table-header text-left">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {fees.map((fee) => (
                    <tr key={fee.id} className="table-row hover:bg-gray-50">
                      <td className="px-4 py-3 min-w-[120px] text-sm text-gray-600">
                        {new Date(fee.payment_date).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3 min-w-[180px] text-sm font-medium text-gray-900 truncate">
                        {fee.course_title}
                      </td>
                      <td className="px-4 py-3 text-right text-sm font-bold text-gray-900">
                        PKR {Math.round(toNumber(fee.amount_paid)).toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-center text-sm text-gray-600 capitalize">
                        {fee.payment_method?.replace('_', ' ')}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={`badge ${
                          fee.payment_status === 'paid' ? 'badge-success' :
                          fee.payment_status === 'partial' ? 'badge-warning' :
                          'badge-danger'
                        }`}>
                          {fee.payment_status === 'paid' ? '✓ Paid' :
                           fee.payment_status === 'partial' ? '⏳ Partial' :
                           '❌ Pending'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right text-sm text-gray-600">
                        PKR {Math.round(toNumber(fee.total_fee)).toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-right text-sm font-medium text-gray-900">
                        PKR {Math.round(toNumber(fee.remaining_fee)).toLocaleString()}
                      </td>
                      <td className="px-4 py-3 max-w-xs truncate text-sm text-gray-600">
                        {fee.notes || '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-8">
              <CreditCard className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">No payments recorded</h3>
              <p className="mt-1 text-sm text-gray-500">
                This student has no payment records.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Fee Payment Modal */}
      {showFeeModal && selectedEnrollment && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900">Add Fee Payment</h3>
            </div>
            <form onSubmit={handleFeeSubmit} className="p-6 space-y-4">
              <div className="bg-primary-50 p-4 rounded-lg">
                <h4 className="font-medium text-primary-900 mb-2">Course Details</h4>
                <p className="text-sm text-primary-700">
                  <strong>Course:</strong> {selectedEnrollment.course_title}
                </p>
                <p className="text-sm text-primary-700">
                  <strong>Course Fee:</strong> PKR {selectedEnrollment.course_fee?.toLocaleString()}
                </p>
              </div>

              <div>
                <label className="table-label mb-2">Amount Paid *</label>
                <input
                  type="number"
                  required
                  min="0"
                  step="1"
                  value={feeFormData.amount_paid}
                  onChange={(e) => handleFeeAmountChange(e.target.value)}
                  className={`input-field ${feeError ? 'border-red-500' : ''}`}
                  placeholder="Enter amount"
                />
                {feeError && (
                  <p className="text-red-500 text-sm mt-1">{feeError}</p>
                )}
              </div>

              <div>
                <label className="table-label mb-2">Payment Date *</label>
                <input
                  type="date"
                  required
                  value={feeFormData.payment_date}
                  onChange={(e) => setFeeFormData({ ...feeFormData, payment_date: e.target.value })}
                  className="input-field"
                />
              </div>

              <div>
                <label className="table-label mb-2">Payment Method *</label>
                <select
                  required
                  value={feeFormData.payment_method}
                  onChange={(e) => setFeeFormData({ ...feeFormData, payment_method: e.target.value })}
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
                  value={feeFormData.notes}
                  onChange={(e) => setFeeFormData({ ...feeFormData, notes: e.target.value })}
                  className="input-field"
                  rows={3}
                  placeholder="Additional notes..."
                />
              </div>

              <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
                <button
                  type="button"
                  onClick={() => {
                    setShowFeeModal(false);
                    setSelectedEnrollment(null);
                    setFeeError('');
                  }}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn-primary flex items-center  gap-2"
                  disabled={!!feeError}
                >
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

export default StudentDetails;
