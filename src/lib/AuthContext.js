// src/lib/AuthContext.js
import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { db } from './firebase';
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';

const AuthContext = createContext(null);

const DEFAULT_USERNAME = 'matrixbl';
const CREDENTIALS_DOC  = 'settings/credentials';
const SESSION_KEY       = 'mbl_auth';
const SESSION_VER_KEY   = 'mbl_session_ver';
const CHECK_INTERVAL_MS = 60 * 1000; // check every 60 seconds

export function AuthProvider({ children }) {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [loading, setLoading]       = useState(true);
  const intervalRef = useRef(null);

  // ── Check session version against Firestore ──────────────────────────────
  const checkSessionValid = async () => {
    try {
      const snap = await getDoc(doc(db, 'settings', 'credentials'));
      if (!snap.exists()) return true; // no doc yet — allow
      const serverVer  = snap.data().sessionVersion ?? 1;
      const clientVer  = parseInt(sessionStorage.getItem(SESSION_VER_KEY) || '1', 10);
      if (clientVer < serverVer) {
        // Server version is higher — force logout
        clearInterval(intervalRef.current);
        sessionStorage.removeItem(SESSION_KEY);
        sessionStorage.removeItem(SESSION_VER_KEY);
        setIsLoggedIn(false);
        return false;
      }
      return true;
    } catch {
      return true; // on network error, don't kick out
    }
  };

  // ── On mount — restore session and start polling ─────────────────────────
  useEffect(() => {
    const session = sessionStorage.getItem(SESSION_KEY);
    if (session === 'true') {
      // Validate immediately before restoring
      checkSessionValid().then(valid => {
        if (valid) setIsLoggedIn(true);
        setLoading(false);
      });
    } else {
      setLoading(false);
    }
  }, []); // eslint-disable-line

  // ── Poll while logged in ─────────────────────────────────────────────────
  useEffect(() => {
    if (isLoggedIn) {
      intervalRef.current = setInterval(checkSessionValid, CHECK_INTERVAL_MS);
    }
    return () => clearInterval(intervalRef.current);
  }, [isLoggedIn]); // eslint-disable-line

  // ── Login ────────────────────────────────────────────────────────────────
  const login = async (username, password) => {
    if (username.toLowerCase() !== DEFAULT_USERNAME) {
      return { success: false, error: 'Invalid username' };
    }
    try {
      const credRef  = doc(db, 'settings', 'credentials');
      const credSnap = await getDoc(credRef);
      let stored = 'MatrixBL@2024';
      let serverVer = 1;

      if (credSnap.exists()) {
        stored    = credSnap.data().password;
        serverVer = credSnap.data().sessionVersion ?? 1;
      } else {
        await setDoc(credRef, { password: stored, sessionVersion: 1 });
      }

      if (password === stored) {
        sessionStorage.setItem(SESSION_KEY,     'true');
        sessionStorage.setItem(SESSION_VER_KEY, String(serverVer));
        setIsLoggedIn(true);
        return { success: true };
      }
      return { success: false, error: 'Invalid password' };
    } catch {
      return { success: false, error: 'Connection error. Please try again.' };
    }
  };

  // ── Logout ───────────────────────────────────────────────────────────────
  const logout = () => {
    clearInterval(intervalRef.current);
    sessionStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_VER_KEY);
    setIsLoggedIn(false);
  };

  // ── Change password (also bumps session version → forces all others out) ─
  const changePassword = async (currentPassword, newPassword) => {
    try {
      const credRef  = doc(db, 'settings', 'credentials');
      const credSnap = await getDoc(credRef);
      let stored = 'MatrixBL@2024';
      if (credSnap.exists()) stored = credSnap.data().password;
      if (currentPassword !== stored) {
        return { success: false, error: 'Current password is incorrect' };
      }
      const currentVer = credSnap.data()?.sessionVersion ?? 1;
      const newVer = currentVer + 1;
      // Save new password + bump session version
      await setDoc(credRef, { password: newPassword, sessionVersion: newVer });
      // Update own session so we don't get kicked out
      sessionStorage.setItem(SESSION_VER_KEY, String(newVer));
      return { success: true };
    } catch {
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
