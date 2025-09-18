import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { collection, query, where, getDocs, doc, getDoc } from 'firebase/firestore';
import { db, auth } from '../firebase/config';
import { setAuthToken } from '../utils/auth';
import { useAuth } from '../contexts/AuthContext';
import { signInWithGoogle, saveUserToFirestore } from '../firebase/authService';
import AccountTypeModal from './AccountTypeModal';
import './AuthPages.css';

const SignIn = ({ onNavigate }) => {
  const { login } = useAuth();
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    rememberMe: false
  });
  const [showAccountTypeModal, setShowAccountTypeModal] = useState(false);
  const [googleUser, setGoogleUser] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      // Basic validation
      if (!formData.email || !formData.password) {
        throw new Error('Please enter both email and password');
      }
      
      // Query Firestore for user with matching email and password
      const usersRef = collection(db, 'users');
      const q = query(
        usersRef, 
        where('email', '==', formData.email.trim().toLowerCase()),
        where('password', '==', formData.password)
      );
      
      const querySnapshot = await getDocs(q);
      
      if (querySnapshot.empty) {
        throw new Error('Invalid email or password');
      }
      
      // Get user data
      const userDoc = querySnapshot.docs[0];
      const userData = userDoc.data();
      
      // Create auth token
      const authUserData = {
        id: userDoc.id,
        email: userData.email,
        firstName: userData.firstName,
        lastName: userData.lastName,
        accountType: userData.accountType || 'student'
      };
      
      // Set auth token in localStorage
      setAuthToken(authUserData);
      
      // Update auth context
      login(authUserData);
      
      // Show success message
      alert('Login successful!');
      
      // Show account type selection if not already set
      if (!userData.accountType) {
        setShowAccountTypeModal(true);
      } else {
        // Redirect based on account type
        onNavigate(userData.accountType === 'faculty' ? '/faculty-dashboard' : '/dashboard');
      }
      
    } catch (error) {
      console.error('Login error:', error);
      alert(`Login failed: ${error.message}`);
    }
  };

  const handleGoogleSignIn = async () => {
    try {
      setLoading(true);
      setError('');
      
      // Handle Google sign-in
      const result = await signInWithGoogle(setShowAccountTypeModal);
      
      if (result?.user) {
        const userData = result.user;
        
        // Check if this is a new user
        const userDoc = await getDoc(doc(db, 'users', userData.uid));
        
        if (!userDoc.exists()) {
          // New user, store data for account type selection
          setGoogleUser(userData);
          setShowAccountTypeModal(true);
        } else {
          // Existing user, log them in
          const userData = userDoc.data();
          const authUserData = {
            id: userDoc.id,
            email: userData.email,
            displayName: userData.displayName,
            photoURL: userData.photoURL,
            accountType: userData.accountType || 'student'
          };
          
          // Set auth token in localStorage
          setAuthToken(authUserData);
          
          // Update auth context
          login(authUserData);
          
          // Redirect based on account type
          onNavigate(userData.accountType === 'faculty' ? '/faculty-dashboard' : '/dashboard');
        }
      }
    } catch (error) {
      console.error('Google Sign-In Error:', error);
      setError(error.message || 'Failed to sign in with Google');
      
      // Show more detailed error message in development
      if (process.env.NODE_ENV === 'development') {
        console.error('Full error object:', error);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleAccountTypeSelect = async (accountType) => {
    try {
      setLoading(true);
      setError('');
      
      if (!googleUser) {
        throw new Error('No user data available');
      }
      
      // Save user to Firestore with selected account type
      const userData = {
        uid: googleUser.uid,
        email: googleUser.email,
        displayName: googleUser.displayName || googleUser.email.split('@')[0],
        photoURL: googleUser.photoURL || '',
        accountType,
        emailVerified: googleUser.emailVerified || false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        isActive: true
      };
      
      // Save user to Firestore
      await saveUserToFirestore(userData, accountType);
      
      // Create auth token
      const authUserData = {
        id: googleUser.uid,
        email: googleUser.email,
        displayName: googleUser.displayName || googleUser.email.split('@')[0],
        photoURL: googleUser.photoURL || '',
        accountType
      };
      
      // Set auth token and update context
      setAuthToken(authUserData);
      login(authUserData);
      
      // Close the modal
      setShowAccountTypeModal(false);
      setGoogleUser(null);
      
      // Redirect based on account type
      onNavigate(accountType === 'faculty' ? '/faculty-dashboard' : '/dashboard');
      
    } catch (error) {
      console.error('Error saving account type:', error);
      setError(error.message || 'Failed to save account type');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-container">
        <motion.div 
          className="auth-content"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          {/* Header */}
          <motion.div 
            className="auth-header"
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            <h1 className="auth-title">Welcome Back</h1>
            <p className="auth-subtitle">Please sign in to continue to your dashboard.</p>
          </motion.div>

          {/* Social Login Buttons */}
          <motion.div 
            className="social-login-section"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
          >
            <div className="social-login">
              <p>Or sign in with</p>
              <div className="social-buttons">
                <button 
                  type="button" 
                  className="social-btn google"
                  onClick={handleGoogleSignIn}
                  disabled={loading}
                >
                  {loading ? (
                    'Signing in...'
                  ) : (
                    <>
                      <i className="bi bi-google"></i> Google
                    </>
                  )}
                </button>
              </div>
              {error && <p className="error-message">{error}</p>}
            </div>
          </motion.div>

          {/* Separator */}
          <motion.div 
            className="separator"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.6 }}
          >
            <div className="separator-line"></div>
            <span className="separator-text">or continue with</span>
            <div className="separator-line"></div>
          </motion.div>

          {/* Email and Password Form */}
          <motion.form 
            className="auth-form"
            onSubmit={handleSubmit}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.8 }}
          >
            <div className="form-group">
              <label htmlFor="email" className="form-label">Email address</label>
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                className="form-input"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="password" className="form-label">Password</label>
              <input
                type="password"
                id="password"
                name="password"
                value={formData.password}
                onChange={handleInputChange}
                className="form-input"
                required
              />
            </div>

            <div className="form-options">
              <label className="checkbox-container">
                <input
                  type="checkbox"
                  name="rememberMe"
                  checked={formData.rememberMe}
                  onChange={handleInputChange}
                  className="checkbox-input"
                />
                <span className="checkbox-custom"></span>
                <span className="checkbox-label">Remember me</span>
              </label>

              <button className="forgot-password">Forgot your password?</button>
            </div>

            <motion.button 
              type="submit" 
              className="auth-submit-btn"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              Sign in
            </motion.button>
          </motion.form>

          {/* Footer */}
          <motion.div 
            className="auth-footer"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 1.0 }}
          >
            <p>Don't have an account? <button onClick={() => onNavigate('/signup')} className="auth-link">Sign up</button></p>
          </motion.div>
        </motion.div>
      </div>

      {/* Account Type Selection Modal */}
      <AccountTypeModal
        isOpen={showAccountTypeModal}
        onClose={() => setShowAccountTypeModal(false)}
        onSelect={handleAccountTypeSelect}
        loading={loading}
      />
    </div>
  );
};

export default SignIn;
