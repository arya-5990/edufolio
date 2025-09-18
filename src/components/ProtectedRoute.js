import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const ProtectedRoute = ({ children, requiredRole = null }) => {
  const { currentUser, loading } = useAuth();

  if (loading) {
    return <div>Loading...</div>; // Or a loading spinner
  }

  if (!currentUser) {
    // Redirect to login if not authenticated
    return <Navigate to="/signin" replace />;
  }

  // Check if user has the required role if specified
  if (requiredRole && currentUser.accountType !== requiredRole) {
    // Redirect to unauthorized or home page
    return <Navigate to="/" replace />;
  }

  return children;
};

export default ProtectedRoute;
