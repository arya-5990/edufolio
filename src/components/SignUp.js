import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { collection, addDoc, doc, updateDoc, serverTimestamp, getDoc } from 'firebase/firestore';
import { db, auth } from '../firebase/config';
import { setAuthToken } from '../utils/auth';
import { useAuth } from '../contexts/AuthContext';
import { signInWithGoogle, saveUserToFirestore } from '../firebase/authService';
import AccountTypeModal from './AccountTypeModal';
import './AuthPages.css';

const SignUp = ({ onNavigate }) => {
  const { login } = useAuth();
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: ''
  });
  const [showAccountTypeModal, setShowAccountTypeModal] = useState(false);
  const [googleUser, setGoogleUser] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [lastCreatedUserId, setLastCreatedUserId] = useState(null);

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
      // Basic form validation
      if (!formData.firstName || !formData.lastName || !formData.email || !formData.password) {
        throw new Error('Please fill in all fields');
      }
      
      if (formData.password.length < 6) {
        throw new Error('Password should be at least 6 characters long');
      }
      
      // Prepare user data for Firestore
      const userData = {
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        email: formData.email.trim().toLowerCase(),
        password: formData.password, // In a real app, you should hash this password
        accountType: 'pending', // Will be updated when user selects account type
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        isActive: true
      };
      
      // Save user data to Firestore
      const docRef = await addDoc(collection(db, 'users'), userData);
      
      // Store the document ID for later use
      setLastCreatedUserId(docRef.id);
      
      // Create user data for auth token
      const authUserData = {
        id: docRef.id,
        email: userData.email,
        firstName: userData.firstName,
        lastName: userData.lastName,
        accountType: userData.accountType
      };
      
      // Set auth token in localStorage
      setAuthToken(authUserData);
      
      // Update auth context
      login(authUserData);
      
      // Log success
      console.log('User registered successfully with ID: ', docRef.id);
      
      // Show success message
      alert('Registration successful! Please select your account type.');
      
      // Reset form
      setFormData({
        firstName: '',
        lastName: '',
        email: '',
        password: ''
      });
      
      // Show account type selection modal
      setShowAccountTypeModal(true);
      
    } catch (error) {
      console.error('Error during registration:', error);
      alert(`Registration failed: ${error.message}`);
    }
  };

  const handleGoogleSignUp = async () => {
    try {
      setLoading(true);
      setError('');
      const result = await signInWithGoogle(setShowAccountTypeModal);
      
      if (result.user.isNewUser) {
        // Store the Google user data to use after account type selection
        setGoogleUser(result.user);
      } else {
        // Existing user, log them in
        const authUserData = {
          id: result.user.uid,
          email: result.user.email,
          firstName: result.user.displayName?.split(' ')[0] || 'User',
          lastName: result.user.displayName?.split(' ').slice(1).join(' '),
          accountType: result.user.accountType || 'student',
          photoURL: result.user.photoURL || ''
        };
        
        // Set auth token and update context
        setAuthToken(authUserData);
        login(authUserData);
        
        // Redirect based on account type
        onNavigate(authUserData.accountType === 'faculty' ? '/faculty-dashboard' : '/dashboard');
      }
    } catch (error) {
      console.error('Google Sign-Up Error:', error);
      setError(error.message || 'Failed to sign up with Google');
    } finally {
      setLoading(false);
    }
  };
  
  const handleAccountTypeSelect = async (accountType) => {
    try {
      setLoading(true);
      setError('');
      
      if (googleUser) {
        // Handle Google sign-up flow
        const userData = await saveUserToFirestore(googleUser, accountType);
        
        const authUserData = {
          id: userData.id,
          email: userData.email,
          firstName: userData.displayName?.split(' ')[0] || 'User',
          lastName: userData.displayName?.split(' ').slice(1).join(' '),
          accountType: accountType,
          photoURL: userData.photoURL || ''
        };
        
        setAuthToken(authUserData);
        login(authUserData);
        setShowAccountTypeModal(false);
        onNavigate(accountType === 'faculty' ? '/faculty-dashboard' : '/dashboard');
      } else if (lastCreatedUserId) {
        // Handle email/password sign-up flow
        const userRef = doc(db, 'users', lastCreatedUserId);
        await updateDoc(userRef, {
          accountType: accountType,
          updatedAt: serverTimestamp()
        });
        
        // Get updated user data
        const userDoc = await getDoc(userRef);
        const userData = userDoc.data();
        
        const authUserData = {
          id: userDoc.id,
          email: userData.email,
          firstName: userData.firstName,
          lastName: userData.lastName,
          accountType: accountType
        };
        
        setAuthToken(authUserData);
        login(authUserData);
        setShowAccountTypeModal(false);
        onNavigate(accountType === 'faculty' ? '/faculty-dashboard' : '/dashboard');
      } else {
        throw new Error('No user data available');
      }
    } catch (error) {
      console.error('Error saving account type:', error);
      setError(error.message || 'Failed to complete sign up');
    } finally {
      setLoading(false);
    }
  };

  const handleCloseAccountTypeModal = () => {
    setShowAccountTypeModal(false);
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
            <h1 className="auth-title">Create Your Account</h1>
            <p className="auth-subtitle">Join our community to manage your education.</p>
          </motion.div>

          {/* Social Sign Up Buttons */}
          <motion.div 
            className="social-login-section"
          >
            <div className="social-login">
              <p>Or sign up with</p>
              <div className="social-buttons">
                <button 
                  type="button" 
                  className="social-btn google"
                  onClick={handleGoogleSignUp}
                  disabled={loading}
                >
                  {loading ? (
                    'Signing up...'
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
            <span className="separator-text">or fill in your details</span>
            <div className="separator-line"></div>
          </motion.div>

          {/* Registration Form */}
          <motion.form 
            className="auth-form"
            onSubmit={handleSubmit}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.8 }}
          >
            {/* Name Fields */}
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="firstName" className="form-label">First name</label>
                <input
                  type="text"
                  id="firstName"
                  name="firstName"
                  value={formData.firstName}
                  onChange={handleInputChange}
                  className="form-input"
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="lastName" className="form-label">Last name</label>
                <input
                  type="text"
                  id="lastName"
                  name="lastName"
                  value={formData.lastName}
                  onChange={handleInputChange}
                  className="form-input"
                  required
                />
              </div>
            </div>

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

            <motion.button 
              type="submit" 
              className="auth-submit-btn"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              Sign up
            </motion.button>
          </motion.form>

          {/* Footer */}
          <motion.div 
            className="auth-footer"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 1.0 }}
          >
            <p>Already have an account? <button onClick={() => onNavigate('/signin')} className="auth-link">Sign in</button></p>
          </motion.div>
        </motion.div>
      </div>

      {showAccountTypeModal && (
        <AccountTypeModal 
          onSelect={handleAccountTypeSelect}
          loading={loading}
          onClose={handleCloseAccountTypeModal}
        />
      )}
    </div>
  );
};

export default SignUp;
