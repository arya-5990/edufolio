import { 
  signInWithPopup, 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword,
  signOut as firebaseSignOut
} from 'firebase/auth';
import { auth, db, googleProvider } from './config';
import { doc, setDoc, getDoc, serverTimestamp } from 'firebase/firestore';

export const signInWithGoogle = async (setShowAccountTypeModal) => {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    
    const user = result.user;
    
    // Get user document from Firestore
    const userDoc = await getDoc(doc(db, 'users', user.uid));
    
    if (!userDoc.exists()) {
      // New user, show account type selection
      setShowAccountTypeModal(true);
      
      // Return user data for account type selection
      return {
        user: {
          uid: user.uid,
          email: user.email,
          displayName: user.displayName || '',
          photoURL: user.photoURL || '',
          emailVerified: user.emailVerified,
          isNewUser: true
        }
      };
    }
    
    // Existing user, return user data
    return {
      user: {
        ...userDoc.data(),
        uid: user.uid
      }
    };
  } catch (error) {
    console.error('Error signing in with Google:', error);
    
    // Handle specific Firebase Auth errors
    if (error.code === 'auth/popup-closed-by-user') {
      throw new Error('Sign in was cancelled');
    } else if (error.code === 'auth/network-request-failed') {
      throw new Error('Network error. Please check your internet connection.');
    } else if (error.code === 'auth/popup-blocked') {
      throw new Error('Popup was blocked. Please allow popups for this site.');
    } else {
      throw new Error(error.message || 'Failed to sign in with Google');
    }
  }
};

export const saveUserToFirestore = async (userData, accountType) => {
  try {
    const userRef = doc(db, 'users', userData.uid);
    
    // Save user data to Firestore
    await setDoc(userRef, {
      uid: userData.uid,
      email: userData.email,
      displayName: userData.displayName || userData.email.split('@')[0],
      photoURL: userData.photoURL || '',
      accountType: accountType,
      emailVerified: userData.emailVerified || false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      isActive: true
    }, { merge: true });

    // Get the saved user data
    const savedUserDoc = await getDoc(userRef);
    
    if (!savedUserDoc.exists()) {
      throw new Error('Failed to save user data');
    }
    
    return {
      id: savedUserDoc.id,
      ...savedUserDoc.data()
    };
  } catch (error) {
    console.error('Error saving user to Firestore:', error);
    
    // Handle specific errors
    if (error.code === 'permission-denied') {
      throw new Error('You do not have permission to perform this action.');
    } else if (error.code === 'unavailable') {
      throw new Error('Service is currently unavailable. Please try again later.');
    } else if (error.message.includes('Network Error') || error.code === 'auth/network-request-failed') {
      throw new Error('Network error. Please check your internet connection and try again.');
    }
    
    throw new Error(error.message || 'Failed to save user data');
  }
};

// Sign out function
export const signOut = async () => {
  try {
    await firebaseSignOut(auth);
    return { success: true };
  } catch (error) {
    console.error('Error signing out:', error);
    throw error;
  }
};
