import { useEffect, useMemo, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { enrollmentsAPI, coursesAPI } from '../lib/api';

const formatDate = (d) => new Date(d).toISOString().split('T')[0];

const EnrollmentAdminForm = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [enrollment, setEnrollment] = useState(null);
  const [course, setCourse] = useState(null);

  const [form, setForm] = useState({
    course_title: '',
    total_fee: 0,
    initial_fee: '',
    batch_name: '',
    emergency_contact: '',
    admission_date: formatDate(new Date()),
    status: 'pending',
    payment_method: 'cash' // Add this default
  });

  const remainingFee = useMemo(() => {
    const init = Number(form.initial_fee || 0);
    const total = Number(form.total_fee || 0);
    const rem = Math.max(total - init, 0);
    return Number.isFinite(rem) ? rem : 0;
  }, [form.initial_fee, form.total_fee]);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const { data } = await enrollmentsAPI.getById(id);
        setEnrollment(data);

        // fetch course for fee
        const courseResp = await coursesAPI.getById(data.course_id);
        setCourse(courseResp.data);

        setForm((prev) => ({
          ...prev,
          course_title: data.course_title || courseResp.data?.title || '',
          total_fee: Number(courseResp.data?.fee || 0),
          initial_fee: '',
          batch_name: data.batch_name || '',
          emergency_contact: data.emergency_contact || '',
          admission_date: formatDate(new Date()),
          status: data.status || 'pending'
        }));
      } catch (e) {
        console.error(e);
        toast.error('Failed to load applicant details');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const onChange = (e) => {
    const { name, value } = e.target;
    setForm((p) => ({ ...p, [name]: value }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();

    if (!form.batch_name) return toast.error('Batch No is required');
    if (Number(form.total_fee) <= 0) return toast.error('Invalid total fee');
    if (Number(form.initial_fee) < 0) return toast.error('Invalid initial fee');

  const payload = {
  batch_name: form.batch_name,
  emergency_contact: form.emergency_contact,
  admission_date: form.admission_date,
  status: 'enrolled',
  initial_fee: Number(form.initial_fee || 0),
  total_fee: Number(form.total_fee),
  course_id: enrollment.course_id,
  payment_method: form.payment_method // Add this
};

    try {
      setSubmitting(true);
      await enrollmentsAPI.enroll(id, payload);
      toast.success('Enrollment submitted successfully');
      navigate('/enrollments');
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || 'Failed to submit enrollment');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[50vh] grid place-items-center">
        <div className="animate-spin h-10 w-10 rounded-full border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (!enrollment) {
    return <div className="text-red-600">Record not found.</div>;
  }

  return (
    <div className="max-w-3xl mx-auto bg-white border rounded-lg shadow p-6 space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-gray-900">Admin Enrollment</h2>
        <p className="text-sm text-gray-500">
          {enrollment.full_name} · {enrollment.email} · {enrollment.enrollment_number}
        </p>
      </div>

      <form onSubmit={onSubmit} className="space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Course</label>
            <input className="input-field" value={form.course_title} name="course_title" readOnly />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Total Fee</label>
            <input type="number" className="input-field" value={form.total_fee} name="total_fee" onChange={onChange} min={0} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Initial Fee</label>
            <input type="number" className="input-field" value={form.initial_fee} name="initial_fee" onChange={onChange} min={0} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Remaining Fee</label>
            <input className="input-field" value={remainingFee} readOnly />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Batch No</label>
            <input className="input-field" value={form.batch_name} name="batch_name" onChange={onChange} required />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Emergency Contact</label>
            <input className="input-field" value={form.emergency_contact} name="emergency_contact" onChange={onChange} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Payment Method</label>
            <select className="input-field" value={form.payment_method} name="payment_method" onChange={onChange}>
              <option value="cash">Cash</option>
              <option value="card">Card</option>
              <option value="bank_transfer">Bank Transfer</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Admission Date</label>
            <input type="date" className="input-field" value={form.admission_date} name="admission_date" onChange={onChange} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
            <select className="input-field" value={form.status} name="status" onChange={onChange}>
              <option value="pending">pending</option>
              <option value="enrolled">enrolled</option>
            </select>
          </div>

        </div>

        <div className="flex justify-end gap-3 pt-2">
          <button type="button" className="btn-secondary" onClick={() => navigate(-1)}>Cancel</button>
          <button type="submit" className="btn-primary" disabled={submitting}>{submitting ? 'Submitting...' : 'Submit Enrollment'}</button>
        </div>
      </form>
    </div>
  );
};

export default EnrollmentAdminForm;



