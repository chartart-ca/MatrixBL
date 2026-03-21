// src/lib/AuthContext.js
import React, { createContext, useContext, useState, useEffect } from 'react';
import { db } from './firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';

const AuthContext = createContext(null);

const DEFAULT_USERNAME = 'matrixbl';
const CREDENTIALS_DOC = 'settings/credentials';

export function AuthProvider({ children }) {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const session = sessionStorage.getItem('mbl_auth');
    if (session === 'true') setIsLoggedIn(true);
    setLoading(false);
  }, []);

  const login = async (username, password) => {
    if (username.toLowerCase() !== DEFAULT_USERNAME) {
      return { success: false, error: 'Invalid username' };
    }
    try {
      const credRef = doc(db, 'settings', 'credentials');
      const credSnap = await getDoc(credRef);
      let storedPassword = 'MatrixBL@2024'; // default password
      if (credSnap.exists()) {
        storedPassword = credSnap.data().password;
      } else {
        // Initialize with default password
        await setDoc(credRef, { password: storedPassword });
      }
      if (password === storedPassword) {
        sessionStorage.setItem('mbl_auth', 'true');
        setIsLoggedIn(true);
        return { success: true };
      }
      return { success: false, error: 'Invalid password' };
    } catch (err) {
      return { success: false, error: 'Connection error. Please try again.' };
    }
  };

  const logout = () => {
    sessionStorage.removeItem('mbl_auth');
    setIsLoggedIn(false);
  };

  const changePassword = async (currentPassword, newPassword) => {
    try {
      const credRef = doc(db, 'settings', 'credentials');
      const credSnap = await getDoc(credRef);
      let storedPassword = 'MatrixBL@2024';
      if (credSnap.exists()) storedPassword = credSnap.data().password;
      if (currentPassword !== storedPassword) {
        return { success: false, error: 'Current password is incorrect' };
      }
      await setDoc(credRef, { password: newPassword });
      return { success: true };
    } catch (err) {
      return { success: false, error: 'Failed to update password' };
    }
  };

  return (
    <AuthContext.Provider value={{ isLoggedIn, login, logout, changePassword, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
