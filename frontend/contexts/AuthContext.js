import { createContext, useContext, useState, useEffect } from 'react';
import { authAPI } from '../lib/api';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState({
    id: 1,
    username: 'admin',
    role: 'admin'
  }); // Default user for development
  const [loading, setLoading] = useState(false); // No loading for development

  useEffect(() => {
    // Skip authentication for development
    setLoading(false);
  }, []);

  const login = async (credentials) => {
    // Skip actual login for development - always return success
    return { success: true };
  };

  const logout = () => {
    // Keep user logged in for development
    // setUser(null);
  };

  const value = {
    user,
    login,
    logout,
    loading,
    isAuthenticated: !!user,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
