import { useEffect, useState } from 'react';
import { Link, Navigate, Route, Routes } from 'react-router-dom';
import { ArrowRight, Award, ExternalLink, Eye, EyeOff, GraduationCap, Lock, ShieldCheck, User, Wallet } from 'lucide-react';
import Layout from './components/Layout';
import { api, clearApiCache, PREVIEW_MODE } from './api';
import { previewUser } from './preview';
import { Spinner, Alert, Field, FormActions, useRecords } from './ui';
import { Courses, Students, Enrollments } from './Records';
import { Fees } from './Finance';
import Certificates from './Certificates.jsx';

export default function App() {
  const [user,setUser] = useState(PREVIEW_MODE ? previewUser : null), [loading,setLoading] = useState(!PREVIEW_MODE);
  const [sessionError,setSessionError] = useState(''), [attempt,setAttempt] = useState(0);
  const clear = () => { sessionStorage.removeItem('alqasim.token'); clearApiCache(); setUser(null); setSessionError(''); };
  useEffect(() => {
    if (PREVIEW_MODE) return;
    let active = true;
    setSessionError(''); setLoading(true);
    if (sessionStorage.getItem('alqasim.token')) api('profile').then(data => { if (active) setUser(data); }).catch(cause => {
      if (active) { if (cause.status === 401) clear(); else setSessionError(cause.message); }
    }).finally(() => { if (active) setLoading(false); });
    else setLoading(false);
    window.addEventListener('alqasim-signout',clear);
    return () => { active = false; window.removeEventListener('alqasim-signout',clear); };
  },[attempt]);
  async function logout() { try { await api('logout',{method:'POST'}); } catch { /* Local sign-out remains available during an outage. */ } finally { clear(); } }
  if (loading) return <Spinner/>;
  if (sessionError) return <main className="login-page"><section className="login-panel"><h1>Unable to open administration</h1><Alert error={sessionError}/><button className="primary" onClick={() => setAttempt(value => value + 1)}>Try again</button><button onClick={clear}>Back to sign in</button></section></main>;
  if (!user) return <Login onLogin={data => { sessionStorage.setItem('alqasim.token',data.token); setUser(data.user); }}/>;
  return <Layout user={user} logout={logout} preview={PREVIEW_MODE}><Routes>
    <Route path="/" element={<Navigate to="/students" replace/>}/><Route path="/dashboard" element={<Dashboard/>}/><Route path="/courses" element={<Courses/>}/>
    <Route path="/students" element={<Students/>}/><Route path="/enrollments" element={<Enrollments/>}/>
    <Route path="/fees" element={<Fees/>}/>
    <Route path="/certificates" element={<Certificates/>}/><Route path="/certificates/generated" element={<Navigate to="/certificates" replace/>}/>
    <Route path="/admins" element={<Administrators/>}/><Route path="/profile" element={<Navigate to="/admins" replace/>}/>
    <Route path="*" element={<Navigate to="/students" replace/>}/>
  </Routes></Layout>;
}
function Login({ onLogin }) {
  const [error,setError] = useState(''),[errors,setErrors] = useState({}),[busy,setBusy] = useState(false),[showPassword,setShowPassword] = useState(false);
  async function submit(event) {
    event.preventDefault(); setBusy(true); setError(''); setErrors({});
    try { onLogin(await api('auth/login',{method:'POST',publicRequest:true,body:Object.fromEntries(new FormData(event.currentTarget))})); }
    catch(cause) { setError(cause.message); setErrors(cause.fields || {}); }
    finally { setBusy(false); }
  }
  const websiteUrl = import.meta.env.VITE_WEBSITE_URL || 'https://alqasiminstitute.com.pk';
  return <main className="login-page">
    <section className="login-hero" aria-label="Al Qasim Institute overview">
      <img className="login-hero-bg" src={import.meta.env.BASE_URL + 'login-campus.webp'} alt="" aria-hidden="true"/>
      <div className="login-hero-scrim" aria-hidden="true"/>
      <div className="login-hero-top">
        <span className="login-hero-badge">Al Qasim Institute · Bannu City</span>
        <a className="login-hero-link" href={websiteUrl} target="_blank" rel="noreferrer">Public Website <ExternalLink size={14} aria-hidden="true"/></a>
      </div>
      <div className="login-hero-body">
        <h2>Empowering Youth with Global Skills.</h2>
        <p>Central administration hub for admissions, student records, fee billing, and QR-verified certificates.</p>
        <div className="login-highlights">
          <div className="login-highlight-card">
            <GraduationCap size={18} aria-hidden="true"/>
            <strong>8 Active Programs</strong>
            <span>IT, Safety &amp; Languages</span>
          </div>
          <div className="login-highlight-card">
            <Award size={18} aria-hidden="true"/>
            <strong>QR Certificates</strong>
            <span>Instant Online Verification</span>
          </div>
          <div className="login-highlight-card">
            <Wallet size={18} aria-hidden="true"/>
            <strong>Unified Billing</strong>
            <span>Vouchers &amp; Receipts</span>
          </div>
        </div>
      </div>
      <div className="login-hero-footer">
        <span>Hinjal Gate, Ameer Niazi Street, Bannu City</span>
        <span className="login-hero-trust"><ShieldCheck size={15} aria-hidden="true"/> Secured Staff Access</span>
      </div>
    </section>

    <section className="login-form-side">
      <div className="login-card">
        <div className="login-card-brand">
          <img src={import.meta.env.BASE_URL + 'logo.png'} width="64" height="64" alt="Al Qasim Institute Bannu"/>
          <div>
            <span className="login-eyebrow">Admin Portal</span>
            <h1>Welcome back</h1>
          </div>
        </div>
        <p className="login-card-subtitle">Sign in with your administrator credentials to continue.</p>
        <Alert error={error}/>
        <form onSubmit={submit} className="login-form">
          <label className="field">
            <span>Username or email address</span>
            <div className="login-input-wrap">
              <User size={17} className="login-input-icon" aria-hidden="true"/>
              <input name="username" type="text" autoComplete="username" placeholder="admin" required aria-invalid={Boolean(errors.username)} disabled={busy}/>
            </div>
            {errors.username && <span className="field-error">{errors.username[0]}</span>}
          </label>
          <label className="field">
            <span>Password</span>
            <div className="login-input-wrap">
              <Lock size={17} className="login-input-icon" aria-hidden="true"/>
              <input name="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" placeholder="Enter your password" required aria-invalid={Boolean(errors.password)} disabled={busy}/>
              <button type="button" className="password-toggle" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? 'Hide password' : 'Show password'} disabled={busy}>
                {showPassword ? <EyeOff size={17} aria-hidden="true"/> : <Eye size={17} aria-hidden="true"/>}
              </button>
            </div>
            {errors.password && <span className="field-error">{errors.password[0]}</span>}
          </label>
          <button type="submit" className="login-submit" disabled={busy}>
            {busy ? 'Signing in…' : <><span>Sign in to Dashboard</span><ArrowRight size={17} aria-hidden="true"/></>}
          </button>
        </form>
        <p className="login-card-footer">Need an administrator account? Contact the Al Qasim Institute office.</p>
      </div>
    </section>
  </main>;
}
function Dashboard() {
  const courses = useRecords('courses'), students = useRecords('students'), enrollments = useRecords('enrollments');
  if (courses.error || students.error || enrollments.error) return <Alert error={courses.error || students.error || enrollments.error}/>;
  if (!courses.data || !students.data || !enrollments.data) return <Spinner/>;
  const enrolledCount = new Set(enrollments.data.filter(row => row.status === 'enrolled').map(row => String(row.student_id))).size;
  const completedCount = new Set(enrollments.data.filter(row => row.status === 'completed').map(row => String(row.student_id))).size;
  return <><div className="page-heading"><div><h1>Academy overview</h1><p>Courses and student enrollment summary.</p></div><Link className="button primary" to="/students">Open students</Link></div>
    <div className="overview"><Link to="/courses"><strong>{courses.data.filter(c=>c.is_active).length}</strong><span>Active courses</span></Link><Link to="/students"><strong>{students.data.length}</strong><span>Total students</span></Link><Link to="/students"><strong>{enrolledCount}</strong><span>Enrolled students</span></Link><Link to="/students"><strong>{completedCount}</strong><span>Completed students</span></Link></div>
    <section className="academy-note"><h2>Keep course information current.</h2><p>Changes to course information appear on the website on its next load. Existing bills and issued receipts retain their recorded amounts.</p><Link to="/courses">Manage courses →</Link></section></>;
}
function Administrators() {
  const [error,setError]=useState(''),[errors,setErrors]=useState({}),[message,setMessage]=useState(''),[busy,setBusy]=useState(false);
  async function submit(event) {
    event.preventDefault(); const form=event.currentTarget; setBusy(true);setError('');setErrors({});setMessage('');
    try { await api('admins',{method:'POST',body:Object.fromEntries(new FormData(form))});form.reset();setMessage('Administrator created. They can now sign in with their username and password.'); }
    catch(cause){setError(cause.message);setErrors(cause.fields || {});}finally{setBusy(false);}
  }
  return <><div className="page-heading"><div><h1>Administrators</h1><p>Add an administrator with access to academy management.</p></div></div><Alert error={error} message={message}/><form className="panel form-grid" onSubmit={submit}>
    <Field label="Full name" name="name" required errors={errors}/>
    <Field label="Username" name="username" autoComplete="off" pattern="[a-zA-Z0-9_.-]+" required errors={errors}/>
    <Field label="Email address" name="email" type="email" required errors={errors}/>
    <Field label="Password (at least 12 characters)" name="password" type="password" minLength={12} autoComplete="new-password" required errors={errors}/>
    <Field label="Confirm password" name="password_confirmation" type="password" autoComplete="new-password" required errors={errors}/>
    <FormActions busy={busy} label="Add administrator"/>
  </form></>;
}
