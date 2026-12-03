import { useState, useEffect } from 'react';
import { enrollmentsAPI, coursesAPI } from '../../lib/api';
import toast from 'react-hot-toast';
import { GraduationCap } from 'lucide-react';

const EnrollmentForm = ({
  showModal,
  setShowModal,
  selectedApplicant,
  setSelectedApplicant,
  onSuccess
}) => {
  const [courses, setCourses] = useState([]);
  const [enrollmentData, setEnrollmentData] = useState({
    course_id: '',
    batch_name: '',
    starting_date: '',
    admission_date: new Date().toISOString().split('T')[0],
    enrollment_date: new Date().toISOString().split('T')[0],
    total_fee: '',
    discount: '',
    amount_paid: '',
    payment_date: new Date().toISOString().split('T')[0],
    payment_method: 'cash',
    notes: '',
    status: 'enrolled'
  });

  useEffect(() => {
    fetchCourses();
  }, []);

  useEffect(() => {
    if (selectedApplicant) {
      // Pre-fill course data if available
      if (selectedApplicant.course_id) {
        const matchedCourse = courses.find(c => c.id === selectedApplicant.course_id);
        setEnrollmentData(prev => ({
          ...prev,
          course_id: String(selectedApplicant.course_id),
          total_fee: matchedCourse?.fee ?? selectedApplicant.course_fee ?? ''
        }));
      }
    }
  }, [selectedApplicant, courses]);

  const fetchCourses = async () => {
    try {
      const response = await coursesAPI.getAll({ limit: 100 });
      if (response.data.courses) {
        setCourses(response.data.courses);
      } else if (Array.isArray(response.data)) {
        setCourses(response.data);
      } else {
        setCourses([]);
      }
    } catch (error) {
      console.error('Error fetching courses:', error);
      toast.error(`Error fetching courses: ${error.response?.data?.message || error.message}`);
      setCourses([]);
    }
  };

  const handleCourseChange = (courseId) => {
    const course = courses.find(c => c.id === parseInt(courseId));
    if (course) {
      setEnrollmentData({
        ...enrollmentData,
        course_id: courseId,
        total_fee: course.fee,
        discount: '', // Reset discount when course changes
        amount_paid: '' // Reset amount paid when course changes
      });
    }
  };

  const handleDiscountChange = (value) => {
    const discount = parseFloat(value) || 0;
    const totalFee = parseFloat(enrollmentData.total_fee) || 0;

    if (discount < 0) {
      toast.error('Discount cannot be negative');
      return;
    }

    if (discount > totalFee) {
      toast.error(`Discount (${discount.toLocaleString()}) cannot exceed total course fee (${totalFee.toLocaleString()})`);
      return;
    }

    setEnrollmentData({
      ...enrollmentData,
      discount: value
    });
  };

  const handleAmountPaidChange = (value) => {
    const amountPaid = parseFloat(value) || 0;
    const totalFee = parseFloat(enrollmentData.total_fee) || 0;
    const discount = parseFloat(enrollmentData.discount) || 0;
    const discountedTotal = totalFee - discount;

    if (amountPaid > discountedTotal) {
      toast.error(`Amount paid (${amountPaid.toLocaleString()}) cannot exceed discounted total (${discountedTotal.toLocaleString()})`);
      return;
    }

    setEnrollmentData({
      ...enrollmentData,
      amount_paid: value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      // Validate required fields
      if (!enrollmentData.course_id) {
        toast.error('Please select a course');
        return;
      }
      if (!enrollmentData.batch_name) {
        toast.error('Please enter batch name');
        return;
      }
      if (!enrollmentData.starting_date) {
        toast.error('Please select starting date');
        return;
      }

      // Get selected course details
      const courseId = enrollmentData.course_id;
      const selectedCourse = courses.find(course => course.id === parseInt(courseId));
      if (!selectedCourse) {
        toast.error('Selected course not found');
        return;
      }

      const totalFee = selectedCourse.fee || 0;
      const discount = parseFloat(enrollmentData.discount) || 0;
      const amountPaid = parseFloat(enrollmentData.amount_paid) || 0;

      // Validate discount doesn't exceed total fee
      if (discount > totalFee) {
        toast.error(`Discount (${discount.toLocaleString()}) cannot exceed total course fee (${totalFee.toLocaleString()})`);
        return;
      }

      // Validate amount paid doesn't exceed discounted total
      const discountedTotal = totalFee - discount;
      if (amountPaid > discountedTotal) {
        toast.error(`Amount paid (${amountPaid.toLocaleString()}) cannot exceed discounted total (${discountedTotal.toLocaleString()})`);
        return;
      }

      // Use dedicated enroll endpoint which updates enrollment and records initial fee atomically
      await enrollmentsAPI.enroll(selectedApplicant.id, {
        batch_name: enrollmentData.batch_name,
        emergency_contact: undefined,
        admission_date: enrollmentData.admission_date,
        status: enrollmentData.status || 'enrolled',
        initial_fee: amountPaid,
        total_fee: totalFee,
        discount: discount,
        course_id: parseInt(courseId),
        notes: enrollmentData.notes,
        payment_method: enrollmentData.payment_method
      });

      toast.success('Applicant enrolled successfully');
      handleClose();

      if (onSuccess) {
        onSuccess();
      }
    } catch (error) {
      console.error('Enrollment error:', error);
      const errorMessage = error.response?.data?.message ||
        error.response?.data?.error ||
        error.message ||
        'Error enrolling applicant';
      toast.error(errorMessage);
    }
  };

  const handleClose = () => {
    setShowModal(false);
    setSelectedApplicant(null);
    setEnrollmentData({
      course_id: '',
      batch_name: '',
      starting_date: '',
      admission_date: new Date().toISOString().split('T')[0],
      enrollment_date: new Date().toISOString().split('T')[0],
      total_fee: '',
      discount: '',
      amount_paid: '',
      payment_date: new Date().toISOString().split('T')[0],
      payment_method: 'cash',
      notes: '',
      status: 'enrolled'
    });
  };

  if (!showModal || !selectedApplicant) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900 flex items-center">
            <GraduationCap className="h-5 w-5 mr-2 text-primary-700" />
            Enroll Applicant
          </h3>
          <p className="text-sm text-gray-600 mt-1">
            Enrolling: {selectedApplicant.full_name || selectedApplicant.name}
          </p>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Course Selection */}
          <div>
            <label className="table-label mb-2">Course *</label>
            <select
              required
              value={enrollmentData.course_id}
              onChange={(e) => handleCourseChange(e.target.value)}
              className="input-field"
            >
              <option value="">Select a course</option>
              {courses.map((course) => (
                <option key={course.id} value={String(course.id)}>
                  {course.title} - PKR {course.fee?.toLocaleString()}
                </option>
              ))}
            </select>
          </div>

          {/* Selected Course Details */}
          {enrollmentData.course_id && (
            <div className="bg-green-50 p-4 rounded-lg">
              <h4 className="font-medium text-green-900 mb-2">Selected Course Details</h4>
              <p className="text-sm text-green-700">
                <strong>Course:</strong> {courses.find(c => c.id === parseInt(enrollmentData.course_id))?.title}
              </p>
              <p className="text-sm text-green-700">
                <strong>Total Fee:</strong> PKR {enrollmentData.total_fee?.toLocaleString()}
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="table-label mb-2">Batch Name *</label>
              <input
                type="text"
                required
                value={enrollmentData.batch_name}
                onChange={(e) => setEnrollmentData({ ...enrollmentData, batch_name: e.target.value })}
                className="input-field"
                placeholder="e.g., Batch 2024-01"
              />
            </div>
            <div>
              <label className="table-label mb-2">Starting Date *</label>
              <input
                type="date"
                required
                value={enrollmentData.starting_date}
                onChange={(e) => setEnrollmentData({ ...enrollmentData, starting_date: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="table-label mb-2">Admission Date</label>
              <input
                type="date"
                value={enrollmentData.admission_date}
                onChange={(e) => setEnrollmentData({ ...enrollmentData, admission_date: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="table-label mb-2">Total Fee</label>
              <input
                type="number"
                value={enrollmentData.total_fee}
                readOnly
                className="input-field bg-gray-100"
                placeholder="Auto-filled from course"
              />
            </div>
            <div>
              <label className="table-label mb-2">Discount</label>
              <input
                type="number"
                step="1"
                min="0"
                max={enrollmentData.total_fee || ''}
                value={enrollmentData.discount}
                onChange={(e) => handleDiscountChange(e.target.value)}
                className="input-field"
                placeholder="Enter discount amount"
              />
              {enrollmentData.total_fee && (
                <p className="text-xs text-gray-500 mt-1">
                  Maximum: PKR {enrollmentData.total_fee.toLocaleString()}
                </p>
              )}
            </div>
            <div>
              <label className="table-label mb-2">Amount Paid</label>
              <input
                type="number"
                step="1"
                min="0"
                max={(parseFloat(enrollmentData.total_fee) - parseFloat(enrollmentData.discount || 0)) || ''}
                value={enrollmentData.amount_paid}
                onChange={(e) => handleAmountPaidChange(e.target.value)}
                className="input-field"
                placeholder="Enter initial payment amount"
              />
              {enrollmentData.total_fee && (
                <p className="text-xs text-gray-500 mt-1">
                  Maximum: PKR {Math.max(0, (parseFloat(enrollmentData.total_fee) - parseFloat(enrollmentData.discount || 0))).toLocaleString()}
                </p>
              )}
            </div>
            <div>
              <label className="table-label mb-2">Payment Date</label>
              <input
                type="date"
                value={enrollmentData.payment_date}
                onChange={(e) => setEnrollmentData({ ...enrollmentData, payment_date: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="table-label mb-2">Payment Method</label>
              <select
                value={enrollmentData.payment_method}
                onChange={(e) => setEnrollmentData({ ...enrollmentData, payment_method: e.target.value })}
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
              <label className="table-label mb-2">Status</label>
              <select
                value={enrollmentData.status}
                onChange={(e) => setEnrollmentData({ ...enrollmentData, status: e.target.value })}
                className="input-field"
              >
                <option value="enrolled">🎓 Enrolled</option>
                <option value="pending">⏳ Pending</option>
                <option value="completed">✅ Completed</option>
              </select>
            </div>
          </div>

          {/* Remaining Balance Calculation */}
          {enrollmentData.total_fee && (
            <div className="bg-gray-50 p-3 rounded-lg space-y-1">
              {enrollmentData.discount && parseFloat(enrollmentData.discount) > 0 && (
                <p className="text-sm text-green-600">
                  <strong>Discount Applied:</strong> PKR {parseFloat(enrollmentData.discount).toLocaleString()}
                </p>
              )}
              <p className="text-sm text-gray-600">
                <strong>Remaining Balance:</strong> PKR {Math.max(0, (parseFloat(enrollmentData.total_fee) || 0) - (parseFloat(enrollmentData.discount) || 0) - (parseFloat(enrollmentData.amount_paid) || 0)).toLocaleString()}
              </p>
            </div>
          )}

          <div>
            <label className="table-label mb-2">Notes</label>
            <textarea
              value={enrollmentData.notes}
              onChange={(e) => setEnrollmentData({ ...enrollmentData, notes: e.target.value })}
              className="input-field"
              rows={3}
              placeholder="Additional enrollment notes..."
            />
          </div>

          <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={handleClose}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Enroll Applicant
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EnrollmentForm;
