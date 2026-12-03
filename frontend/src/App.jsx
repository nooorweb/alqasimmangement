import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { Toaster } from 'react-hot-toast';
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import Students from './components/Students';
import Courses from './components/Courses';
import Enrollments from './components/Enrollments';
import EnrollmentAdminForm from './components/EnrollmentAdminForm';
import Fees from './components/Fees';
import Receipts from './components/Receipts';
import Certificates from './components/Certificates';
import StudentDetails from './components/StudentDetails';
import GeneratedCertificates from './components/GeneratedCertificates'; // New import
import EmailTest from './components/EmailTest';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import { DEMO_MODE } from './lib/api';

const Home = () => {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <Navigate to="/dashboard" replace /> : <Login />;
};

function App() {
  return (
    <AuthProvider>
      <ThemeProvider>
        <BrowserRouter>
          <div className="App">
            <Toaster position="top-right" />
            <Routes>
              <Route path="/login" element={DEMO_MODE ? <Navigate to="/dashboard" replace /> : <Login />} />
              <Route path="/" element={<Home />} />
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <Layout>
                      <Dashboard />
                    </Layout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/students"
                element={
                  <ProtectedRoute>
                    <Layout>
                      <Students />
                    </Layout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/courses"
                element={
                  <ProtectedRoute>
                    <Layout>
                      <Courses />
                    </Layout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/enrollments"
                element={
                  <ProtectedRoute>
                    <Layout>
                      <Enrollments />
                    </Layout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/enrollments/:id/admin-enroll"
                element={
                  <ProtectedRoute>
                    <Layout>
                      <EnrollmentAdminForm />
                    </Layout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/fees"
                element={
                  <ProtectedRoute>
                    <Layout>
                      <Fees />
                    </Layout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/receipts"
                element={
                  <ProtectedRoute>
                    <Layout>
                      <Receipts />
                    </Layout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/students/:cnic"
                element={
                  <ProtectedRoute>
                    <Layout>
                      <StudentDetails />
                    </Layout>
                  </ProtectedRoute>
                }
              />
              {/* <Route
                path="/results"
                element={
                  <ProtectedRoute>
                    <Layout>
                      <Results />
                    </Layout>
                  </ProtectedRoute>
                }
              /> */}
              <Route
                path="/certificates"
                element={
                  <ProtectedRoute>
                    <Layout>
                      <Certificates />
                    </Layout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/certificates/generated"
                element={
                  <ProtectedRoute>
                    <Layout>
                      <GeneratedCertificates />
                    </Layout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/email-test"
                element={
                  <ProtectedRoute>
                    <Layout>
                      <EmailTest />
                    </Layout>
                  </ProtectedRoute>
                }
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </div>
        </BrowserRouter>
      </ThemeProvider>
    </AuthProvider>
  );
}

export default App;
