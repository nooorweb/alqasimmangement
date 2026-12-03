import { useState, useEffect } from 'react';
import { coursesAPI } from '../lib/api';

const CertificateFilter = ({ 
  fields = [], 
  values = {}, 
  onFilterChange, 
  onClear,
  showCourses = true 
}) => {
  const [courses, setCourses] = useState([]);
  const [loadingCourses, setLoadingCourses] = useState(false);

  useEffect(() => {
    if (showCourses) {
      fetchCourses();
    }
  }, [showCourses]);

  const fetchCourses = async () => {
    try {
      setLoadingCourses(true);
      console.log('CertificateFilter: Fetching courses...');
      const response = await coursesAPI.getAll({ limit: 100 });
      console.log('CertificateFilter: Courses API response:', response.data);
      
      if (response.data.courses) {
        setCourses(response.data.courses);
        console.log('CertificateFilter: Set courses from response.data.courses:', response.data.courses.length);
      } else if (Array.isArray(response.data)) {
        setCourses(response.data);
        console.log('CertificateFilter: Set courses from response.data array:', response.data.length);
      } else {
        console.log('CertificateFilter: No courses found in response');
        setCourses([]);
      }
    } catch (error) {
      console.error('CertificateFilter: Error fetching courses:', error);
      setCourses([]);
    } finally {
      setLoadingCourses(false);
    }
  };

  const handleInputChange = (fieldName, value) => {
    onFilterChange(fieldName, value);
  };

  const handleClear = () => {
    onClear();
  };

  const renderField = (field) => {
    const { name, label, type, placeholder, options } = field;
    const value = values[name] || '';

    switch (type) {
      case 'select':
        return (
          <select
            key={name}
            value={value}
            onChange={(e) => handleInputChange(name, e.target.value)}
            className="input-field min-w-[200px] flex-1"
          >
            <option value="">{placeholder || `All ${label}`}</option>
            {options?.map((option) => {
              const optionValue = option.value || option.id || option;
              const optionLabel = option.label || option.title || option.name || option;
              return (
                <option key={optionValue} value={optionValue}>
                  {optionLabel}
                </option>
              );
            })}
          </select>
        );

      case 'text':
      default:
        return (
          <input
            key={name}
            type="text"
            placeholder={placeholder || `Filter by ${label}`}
            value={value}
            onChange={(e) => handleInputChange(name, e.target.value)}
            className="input-field min-w-[200px] flex-1"
          />
        );
    }
  };

  // Default fields if none provided
  const defaultFields = [
    { name: 'search', label: 'Student Name', type: 'text', placeholder: 'Search by student name...' },
    { name: 'cnic', label: 'CNIC', type: 'text', placeholder: 'Search by CNIC...' },
    { name: 'course_id', label: 'Course', type: 'select', placeholder: 'All Courses', options: courses }
  ];

  const fieldsToRender = fields.length > 0 ? fields : defaultFields;

  return (
    <div className="card flex flex-wrap gap-4 p-4">
      {fieldsToRender.map((field) => {
        // Handle course field specially
        if (field.name === 'course_id' && showCourses) {
          return (
            <div key={field.name} className="flex-1 min-w-[200px]">
              <label className="form-label">
                {field.label}
              </label>
              {loadingCourses ? (
                <div className="flex h-10 items-center justify-center rounded-lg border border-gray-300 dark:border-secondary-700">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary-600"></div>
                </div>
              ) : (
                <select
                  value={values[field.name] || ''}
                  onChange={(e) => handleInputChange(field.name, e.target.value)}
                  className="input-field"
                >
                  <option value="">{field.placeholder || 'All Courses'}</option>
                  {courses.length > 0 ? (
                    courses.map((course) => (
                      <option key={course.id} value={course.id}>
                        {course.title}
                      </option>
                    ))
                  ) : (
                    <option value="" disabled>No courses available</option>
                  )}
                </select>
              )}
            </div>
          );
        }
        
        return (
          <div key={field.name} className="flex-1 min-w-[200px]">
            <label className="form-label">
              {field.label}
            </label>
            {renderField(field)}
          </div>
        );
      })}
      
      <div className="flex items-end">
        <button
          onClick={handleClear}
          className="btn-secondary px-4 py-2"
        >
          Clear Filters
        </button>
      </div>
    </div>
  );
};

export default CertificateFilter;
