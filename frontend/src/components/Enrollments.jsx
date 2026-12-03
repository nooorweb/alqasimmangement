import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { enrollmentsAPI, studentsAPI, coursesAPI } from '../lib/api';
import toast from 'react-hot-toast';
import {
  Plus,
  Edit,
  Trash2,
  CheckCircle,
  RotateCcw,
  Loader2,
  Eye,
  X
} from 'lucide-react';
import EnrollmentForm from './forms/EnrollmentForm';
import StudentDetails from './StudentDetails';

const Enrollments = () => {
  const { isAuthenticated, loading } = useAuth();
  const [enrollments, setEnrollments] = useState([]);
  const [students, setStudents] = useState([]);
  const [courses, setCourses] = useState([]);
  const [loadingEnrollments, setLoadingEnrollments] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStudent, setSelectedStudent] = useState('');
  const [selectedCourse, setSelectedCourse] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [showEnrollmentModal, setShowEnrollmentModal] = useState(false);
  const [editingEnrollment, setEditingEnrollment] = useState(null);
  const [selectedApplicant, setSelectedApplicant] = useState(null);
  const [loadingId, setLoadingId] = useState(null);
  const [showStudentDetails, setShowStudentDetails] = useState(false);
  const [selectedStudentCnic, setSelectedStudentCnic] = useState(null);

  const [formData, setFormData] = useState({
    student_id: '',
    course_id: '',
    enrollment_date: new Date().toISOString().split('T')[0],
    status: 'enrolled'
  });

  useEffect(() => {
    // Always fetch data for development (authentication bypassed)
    fetchEnrollments();
    fetchStudents();
    fetchCourses();
  }, [currentPage, searchTerm, selectedStudent, selectedCourse, selectedStatus]);

  const fetchEnrollments = async () => {
    try {
      setLoadingEnrollments(true);
      const params = {
        page: currentPage,
        limit: 10,
        search: searchTerm || undefined,
        student_id: selectedStudent || undefined,
        course_id: selectedCourse || undefined,
        status: selectedStatus || undefined
      };

      console.log('Fetching enrollments with params:', params);
      const response = await enrollmentsAPI.getAll(params);
      console.log('Enrollments API response:', response.data);

      // Handle different response structures
      if (response.data && response.data.enrollments) {
        setEnrollments(response.data.enrollments);
        setTotalPages(response.data.pagination?.total_pages || 1);
      } else if (Array.isArray(response.data)) {
        setEnrollments(response.data);
        setTotalPages(1);
      } else {
        console.warn('Unexpected response structure:', response.data);
        setEnrollments([]);
        setTotalPages(1);
      }
    } catch (error) {
      console.error('Error fetching enrollments:', error);
      console.error('Error details:', error.response?.data);
      
      // Check if it's a network error (backend not running)
      if (error.code === 'ERR_NETWORK' || error.message.includes('Network Error')) {
        toast.error('Backend server is not running. Please start the backend server.');
        console.log('Backend server appears to be down. Please check if the Laravel API is running on port 8000.');
      } else {
        toast.error(`Error fetching enrollments: ${error.response?.data?.message || error.message}`);
      }
      
      setEnrollments([]);
      setTotalPages(1);
    } finally {
      setLoadingEnrollments(false);
    }
  };

  const fetchStudents = async () => {
    try {
      const response = await studentsAPI.getAll({ limit: 100 });
      console.log('Students API response:', response.data);
      
      // Handle different response structures
      if (response.data && response.data.students) {
        setStudents(response.data.students);
      } else if (Array.isArray(response.data)) {
        setStudents(response.data);
      } else {
        console.warn('Unexpected students response structure:', response.data);
        setStudents([]);
      }
    } catch (error) {
      console.error('Error fetching students:', error);
      console.error('Error details:', error.response?.data);
      toast.error(`Error fetching students: ${error.response?.data?.message || error.message}`);
      setStudents([]);
    }
  };

  const handleToggleStatus = async (id) => {
    try {
      setLoadingId(id);
      console.log('Toggling status for enrollment ID:', id);
      
      const response = await enrollmentsAPI.toggleStatus(id);
      console.log('Toggle status response:', response.data);
      
      if (response.data && response.data.success) {
        toast.success(response.data.message || "Status updated successfully!");
        // Refresh the enrollments list to show updated status
        await fetchEnrollments();
      } else {
        toast.error(response.data?.message || "Failed to update status");
      }
    } catch (error) {
      console.error('Toggle status error:', error);
      console.error('Error details:', error.response?.data);
      
      // Check if it's a network error
      if (error.code === 'ERR_NETWORK' || error.message.includes('Network Error')) {
        toast.error('Backend server is not running. Please start the backend server.');
      } else {
        toast.error(`Failed to toggle status: ${error.response?.data?.message || error.message}`);
      }
    } finally {
      setLoadingId(null);
    }
  };

  const fetchCourses = async () => {
    try {
      const response = await coursesAPI.getAll({ limit: 100 });
      console.log('Courses API response:', response.data);
      
      // Handle different response structures
      if (response.data && response.data.courses) {
        setCourses(response.data.courses);
      } else if (Array.isArray(response.data)) {
        setCourses(response.data);
      } else {
        console.warn('Unexpected courses response structure:', response.data);
        setCourses([]);
      }
    } catch (error) {
      console.error('Error fetching courses:', error);
      console.error('Error details:', error.response?.data);
      toast.error(`Error fetching courses: ${error.response?.data?.message || error.message}`);
      setCourses([]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingEnrollment) {
        await enrollmentsAPI.update(editingEnrollment.id, formData);
        toast.success('Enrollment updated successfully');
      } else {
        await enrollmentsAPI.create(formData);
        toast.success('Enrollment created successfully');
      }
      setShowModal(false);
      setEditingEnrollment(null);
      setFormData({
        student_id: '',
        course_id: '',
        enrollment_date: new Date().toISOString().split('T')[0],
        status: 'enrolled'
      });
      fetchEnrollments();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error saving enrollment');
    }
  };

  const handleEdit = (enrollment) => {
    setEditingEnrollment(enrollment);
    setFormData({
      student_id: enrollment.student_id,
      course_id: enrollment.course_id,
      enrollment_date: enrollment.enrollment_date,
      status: enrollment.status
    });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this enrollment?')) {
      try {
        await enrollmentsAPI.delete(id);
        toast.success('Enrollment deleted successfully');
        fetchEnrollments();
      } catch (error) {
        console.error('Delete enrollment error:', error);
        const errorMessage = error.response?.data?.message || 'Error deleting enrollment';
        toast.error(errorMessage);
      }
    }
  };

  const handleViewEnrollmentDetails = (enrollment) => {
    if (enrollment.cnic_no) {
      setSelectedStudentCnic(enrollment.cnic_no);
      setShowStudentDetails(true);
    } else {
      toast.error('Student CNIC not found. Cannot view details.');
    }
  };

  const resetFilters = () => {
    setSearchTerm('');
    setSelectedStudent('');
    setSelectedCourse('');
    setCurrentPage(1);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Enrolled Students</h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage enrolled students and their course enrollments
          </p>
        </div>
        <button
          onClick={() => {
            setEditingEnrollment(null);
            setFormData({
              student_id: '',
              course_id: '',
              enrollment_date: new Date().toISOString().split('T')[0],
              status: 'enrolled'
            });
            setShowModal(true);
          }}
          className="btn-primary flex items-center"
        >
          <Plus className="h-5 w-5 mr-2" />
          Add Enrollment
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white shadow sm:rounded-md p-4">
        <div className="flex flex-wrap gap-4">
          <div className="flex-1 min-w-[200px]">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Student
            </label>
            <select
              value={selectedStudent}
              onChange={(e) => setSelectedStudent(e.target.value)}
              className="w-full border border-gray-300 rounded-md shadow-sm focus:ring-primary-500 focus:border-primary-500 px-3 py-2"
            >
              <option value="">All Students</option>
              {students.map((student) => (
                <option key={student.id} value={student.id}>
                  {student.full_name || student.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex-1 min-w-[200px]">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Course
            </label>
            <select
              value={selectedCourse}
              onChange={(e) => setSelectedCourse(e.target.value)}
              className="w-full border border-gray-300 rounded-md shadow-sm focus:ring-primary-500 focus:border-primary-500 px-3 py-2"
            >
              <option value="">All Courses</option>
              {courses.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.title || course.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex-1 min-w-[200px]">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Status
            </label>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-full border border-gray-300 rounded-md shadow-sm focus:ring-primary-500 focus:border-primary-500 px-3 py-2"
            >
              <option value="">All Statuses</option>
              <option value="enrolled">Enrolled</option>
              <option value="in-progress">In Progress</option>
              <option value="completed">Completed</option>
              <option value="dropped">Dropped</option>
            </select>
          </div>
          <div className="flex items-end">
            <button
              onClick={resetFilters}
              className="btn-secondary px-4 py-2"
            >
              Clear Filters
            </button>
          </div>
        </div>
      </div>

      {/* Enrollments Table */}
      <div className="card overflow-hidden">
        {loadingEnrollments ? (
          <div className="flex items-center justify-center h-32">
            <div className="loading-spinner h-8 w-8"></div>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto custom-scrollbar">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="table-header">
                      Enrollment No
                    </th>
                    <th className="table-header">
                      Full Name
                    </th>
                    <th className="table-header">
                      Course Applied
                    </th>
                    <th className="table-header">
                      Phone
                    </th>
                    <th className="table-header">
                      Address
                    </th>
                    <th className="table-header">
                      Email
                    </th>
                    <th className="table-header">
                      Status
                    </th>
                    <th className="table-header">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {enrollments.map((enrollment) => (
                    <tr key={enrollment.id} className="table-row">
                      <td className="table-cell font-medium">
                        {enrollment.enrollment_number || '-'}
                      </td>
                      <td className="table-cell">
                        {enrollment.full_name || '-'}
                      </td>
                      <td className="table-cell">
                        {enrollment.course_title || '-'}
                      </td>
                      <td className="table-cell">
                        {enrollment.phone || '-'}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900 max-w-[220px] truncate">
                        {enrollment.address || '-'}
                      </td>
                      <td className="table-cell">
                        {enrollment.email || '-'}
                      </td>
                      <td className="table-cell">
                        <span className={`badge ${enrollment.status === 'completed' ? 'badge-success' :
                          enrollment.status === 'certificate_issued' ? 'bg-purple-100 text-purple-800 border border-purple-200' :
                            enrollment.status === 'in-progress' ? 'badge-warning' :
                              enrollment.status === 'dropped' ? 'badge-danger' :
                                'badge-primary'
                          }`}>
                          {enrollment.status === 'certificate_issued' ? 'Certificate Issued' :
                           String(enrollment.status || '').replace('-', ' ').charAt(0).toUpperCase() +
                           String(enrollment.status || '').replace('-', ' ').slice(1) || '-'}
                        </span>
                      </td>
                      <td className="table-cell">
                        <div className="flex items-center space-x-2">
                          <button
                            onClick={() => handleViewEnrollmentDetails(enrollment)}
                            className="text-primary-700 hover:text-primary-800 transition-colors p-1 rounded hover:bg-primary-50"
                            title="View enrollment details"
                            aria-label={`View details for ${enrollment.full_name}`}
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleEdit(enrollment)}
                            className="text-primary-600 hover:text-primary-800 transition-colors p-1 rounded hover:bg-primary-50"
                            title="Edit enrollment"
                            aria-label={`Edit enrollment for ${enrollment.full_name}`}
                          >
                            <Edit className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(enrollment.id)}
                            className="text-red-600 hover:text-red-800 transition-colors p-1 rounded hover:bg-red-50"
                            title="Delete enrollment"
                            aria-label={`Delete enrollment for ${enrollment.full_name}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleToggleStatus(enrollment.id)}
                            disabled={loadingId === enrollment.id}
                            className={`transition-colors p-1 rounded ${
                              enrollment.status === "certificate_issued"
                                ? "text-orange-600 hover:text-orange-800 hover:bg-orange-50"
                                : enrollment.status === "completed"
                                ? "text-yellow-600 hover:text-yellow-800 hover:bg-yellow-50"
                                : "text-green-600 hover:text-green-800 hover:bg-green-50"
                              } ${loadingId === enrollment.id ? "opacity-60 cursor-not-allowed" : ""}`}
                            title={
                              enrollment.status === "certificate_issued"
                                ? "Reset to Enrolled"
                                : enrollment.status === "completed"
                                ? "Mark as Certificate Issued"
                                : "Mark as Complete"
                            }
                            aria-label={
                              enrollment.status === "certificate_issued"
                                ? `Reset ${enrollment.full_name} to Enrolled`
                                : enrollment.status === "completed"
                                ? `Mark ${enrollment.full_name} as Certificate Issued`
                                : `Mark ${enrollment.full_name} as Complete`
                            }
                          >
                            {loadingId === enrollment.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : enrollment.status === "certificate_issued" ? (
                              <RotateCcw className="h-4 w-4" />
                            ) : enrollment.status === "completed" ? (
                              <CheckCircle className="h-4 w-4" />
                            ) : (
                              <CheckCircle className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="bg-white px-4 py-3 flex items-center justify-between border-t border-gray-200 sm:px-6">
                <div className="flex-1 flex justify-between sm:hidden">
                  <button
                    onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                    disabled={currentPage === 1}
                    className="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
                  >
                    Previous
                  </button>
                  <button
                    onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                    disabled={currentPage === totalPages}
                    className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
                  >
                    Next
                  </button>
                </div>
                <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm text-gray-700">
                      Page <span className="font-medium">{currentPage}</span> of{' '}
                      <span className="font-medium">{totalPages}</span>
                    </p>
                  </div>
                  <div>
                    <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px">
                      <button
                        onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                        disabled={currentPage === 1}
                        className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50"
                      >
                        Previous
                      </button>
                      <button
                        onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                        disabled={currentPage === totalPages}
                        className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50"
                      >
                        Next
                      </button>
                    </nav>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Modal */}
      {/* {showModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                {editingEnrollment ? 'Edit Enrollment' : 'Add New Enrollment'}
              </h3>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Student *
                  </label>
                  <select
                    required
                    value={formData.student_id}
                    onChange={(e) => setFormData({ ...formData, student_id: e.target.value })}
                    className="input-field"
                  >
                    <option value="">Select Student</option>
                    {students.map((student) => (
                      <option key={student.id} value={student.id}>
                        {student.name} - {student.father_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Course *
                  </label>
                  <select
                    required
                    value={formData.course_id}
                    onChange={(e) => setFormData({ ...formData, course_id: e.target.value })}
                    className="input-field"
                  >
                    <option value="">Select Course</option>
                    {courses.map((course) => (
                      <option key={course.id} value={course.id}>
                        {course.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Enrollment Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.enrollment_date}
                    onChange={(e) => setFormData({ ...formData, enrollment_date: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Status
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="input-field"
                  >
                    <option value="enrolled">Enrolled</option>
                    <option value="in-progress">In Progress</option>
                    <option value="completed">Completed</option>
                    <option value="dropped">Dropped</option>
                  </select>
                </div>
                <div className="flex justify-end space-x-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="btn-secondary"
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn-primary">
                    {editingEnrollment ? 'Update' : 'Create'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )} */}

      {/* Enrollment Form */}
      <EnrollmentForm
        showModal={showEnrollmentModal}
        setShowModal={setShowEnrollmentModal}
        selectedApplicant={selectedApplicant}
        setSelectedApplicant={setSelectedApplicant}
        onSuccess={fetchEnrollments}
      />

      {/* Student Details Modal */}
      {showStudentDetails && selectedStudentCnic && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-6xl max-h-[90vh] overflow-hidden">
            <div className="flex justify-between items-center p-4 border-b">
              <h2 className="text-xl font-bold">Student Details</h2>
              <button
                onClick={() => {
                  setShowStudentDetails(false);
                  setSelectedStudentCnic(null);
                }}
                className="text-gray-500 hover:text-gray-700"
              >
                <X className="h-6 w-6" />
              </button>
            </div>
            <div className="overflow-y-auto" style={{ maxHeight: 'calc(90vh - 80px)' }}>
              <StudentDetails cnic={selectedStudentCnic} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Enrollments;
