import { useState, useEffect } from 'react';
import { coursesAPI } from '../../lib/api';
import toast from 'react-hot-toast';

const ApplicantForm = ({ 
  showModal, 
  setShowModal, 
  editingApplicant, 
  setEditingApplicant, 
  onSuccess 
}) => {
  const [courses, setCourses] = useState([]);
  const [formData, setFormData] = useState({
    course_id: "",
    full_name: "",
    father_name: "",
    email: "",
    phone: "",
    address: "",
    cnic_no: "",
    preferred_schedule: "",
    preferred_start_date: "",
    additional_requirements: "",
  });

  useEffect(() => {
    fetchCourses();
  }, []);

  useEffect(() => {
    if (editingApplicant) {
      setFormData({
        course_id: editingApplicant.course_id || "",
        full_name: editingApplicant.full_name || editingApplicant.name || "",
        father_name: editingApplicant.father_name || "",
        email: editingApplicant.email || "",
        phone: editingApplicant.phone || "",
        address: editingApplicant.address || "",
        cnic_no: editingApplicant.cnic_no || "",
        preferred_schedule: editingApplicant.preferred_schedule || "",
        preferred_start_date: editingApplicant.preferred_start_date || "",
        additional_requirements: editingApplicant.additional_requirements || "",
      });
    } else {
      setFormData({
        course_id: "",
        full_name: "",
        father_name: "",
        email: "",
        phone: "",
        address: "",
        cnic_no: "",
        preferred_schedule: "",
        preferred_start_date: "",
        additional_requirements: "",
      });
    }
  }, [editingApplicant]);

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

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      // Import studentsAPI dynamically to avoid circular dependency
      const { studentsAPI } = await import('../../lib/api');
      
      if (editingApplicant) {
        await studentsAPI.update(editingApplicant.email, formData);
        toast.success('Applicant updated successfully');
      } else {
        // Always create as pending status
        const applicantData = {
          ...formData,
          status: 'pending'
        };
        const response = await studentsAPI.create(applicantData);
        const enrollmentNumber = response.data?.enrollment_number;
        if (enrollmentNumber) {
          toast.success(`Applicant created successfully! Enrollment Number: ${enrollmentNumber}`);
        } else {
          toast.success('Applicant created successfully');
        }
      }
      
      setShowModal(false);
      setEditingApplicant(null);
      setFormData({
        course_id: "",
        full_name: "",
        father_name: "",
        email: "",
        phone: "",
        address: "",
        cnic_no: "",
        preferred_schedule: "",
        preferred_start_date: "",
        additional_requirements: "",
      });
      
      if (onSuccess) {
        onSuccess();
      }
    } catch (error) {
      console.error('Error saving applicant:', error);
      toast.error(error.response?.data?.message || 'Error saving applicant');
    }
  };

  const handleClose = () => {
    setShowModal(false);
    setEditingApplicant(null);
    setFormData({
      course_id: "",
      full_name: "",
      father_name: "",
      email: "",
      phone: "",
      address: "",
      cnic_no: "",
      preferred_schedule: "",
      preferred_start_date: "",
      additional_requirements: "",
    });
  };

  if (!showModal) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">
            {editingApplicant ? 'Edit Applicant' : 'Add Applicant'}
          </h3>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Course */}
            <div>
              <label className="table-label mb-2">Course *</label>
              <select
                required
                value={formData.course_id}
                onChange={(e) => setFormData({ ...formData, course_id: e.target.value })}
                className="input-field"
              >
                <option value="">Select Course</option>
                {courses.map((course) => (
                  <option key={course.id} value={course.id}>
                    {course.title} — PKR {course.fee?.toLocaleString()}
                  </option>
                ))}
              </select>
            </div>

            {/* Full Name */}
            <div>
              <label className="table-label mb-2">Full Name *</label>
              <input
                type="text"
                required
                value={formData.full_name}
                onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                className="input-field"
              />
            </div>

            {/* Father's Name */}
            <div>
              <label className="table-label mb-2">Father's Name *</label>
              <input
                type="text"
                required
                value={formData.father_name}
                onChange={(e) => setFormData({ ...formData, father_name: e.target.value })}
                className="input-field"
              />
            </div>

            {/* CNIC */}
            <div>
              <label className="table-label mb-2">CNIC *</label>
              <input
                type="text"
                required
                value={formData.cnic_no}
                onChange={(e) => setFormData({ ...formData, cnic_no: e.target.value })}
                className="input-field"
                placeholder="e.g. 35202-1234567-8"
              />
            </div>

            {/* Email */}
            <div>
              <label className="table-label mb-2">Email</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="input-field"
              />
            </div>

            {/* Phone */}
            <div>
              <label className="table-label mb-2">Phone *</label>
              <input
                type="text"
                required
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="input-field"
              />
            </div>

            {/* Preferred Schedule - Dropdown */}
            <div>
              <label className="table-label mb-2">Preferred Schedule</label>
              <select
                value={formData.preferred_schedule}
                onChange={(e) => setFormData({ ...formData, preferred_schedule: e.target.value })}
                className="input-field"
              >
                <option value="">Select Schedule</option>
                <option value="morning">Morning</option>
                <option value="evening">Evening</option>
              </select>
            </div>

            {/* Preferred Start Date */}
            <div>
              <label className="table-label mb-2">Preferred Start Date</label>
              <input
                type="date"
                value={formData.preferred_start_date}
                onChange={(e) => setFormData({ ...formData, preferred_start_date: e.target.value })}
                className="input-field"
              />
            </div>

            {/* Address - Full Width */}
            <div className="md:col-span-2">
              <label className="table-label mb-2">Address</label>
              <textarea
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                className="input-field"
                rows={3}
              />
            </div>

            {/* Additional Requirements - Full Width */}
            <div className="md:col-span-2">
              <label className="table-label mb-2">Additional Requirements</label>
              <textarea
                value={formData.additional_requirements}
                onChange={(e) => setFormData({ ...formData, additional_requirements: e.target.value })}
                className="input-field"
                rows={3}
              />
            </div>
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
              {editingApplicant ? 'Update Applicant' : 'Add Applicant'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ApplicantForm;
