"use client";
import { API_BASE_URL, DEMO_MODE } from '../lib/api';

const CertificatePreview = ({ data }) => {
  if (!data) {
    return <div className="text-center p-4">No certificate data available for preview.</div>;
  }

  const { student_name, father_name, course_title, certificate_number, issued_date } = data;

  if (DEMO_MODE) {
    return (
      <div className="mx-auto max-w-3xl border-8 border-double border-primary-300 bg-white p-8 text-center text-gray-900 sm:p-12">
        <p className="text-xs font-bold uppercase tracking-widest text-primary-700">Demo sample · Not an official certificate</p>
        <h2 className="mt-6 text-3xl font-bold">Certificate of Completion</h2>
        <p className="mt-8">Presented to</p>
        <p className="mt-3 text-3xl font-semibold text-primary-700">{student_name}</p>
        <p className="mt-2 text-sm text-gray-500">Guardian: {father_name}</p>
        <p className="mt-6">For completing the sample course</p>
        <p className="mt-3 text-xl font-semibold">{course_title}</p>
        <p className="mt-8 text-sm">{certificate_number} · {new Date(issued_date).toLocaleDateString()}</p>
      </div>
    );
  }

  // Using a fixed template for now, ensure it's accessible from the public folder or adjust path
  const certificateTemplateUrl = `${API_BASE_URL}/certificate-templates/certificate.png`; // Dynamic path

  // You might need to adjust positions based on your certificate template design
  const namePosition = { top: '45%', left: '32%', transform: 'translate(-50%, -50%)' };
  const coursePosition = { top: '53%', left: '67%', transform: 'translate(-50%, -50%)' };
  const fatherNamePosition = { top: '45%', left: '67%', transform: 'translate(-50%, -50%)' };
  const certificateNumberPosition = { top: '24%', right: '2%', fontSize: '0.8rem' };
  const issuedDatePosition = { bottom: '19%', left: '13%', fontSize: '0.8rem' };


  return (
    <div className="relative w-full max-w-3xl mx-auto border shadow-lg overflow-hidden" style={{ paddingBottom: 'calc(100% / 1.414)' }}> {/* Aspect ratio for A4 */} 
      <img
        src={certificateTemplateUrl}
        alt="Certificate Template"
        className="absolute inset-0 w-full h-full object-contain"
        onError={(e) => {
          if (!e.target.src.endsWith('.jpeg')) {
            e.target.src = `${API_BASE_URL}/certificate-templates/certificate.jpeg`;
          }
        }}
      />
      <div className="absolute inset-0 flex flex-col justify-center items-center text-center p-8">
        <p className="absolute text-2xl font-semibold text-gray-800" style={namePosition}>{student_name}</p>
        <p className="absolute text-xl font-semibold text-gray-700" style={fatherNamePosition}> {father_name}</p>
        <p className="absolute text-xl font-semibold text-gray-700" style={coursePosition}>{course_title} course</p>
        <p className="absolute text-gray-600 text-xs" style={certificateNumberPosition}>{certificate_number}</p>
        <p className="absolute text-gray-600 text-xs" style={issuedDatePosition}>{new Date(issued_date).toLocaleDateString()}</p>
      </div>
    </div>
  );
};

export default CertificatePreview;
