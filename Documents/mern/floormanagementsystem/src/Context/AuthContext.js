import { createContext, useContext, useEffect, useState } from "react";
import { auth } from "../firebase/firebase";
import { onAuthStateChanged, signOut } from "firebase/auth";

const AuthContext = createContext();
const SESSION_TIMEOUT = 120 * 60 * 1000; // 120 minutes

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  let timeoutId;

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        startSessionTimer();
      } else {
        stopSessionTimer();
      }
    });

    return () => {
      unsubscribe();
      stopSessionTimer();
    };
  }, []);

  const startSessionTimer = () => {
    resetSessionTimer();
    window.addEventListener("mousemove", resetSessionTimer);
    window.addEventListener("keydown", resetSessionTimer);
  };

  const stopSessionTimer = () => {
    clearTimeout(timeoutId);
    window.removeEventListener("mousemove", resetSessionTimer);
    window.removeEventListener("keydown", resetSessionTimer);
  };

  const resetSessionTimer = () => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => {
      handleLogout();
    }, SESSION_TIMEOUT);
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      console.log("User logged out due to inactivity.");
    } catch (error) {
      console.error("Sign out error:", error);
    }
  };

  return (
    <AuthContext.Provider value={{ user, logout: handleLogout }}>
      {children}
    </AuthContext.Provider>
  );
};
