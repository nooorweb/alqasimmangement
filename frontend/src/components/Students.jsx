import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { studentsAPI, coursesAPI } from '../lib/api';
import toast from 'react-hot-toast';
import {
  Plus,
  Search,
  Filter,
  Edit,
  Trash2,
  User,
  GraduationCap,
  Eye
} from 'lucide-react';
import ApplicantForm from './forms/ApplicantForm';
import EnrollmentForm from './forms/EnrollmentForm';

const Students = () => {
  const { isAuthenticated, loading } = useAuth();
  const navigate = useNavigate();
  const [applicants, setApplicants] = useState([]);
  const [courses, setCourses] = useState([]);
  const [loadingApplicants, setLoadingApplicants] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCourse, setSelectedCourse] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [showEnrollmentModal, setShowEnrollmentModal] = useState(false);
  const [editingApplicant, setEditingApplicant] = useState(null);
  const [selectedApplicant, setSelectedApplicant] = useState(null);

  useEffect(() => {
    console.log('Fetching data with params:', {
      currentPage,
      searchTerm,
      selectedCourse,
      selectedStatus
    });
    fetchApplicants();
    fetchCourses();
  }, [currentPage, searchTerm, selectedCourse, selectedStatus]);

  const fetchApplicants = async () => {
    try {
      setLoadingApplicants(true);
      const params = {
        page: currentPage,
        limit: 10,
        search: searchTerm || undefined,
        course_id: selectedCourse || undefined,
        status: 'pending'
      };

      console.log('Fetching applicants with params:', params);
      const response = await studentsAPI.getAll(params);
      console.log('Students API response:', response.data);

      // Handle different response structures
      if (response.data && response.data.students) {
        setApplicants(response.data.students);
        setTotalPages(response.data.pagination?.total_pages || 1);
      } else if (Array.isArray(response.data)) {
        setApplicants(response.data);
        setTotalPages(1);
      } else {
        console.warn('Unexpected response structure:', response.data);
        setApplicants([]);
        setTotalPages(1);
      }
    } catch (error) {
      console.error('Error fetching applicants:', error);
      console.error('Error details:', error.response?.data);

      // Check if it's a network error (backend not running)
      if (error.code === 'ERR_NETWORK' || error.message.includes('Network Error')) {
        toast.error('Backend server is not running. Please start the backend server.');
        console.log('Backend server appears to be down. Please check if the Laravel API is running on port 8000.');
      } else {
        toast.error(`Error fetching applicants: ${error.response?.data?.message || error.message}`);
      }

      setApplicants([]);
      setTotalPages(1);
    } finally {
      setLoadingApplicants(false);
    }
  };

  const fetchCourses = async () => {
    try {
      const response = await coursesAPI.getAll({ limit: 100 });

      // Handle different response structures
      if (response.data.courses) {
        setCourses(response.data.courses);
      } else if (Array.isArray(response.data)) {
        setCourses(response.data);
      } else {
        setCourses([]);
      }
    } catch (error) {
      console.error('Error fetching courses:', error);
      console.error('Error details:', error.response?.data);
      toast.error(`Error fetching courses: ${error.response?.data?.message || error.message}`);
      setCourses([]);
    }
  };

  const handleEdit = (applicant) => {
    setEditingApplicant(applicant);
    setShowModal(true);
  };

  const handleEnroll = (applicant) => {
    setSelectedApplicant(applicant);
    setShowEnrollmentModal(true);
  };

  const handleDelete = async (email) => {
    if (window.confirm('Are you sure you want to delete this applicant?')) {
      try {
        await studentsAPI.delete(email);
        toast.success('Applicant deleted successfully');
        fetchApplicants();
      } catch (error) {
        console.error('Delete applicant error:', error);
        const errorMessage = error.response?.data?.message || 'Error deleting applicant';
        toast.error(errorMessage);
      }
    }
  };


  const handleViewStudentProfile = (cnic) => {
    navigate(`/students/${cnic}`);
  };

  const filteredApplicants = applicants.filter(applicant => {
    const matchesSearch = !searchTerm ||
      applicant.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      applicant.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      applicant.phone?.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesCourse = !selectedCourse || applicant.course_id === parseInt(selectedCourse);
    const matchesStatus = !selectedStatus || applicant.status === selectedStatus;

    return matchesSearch && matchesCourse && matchesStatus;
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  console.log('Current state:', {
    applicants: applicants.length,
    courses: courses.length,
    loadingApplicants,
    searchTerm,
    selectedCourse,
    selectedStatus
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Pending Applicants</h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage pending student applications
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="btn-primary flex items-center"
        >
          <Plus className="h-5 w-5 mr-2" />
          Add Applicant
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white shadow sm:rounded-md p-4">
        <div className="flex flex-wrap gap-4">
          <div className="flex-1 min-w-[200px]">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Search
            </label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full border border-gray-300 rounded-md shadow-sm focus:ring-primary-500 focus:border-primary-500 pl-10 px-3 py-2"
                placeholder="Search by name, email, or phone..."
              />
            </div>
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
                  {course.title}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-end">
            <button
              onClick={() => {
                setSearchTerm('');
                setSelectedCourse('');
                setCurrentPage(1);
              }}
              className="btn-secondary px-4 py-2"
            >
              Clear Filters
            </button>
          </div>
        </div>
      </div>

      {/* Applicants Table */}
      <div className="card overflow-hidden">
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
                  CNIC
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
              {loadingApplicants ? (
                <tr>
                  <td colSpan="9" className="px-4 py-8 text-center">
                    <div className="flex items-center justify-center">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
                    </div>
                  </td>
                </tr>
              ) : filteredApplicants.length > 0 ? (
                filteredApplicants.map((applicant) => (
                  <tr key={applicant.id} className="table-row">
                    <td className="table-cell font-medium">
                      {applicant.enrollment_number || '-'}
                    </td>
                    <td className="table-cell">
                      {applicant.full_name || applicant.name}
                    </td>
                    <td className="table-cell">
                      {applicant.course_title || '—'}
                    </td>
                    <td className="table-cell">
                      {applicant.cnic_no || '—'}
                    </td>
                    <td className="table-cell">
                      {applicant.phone || '—'}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900 max-w-[220px] truncate">
                      {applicant.address || '—'}
                    </td>
                    <td className="table-cell">
                      {applicant.email || '—'}
                    </td>
                    <td className="table-cell">
                      <span className={`badge ${
                        applicant.status === 'enrolled' ? 'badge-success' :
                        applicant.status === 'completed' ? 'badge-primary' :
                        applicant.status === 'certificate_issued' ? 'bg-purple-100 text-purple-800 border border-purple-200' :
                        applicant.status === 'active' ? 'badge-primary' :
                        applicant.status === 'pending' ? 'badge-warning' :
                        'badge-danger'
                      }`}>
                        {applicant.status === 'enrolled' ? 'Enrolled' :
                         applicant.status === 'completed' ? 'Completed' :
                         applicant.status === 'certificate_issued' ? 'Certificate Issued' :
                         applicant.status === 'active' ? 'Active' :
                         applicant.status === 'pending' ? 'Pending' :
                         'Inactive'}
                      </span>
                    </td>
                    <td className="table-cell">
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => handleEdit(applicant)}
                          className="text-green-600 hover:text-green-800 transition-colors p-1 rounded hover:bg-green-50"
                          title="Edit applicant"
                          aria-label={`Edit ${applicant.full_name || applicant.name}`}
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleEnroll(applicant)}
                          className="text-orange-600 hover:text-orange-800 transition-colors p-1 rounded hover:bg-orange-50"
                          title="Enroll applicant"
                          aria-label={`Enroll ${applicant.full_name || applicant.name}`}
                        >
                          <GraduationCap className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(applicant.email)}
                          className="text-red-600 hover:text-red-800 transition-colors p-1 rounded hover:bg-red-50"
                          title="Delete applicant"
                          aria-label={`Delete ${applicant.full_name || applicant.name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="9" className="px-4 py-12 text-center">
                    <div className="text-gray-500 text-center">
                      <User className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                      <h3 className="text-lg font-medium text-gray-900 mb-2">No applicants found</h3>
                      <p className="text-gray-500 mb-4">Get started by adding a new applicant.</p>
                      <button
                        onClick={() => setShowModal(true)}
                        className="btn-primary inline-flex items-center"
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        Add Applicant
                      </button>
                    </div>
                  </td>
                </tr>
              )}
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
      </div>

      {/* Applicant Form */}
      <ApplicantForm
        showModal={showModal}
        setShowModal={setShowModal}
        editingApplicant={editingApplicant}
        setEditingApplicant={setEditingApplicant}
        onSuccess={fetchApplicants}
      />

      {/* Enrollment Form */}
      <EnrollmentForm
        showModal={showEnrollmentModal}
        setShowModal={setShowEnrollmentModal}
        selectedApplicant={selectedApplicant}
        setSelectedApplicant={setSelectedApplicant}
        onSuccess={fetchApplicants}
      />
    </div>
  );
};

export default Students;