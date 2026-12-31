export const previewUser = { id: 0, name: 'Preview administrator', email: 'preview@example.invalid' };
const courses = [
  { id:1, name:'PRACTICAL SAFETY TRAINING COURSE', slug:'practical-safety-training-course', description:'Internationally recognized Safety Courses – NEBOSH, IOSH, OSHA, Fire Safety, First Aid, Risk Assessment, and HSE Diploma.', duration:'45 Days', schedule:'', fee:'12000.00', admission_fee:'0.00', billing_basis:'package', fee_note:'', seats:null, mode:'physical', start_date:null, is_active:true },
  { id:2, name:'Diploma in Information Technology (DIT)', slug:'diploma-in-information-technology-dit', description:'Complete IT skills for career success: MS Office, Graphics, Networking, Database Management, and Web Development.', duration:'12 Months', schedule:'', fee:'18000.00', admission_fee:'0.00', billing_basis:'package', fee_note:'', seats:null, mode:'physical', start_date:null, is_active:true },
  { id:3, name:'Professional Computer Skills Course', slug:'professional-computer-skills-course', description:'Typing mastery, MS Word formatting, Excel formulas, PowerPoint slides, Internet & Email usage, and modern office tools.', duration:'3 Months', schedule:'', fee:'8000.00', admission_fee:'0.00', billing_basis:'package', fee_note:'', seats:null, mode:'physical', start_date:null, is_active:true },
  { id:4, name:'Graphic Designing', slug:'graphic-designing', description:'Turn creativity into professional designs with modern graphic design software and branding principles.', duration:'3 Months', schedule:'', fee:'20000.00', admission_fee:'0.00', billing_basis:'package', fee_note:'', seats:null, mode:'physical', start_date:null, is_active:true },
  { id:5, name:'Web Designing & Development', slug:'web-designing-and-development', description:'Design and develop modern, responsive, professional websites with latest front-end and back-end web technologies.', duration:'3 Months', schedule:'', fee:'30000.00', admission_fee:'0.00', billing_basis:'package', fee_note:'', seats:null, mode:'physical', start_date:null, is_active:true },
  { id:6, name:'English Speaking Proficiency Course', slug:'english-speaking-proficiency-course', description:'Advanced Grammar, Public Speaking, Business & Interview English, and IELTS exam preparation.', duration:'3 Months', schedule:'', fee:'15000.00', admission_fee:'0.00', billing_basis:'package', fee_note:'', seats:null, mode:'physical', start_date:null, is_active:true },
  { id:7, name:'Global Rigger Training Course', slug:'global-rigger-training-course', description:'Master rigging standards, sling loading, heavy crane protocols, and international safety certifications for Gulf jobs.', duration:'35 Days', schedule:'', fee:'20000.00', admission_fee:'0.00', billing_basis:'package', fee_note:'', seats:null, mode:'physical', start_date:null, is_active:true },
  { id:8, name:'CIT 2.0 International', slug:'cit-2-0-international', description:'Internationally registered Certificate in Information Technology covering computing fundamentals, AI tools, and Canva design.', duration:'6 Months', schedule:'', fee:'28000.00', admission_fee:'0.00', billing_basis:'package', fee_note:'', seats:null, mode:'physical', start_date:null, is_active:true },
];
const course = courses[1];
const student = { id:1, full_name:'Ayesha Khan', father_name:'Imran Khan', gender:'female', photo_url:'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="32" height="40"><rect width="32" height="40" fill="#dbe4f5"/></svg>'), phone:'03001234567', email:'ayesha@example.invalid', city:'Bannu', address:'Hinjal Gate', enrollments_count:2 };
const waitingStudent = { id:2, full_name:'Hamza Ali', father_name:'Naveed Ali', gender:'male', photo_url:null, phone:'03007654321', email:'hamza@example.invalid', city:'Bannu', address:'', enrollments_count:0 };
const enrollment = { id:1, student_id:1, course_id:2, reference:'AQ-PREVIEW001', student, course, status:'enrolled', preferred_schedule:'', start_date:null, course_discount:'0.00', tuition_rate:'18000.00', admission_rate:'0.00' };
const completedEnrollment = { ...enrollment, id:2, reference:'AQ-PREVIEW002', status:'completed', start_date:'2026-11-01' };
const payment = { id:1, receipt_number:'AQ-PREVIEW001', payment_date:'2026-12-11', method:'cash', amount:'5000.00', receipt_snapshot:{ academy:'Al Qasim Institute, Bannu City', student_name:student.full_name, enrollment_reference:enrollment.reference, course_name:course.name, billing_period:'package', tuition_amount:'18000.00', admission_amount:'0.00', discount:'0.00', total_amount:'18000.00', paid_to_date:'5000.00', remaining:'13000.00', received_by:'Preview administrator' } };
const records = {
  profile:previewUser, courses, students:[student,waitingStudent], enrollments:[enrollment,completedEnrollment],
  fees:[{id:1,enrollment_id:1,enrollment,billing_period:'package',course_name:course.name,tuition_amount:'18000.00',admission_amount:'0.00',discount:'0.00',total_amount:'18000.00',paid:'5000.00',remaining:'13000.00',payments:[payment]}],
};

export function previewRequest(path, method) {
  if (method !== 'GET') throw new Error('Preview mode: changes are not saved. Disable preview mode to manage real records.');
  const resource = path.replace(/^\/+/, '');
  if (!Object.hasOwn(records, resource)) throw new Error('This action is unavailable in preview mode.');
  return structuredClone(records[resource]);
}
