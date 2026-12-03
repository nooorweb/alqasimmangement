import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { certificatesAPI, API_BASE_URL } from '../lib/api';
import toast from 'react-hot-toast';
import {
  Award
} from 'lucide-react';
import CertificatePreview from './certificate-preview';
import CertificateFilter from './CertificateFilter';
import PageHeader from './ui/PageHeader';

const GeneratedCertificates = () => {
  const { isAuthenticated, loading } = useAuth();
  const [generatedCertificates, setGeneratedCertificates] = useState([]);
  const [loadingGeneratedAwards, setLoadingGeneratedAwards] = useState(true);
  const [generatedCurrentPage, setGeneratedCurrentPage] = useState(1);
  const [generatedTotalPages, setGeneratedTotalPages] = useState(1);
  const [filters, setFilters] = useState({
    search: '',
    cnic: '',
    course_id: ''
  });

  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [previewCertificateData, setPreviewCertificateData] = useState(null);

  useEffect(() => {
    fetchGeneratedAwards();
  }, [generatedCurrentPage, filters]);

  const fetchGeneratedAwards = async () => {
    try {
      setLoadingGeneratedAwards(true);
      const params = {
        page: generatedCurrentPage,
        limit: 10,
        ...filters
      };
      console.log('Fetching generated certificates with params:', params);
      const response = await certificatesAPI.getGenerated(params);
      console.log('Generated Certificates API response:', response.data);

      if (response.data && response.data.certificates) {
        setGeneratedCertificates(response.data.certificates);
        setGeneratedTotalPages(response.data.pagination?.total_pages || 1);
      } else if (Array.isArray(response.data)) {
        setGeneratedCertificates(response.data);
        setGeneratedTotalPages(1);
      } else {
        console.warn('Unexpected response structure for generated certificates:', response.data);
        setGeneratedCertificates([]);
        setGeneratedTotalPages(1);
      }

    } catch (error) {
      console.error('Error fetching generated certificates:', error);
      console.error('Error details:', error.response?.data);
      if (error.code === 'ERR_NETWORK' || error.message.includes('Network Error')) {
        toast.error('Backend server is not running. Please start the backend server.');
        console.log('Backend server appears to be down. Please check if the Laravel API is running on port 8000.');
      } else {
        toast.error(`Error fetching generated certificates: ${error.response?.data?.message || error.message}`);
      }
      setGeneratedCertificates([]);
      setGeneratedTotalPages(1);
    } finally {
      setLoadingGeneratedAwards(false);
    }
  };

  const handleFilterChange = (fieldName, value) => {
    setFilters(prev => ({
      ...prev,
      [fieldName]: value
    }));
    setGeneratedCurrentPage(1); // Reset to first page when filtering
  };

  const handleClearFilters = () => {
    setFilters({
      search: '',
      cnic: '',
      course_id: ''
    });
    setGeneratedCurrentPage(1);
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
      <PageHeader
        title="Generated Certificates"
        description="View, preview, and download previously generated certificates."
      />

      {/* Filter Section */}
      <CertificateFilter
        fields={[
          { name: 'search', label: 'Search', type: 'text', placeholder: 'Search by name, enrollment number, or certificate number...' },
          { name: 'cnic', label: 'CNIC', type: 'text', placeholder: 'Search by CNIC...' },
          { name: 'course_id', label: 'Course', type: 'select', placeholder: 'All Courses' }
        ]}
        values={filters}
        onFilterChange={handleFilterChange}
        onClear={handleClearFilters}
        showCourses={true}
      />

      <div className="card overflow-hidden">
        {loadingGeneratedAwards ? (
          <div className="flex items-center justify-center h-32">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="table-header">Certificate No</th>
                    <th className="table-header">Student Name</th>
                    <th className="table-header">CNIC</th>
                    <th className="table-header">Course Title</th>
                    <th className="table-header">Issued Date</th>
                    <th className="table-header">Status</th>
                    <th className="table-header">Remarks</th>
                    <th className="table-header">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {generatedCertificates.length > 0 ? (
                    generatedCertificates.map((cert) => (
                      <tr key={cert.certificate_id}>
                        <td className="table-cell">{cert.certificate_number}</td>
                        <td className="table-cell">{cert.student_name}</td>
                        <td className="table-cell">{cert.cnic_no || '-'}</td>
                        <td className="table-cell">{cert.course_title}</td>
                        <td className="table-cell">
                          {new Date(cert.issued_date).toLocaleDateString()}
                        </td>
                        <td className="table-cell">
                          <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${cert.status === 'downloaded' ? 'bg-primary-100 text-primary-800' : 'bg-emerald-100 text-emerald-800'
                            }`}>
                            {cert.status || 'generated'}
                          </span>
                        </td>
                        <td className="table-cell">
                          <span className="text-sm text-gray-600" title={cert.remarks}>
                            {cert.remarks ? (cert.remarks.length > 50 ? cert.remarks.substring(0, 50) + '...' : cert.remarks) : '-'}
                          </span>
                        </td>
                        <td className="table-cell flex space-x-2">
                          <button
                            onClick={() => {
                              setPreviewCertificateData(cert);
                              setShowPreviewModal(true);
                            }}
                            className="btn-outline-primary text-sm p-2"
                            title="Preview Certificate"
                          >
                            Preview
                          </button>
                          <button
                            onClick={() =>
                              window.open(
                                `${API_BASE_URL}/certificates/download/${cert.certificate_number}.pdf`,
                                "_blank"
                              )
                            }
                            className="btn-primary text-sm p-2"
                            title="Download Certificate"
                          >
                            Download
                          </button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="8" className="px-4 py-8 text-center">
                        <div className="text-gray-500">
                          <Award className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                          <h3 className="text-lg font-medium text-gray-900 mb-2">No generated certificates found</h3>
                          <p className="text-gray-500">Generate certificates for completed enrollments to see them here.</p>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Pagination for Generated Certificates */}
      {generatedTotalPages > 1 && (
        <div className="bg-white px-4 py-3 flex items-center justify-between border-t border-gray-200 sm:px-6">
          <div className="flex-1 flex justify-between sm:hidden">
            <button
              onClick={() => setGeneratedCurrentPage(Math.max(1, generatedCurrentPage - 1))}
              disabled={generatedCurrentPage === 1}
              className="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
            >
              Previous
            </button>
            <button
              onClick={() => setGeneratedCurrentPage(Math.min(generatedTotalPages, generatedCurrentPage + 1))}
              disabled={generatedCurrentPage === generatedTotalPages}
              className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
            >
              Next
            </button>
          </div>
          <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
            <div>
              <p className="text-sm text-gray-700">
                Page <span className="font-medium">{generatedCurrentPage}</span> of{' '}
                <span className="font-medium">{generatedTotalPages}</span>
              </p>
            </div>
            <div>
              <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px">
                <button
                  onClick={() => setGeneratedCurrentPage(Math.max(1, generatedCurrentPage - 1))}
                  disabled={generatedCurrentPage === 1}
                  className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50"
                >
                  Previous
                </button>
                <button
                  onClick={() => setGeneratedCurrentPage(Math.min(generatedTotalPages, generatedCurrentPage + 1))}
                  disabled={generatedCurrentPage === generatedTotalPages}
                  className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50"
                >
                  Next
                </button>
              </nav>
            </div>
          </div>
        </div>
      )}

      {/* Certificate Preview Modal */}
      {showPreviewModal && previewCertificateData && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-75 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] overflow-hidden">
            <div className="flex justify-between items-center p-4 border-b">
              <h2 className="text-xl font-bold">Certificate Preview</h2>
              <button
                onClick={() => setShowPreviewModal(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                &times;
              </button>
            </div>
            <div className="p-4 overflow-y-auto" style={{ maxHeight: 'calc(90vh - 120px)' }}>
              <CertificatePreview data={previewCertificateData} />
            </div>
            <div className="p-4 border-t flex justify-end">
              <a
                href={`${API_BASE_URL}/certificates/download/${previewCertificateData.certificate_number}.pdf`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary flex items-center text-sm mr-2"
                onClick={() => setShowPreviewModal(false)}
                aria-label={`Download certificate for ${previewCertificateData.student_name}`}
              >
                Download Certificate
              </a>
              <button
                onClick={() => setShowPreviewModal(false)}
                className="btn-secondary flex items-center text-sm"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GeneratedCertificates;
