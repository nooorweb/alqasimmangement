import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { certificatesAPI, API_BASE_URL } from '../lib/api';
import toast from 'react-hot-toast';
import { Award } from 'lucide-react';
import CertificatePreview from './certificate-preview';
import CertificateFilter from './CertificateFilter';
import PageHeader from './ui/PageHeader';

const Certificates = () => {
  const { loading } = useAuth();
  const [certificates, setCertificates] = useState([]);
  const [loadingCertificates, setLoadingCertificates] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [generating, setGenerating] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [previewCertificateData, setPreviewCertificateData] = useState(null);
  const [filters, setFilters] = useState({
    search: '',
    cnic: '',
    course_id: ''
  });

  useEffect(() => {
    fetchCertificates();
  }, [currentPage, filters]);

  const fetchCertificates = async () => {
    try {
      setLoadingCertificates(true);
      const response = await certificatesAPI.getAll({
        page: currentPage,
        limit: 10,
        ...filters
      });

      if (response.data?.certificates) {
        setCertificates(response.data.certificates);
        setTotalPages(response.data.pagination?.total_pages || 1);
      } else if (Array.isArray(response.data)) {
        setCertificates(response.data);
        setTotalPages(1);
      } else {
        setCertificates([]);
        setTotalPages(1);
      }
    } catch (error) {
      console.error('Error fetching certificates:', error);
      const message =
        error.code === 'ERR_NETWORK' || error.message.includes('Network Error')
          ? 'Backend server is not running. Please start the backend server.'
          : `Error fetching certificates: ${error.response?.data?.message || error.message}`;

      toast.error(message);
      setCertificates([]);
      setTotalPages(1);
    } finally {
      setLoadingCertificates(false);
    }
  };

  const handleFilterChange = (fieldName, value) => {
    setFilters((prev) => ({ ...prev, [fieldName]: value }));
    setCurrentPage(1);
  };

  const handleClearFilters = () => {
    setFilters({ search: '', cnic: '', course_id: '' });
    setCurrentPage(1);
  };

  const handleGenerateCertificate = async (enrollmentId) => {
    try {
      setGenerating(true);
      const response = await certificatesAPI.generate({ enrollment_id: enrollmentId });

      toast.success('Certificate generated successfully!');

      // TEMP DISABLED FOR DEVELOPMENT: backend does not send certificate emails.
      if (response.data.email?.sent) {
        toast.success(`Certificate email sent to ${response.data.email.recipient}`);
      }

      setPreviewCertificateData(response.data);
      setShowPreviewModal(true);
      fetchCertificates();
    } catch (error) {
      console.error('Generate certificate error:', error);
      toast.error(error.response?.data?.message || 'Error generating certificate');
    } finally {
      setGenerating(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-96 items-center justify-center">
        <div className="loading-spinner h-12 w-12" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Certificates"
        description="Generate certificates for completed enrollments."
      />

      <CertificateFilter
        fields={[
          { name: 'search', label: 'Search', type: 'text', placeholder: 'Search by name or enrollment number...' },
          { name: 'cnic', label: 'CNIC', type: 'text', placeholder: 'Search by CNIC...' },
          { name: 'course_id', label: 'Course', type: 'select', placeholder: 'All Courses' }
        ]}
        values={filters}
        onFilterChange={handleFilterChange}
        onClear={handleClearFilters}
        showCourses
      />

      <div className="card overflow-hidden">
        {loadingCertificates ? (
          <div className="flex h-32 items-center justify-center">
            <div className="loading-spinner h-8 w-8" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-secondary-800">
              <thead>
                <tr>
                  <th className="table-header">Enrollment No</th>
                  <th className="table-header">Student Name</th>
                  <th className="table-header">CNIC</th>
                  <th className="table-header">Course Enrolled</th>
                  <th className="table-header">Admission Date</th>
                  <th className="table-header">Status</th>
                  <th className="table-header">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 bg-white dark:divide-secondary-800 dark:bg-secondary-900">
                {certificates.length > 0 ? (
                  certificates.map((enrollment) => (
                    <tr key={enrollment.enrollment_id} className="table-row">
                      <td className="table-cell">{enrollment.enrollment_number || '-'}</td>
                      <td className="table-cell">{enrollment.student_name || '-'}</td>
                      <td className="table-cell">{enrollment.cnic_no || '-'}</td>
                      <td className="table-cell">{enrollment.course_title || '-'}</td>
                      <td className="table-cell">
                        {enrollment.admission_date ? new Date(enrollment.admission_date).toLocaleDateString() : '-'}
                      </td>
                      <td className="table-cell">
                        <span className="badge badge-success">{enrollment.status || 'completed'}</span>
                      </td>
                      <td className="table-cell">
                        <button
                          type="button"
                          onClick={() => handleGenerateCertificate(enrollment.enrollment_id)}
                          disabled={generating}
                          className="btn-primary px-3 py-2 text-xs"
                          title="Generate Certificate"
                        >
                          <Award className="mr-1.5 h-3.5 w-3.5" />
                          Generate
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="7" className="px-4 py-10 text-center">
                      <Award className="mx-auto mb-4 h-12 w-12 text-gray-300" />
                      <h3 className="mb-2 text-lg font-semibold text-gray-900 dark:text-white">No completed enrollments found</h3>
                      <p className="text-sm text-gray-500 dark:text-secondary-400">Complete some enrollments to generate certificates.</p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showPreviewModal && previewCertificateData && (
        <div className="modal-overlay">
          <div className="modal-content max-w-4xl">
            <div className="flex items-center justify-between border-b border-gray-200 p-4 dark:border-secondary-800">
              <h2 className="text-xl font-semibold text-gray-950 dark:text-white">Certificate Preview</h2>
              <button
                type="button"
                onClick={() => setShowPreviewModal(false)}
                className="btn-icon"
                aria-label="Close preview"
              >
                &times;
              </button>
            </div>
            <div className="overflow-y-auto p-4" style={{ maxHeight: 'calc(90vh - 120px)' }}>
              <CertificatePreview data={previewCertificateData} />
            </div>
            <div className="flex justify-end gap-2 border-t border-gray-200 p-4 dark:border-secondary-800">
              <a
                href={`${API_BASE_URL}/certificates/download/${previewCertificateData.certificate_number}.pdf`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary"
                onClick={() => setShowPreviewModal(false)}
                aria-label={`Download certificate for ${previewCertificateData.student_name}`}
              >
                Download Certificate
              </a>
              <button type="button" onClick={() => setShowPreviewModal(false)} className="btn-secondary">
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-between rounded-lg border border-gray-200 bg-white px-4 py-3 dark:border-secondary-800 dark:bg-secondary-900 sm:px-6">
          <p className="hidden text-sm text-gray-700 dark:text-secondary-300 sm:block">
            Page <span className="font-medium">{currentPage}</span> of <span className="font-medium">{totalPages}</span>
          </p>
          <div className="flex w-full justify-between gap-2 sm:w-auto">
            <button
              type="button"
              onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
              disabled={currentPage === 1}
              className="btn-secondary"
            >
              Previous
            </button>
            <button
              type="button"
              onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
              disabled={currentPage === totalPages}
              className="btn-secondary"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Certificates;
