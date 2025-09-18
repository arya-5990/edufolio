import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, useNavigate, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { auth } from './firebase/config';
import LandingPage from './components/LandingPage';
import SignIn from './components/SignIn';
import SignUp from './components/SignUp';
import StudentDashboard from './components/StudentDashboard';
import FacultyDashboard from './components/FacultyDashboard';
import ProtectedRoute from './components/ProtectedRoute';
import './App.css';

// Wrapper components to pass navigate function
const LandingPageWrapper = () => {
  const navigate = useNavigate();
  return <LandingPage onNavigate={navigate} />;
};

const SignInWrapper = () => {
  const navigate = useNavigate();
  return <SignIn onNavigate={navigate} />;
};

const SignUpWrapper = () => {
  const navigate = useNavigate();
  return <SignUp onNavigate={navigate} />;
};

const StudentDashboardWrapper = () => {
  const navigate = useNavigate();
  return (
    <ProtectedRoute>
      <StudentDashboard onNavigate={navigate} />
    </ProtectedRoute>
  );
};

const FacultyDashboardWrapper = () => {
  const navigate = useNavigate();
  return (
    <ProtectedRoute requiredRole="faculty">
      <FacultyDashboard onNavigate={navigate} />
    </ProtectedRoute>
  );
};

// Redirect to dashboard if already logged in
const AuthWrapper = ({ children }) => {
  const { currentUser } = useAuth();
  
  if (currentUser) {
    return <Navigate to={currentUser.accountType === 'faculty' ? '/faculty-dashboard' : '/dashboard'} />;
  }
  
  return children;
};

function App() {
  // Auth state change listener
  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((user) => {
      console.log('Auth state changed:', user ? 'User signed in' : 'No user');
    });

    return () => unsubscribe();
  }, []);

  return (
    <AuthProvider>
      <Router>
        <div className="App">
          <Routes>
            <Route path="/" element={<LandingPageWrapper />} />
            <Route path="/signin" element={
              <AuthWrapper>
                <SignInWrapper />
              </AuthWrapper>
            } />
            <Route path="/signup" element={
              <AuthWrapper>
                <SignUpWrapper />
              </AuthWrapper>
            } />
            <Route path="/dashboard" element={<StudentDashboardWrapper />} />
            <Route path="/faculty-dashboard" element={<FacultyDashboardWrapper />} />
            {/* Add a catch-all route for 404s */}
            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;
