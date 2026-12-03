"use client";
import { API_BASE_URL, DEMO_MODE } from '../lib/api';
import { CERTIFICATE_SIZE, CERTIFICATE_TEMPLATE_URL, certificateFields } from '../lib/documents';
import { activeAcademy } from '../config/academy';

const CertificatePreview = ({ data }) => {
  if (!data) {
    return <div className="text-center p-4">No certificate data available for preview.</div>;
  }

  const { student_name, father_name, course_title, certificate_number, issued_date } = data;

  if (DEMO_MODE) {
    return (
      <figure className="mx-auto max-w-xl">
        <div className="relative overflow-hidden bg-white shadow-lg" style={{ aspectRatio: '2480 / 3508', containerType: 'inline-size', fontFamily: 'Arial, sans-serif' }}>
          <img src={CERTIFICATE_TEMPLATE_URL} alt={`${activeAcademy.shortName} course completion certificate`} className="absolute inset-0 h-full w-full" />
          {certificateFields(data).map(field => (
            <span key={field.key} className="absolute whitespace-nowrap text-[#172940]" style={{
              left: `${field.x / CERTIFICATE_SIZE.width * 100}%`, top: `${(field.y - field.size * 0.8) / CERTIFICATE_SIZE.height * 100}%`,
              width: `${field.width / CERTIFICATE_SIZE.width * 100}%`, fontSize: `${Math.min(field.size, field.width / Math.max(1, String(field.text || '').length * 0.65)) / CERTIFICATE_SIZE.width * 100}cqw`,
              lineHeight: 1, fontWeight: field.bold ? 700 : 400, textAlign: field.align || 'left',
            }}>{field.text}</span>
          ))}
        </div>
        <figcaption className="mt-3 text-center text-xs text-gray-500">Demo Academy certificate · Fictional student details for client preview</figcaption>
      </figure>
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
