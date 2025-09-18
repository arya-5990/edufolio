// Utility functions for authentication

export const setAuthToken = (userData) => {
  try {
    // Create a simple token object with user data
    const tokenData = {
      userId: userData.uid || userData.id,
      email: userData.email,
      firstName: userData.firstName,
      lastName: userData.lastName,
      accountType: userData.accountType || 'student',
      timestamp: new Date().getTime()
    };
    
    // Store the token in localStorage
    localStorage.setItem('authToken', JSON.stringify(tokenData));
    return true;
  } catch (error) {
    console.error('Error setting auth token:', error);
    return false;
  }
};

export const getAuthToken = () => {
  try {
    const token = localStorage.getItem('authToken');
    if (!token) return null;
    
    const tokenData = JSON.parse(token);
    
    // Check if token is expired (24 hours)
    const TWENTY_FOUR_HOURS = 24 * 60 * 60 * 1000; // 24 hours in milliseconds
    const tokenAge = new Date().getTime() - tokenData.timestamp;
    
    if (tokenAge > TWENTY_FOUR_HOURS) {
      removeAuthToken();
      return null;
    }
    
    return tokenData;
  } catch (error) {
    console.error('Error getting auth token:', error);
    return null;
  }
};

export const removeAuthToken = () => {
  try {
    localStorage.removeItem('authToken');
    return true;
  } catch (error) {
    console.error('Error removing auth token:', error);
    return false;
  }
};

export const isAuthenticated = () => {
  return !!getAuthToken();
};
