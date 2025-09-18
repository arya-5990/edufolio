import { storage } from './config';
import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';

// Upload a file to Firebase Storage
export const uploadFile = async (file, path) => {
  try {
    const storageRef = ref(storage, `${path}/${file.name}`);
    const snapshot = await uploadBytes(storageRef, file);
    const downloadURL = await getDownloadURL(snapshot.ref);
    return { success: true, url: downloadURL, path: snapshot.ref.fullPath };
  } catch (error) {
    console.error('Error uploading file: ', error);
    return { success: false, error };
  }
};

// Get download URL for a file
export const getFileURL = async (filePath) => {
  try {
    const storageRef = ref(storage, filePath);
    const url = await getDownloadURL(storageRef);
    return { success: true, url };
  } catch (error) {
    console.error('Error getting file URL: ', error);
    return { success: false, error };
  }
};

// Delete a file from Firebase Storage
export const deleteFile = async (filePath) => {
  try {
    const storageRef = ref(storage, filePath);
    await deleteObject(storageRef);
    return { success: true };
  } catch (error) {
    console.error('Error deleting file: ', error);
    return { success: false, error };
  }
};

// Upload multiple files
export const uploadMultipleFiles = async (files, path) => {
  try {
    const uploadPromises = files.map(file => uploadFile(file, path));
    const results = await Promise.all(uploadPromises);
    return { success: true, results };
  } catch (error) {
    console.error('Error uploading multiple files: ', error);
    return { success: false, error };
  }
};
