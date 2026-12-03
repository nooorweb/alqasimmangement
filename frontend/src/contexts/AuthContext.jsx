import { createContext, useContext, useState, useEffect } from 'react';
import { authAPI, DEMO_MODE } from '../lib/api';

const tokenKey = DEMO_MODE ? 'demo-token' : 'token';
const userKey = DEMO_MODE ? 'demo-user' : 'user';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(DEMO_MODE ? { username: 'Demo Admin', role: 'admin' } : null);
  const [loading, setLoading] = useState(!DEMO_MODE);

  useEffect(() => {
    if (DEMO_MODE) return;

    const token = localStorage.getItem(tokenKey);
    const userData = localStorage.getItem(userKey);
    
    if (token && userData) {
      setUser(JSON.parse(userData));
      // Verify token with backend
      authAPI.verify()
        .then(() => {
          setLoading(false);
        })
        .catch(() => {
          localStorage.removeItem(tokenKey);
          localStorage.removeItem(userKey);
          setUser(null);
          setLoading(false);
        });
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (credentials) => {
    try {
      const response = await authAPI.login(credentials);
      const { token, user: userData } = response.data;
      
      localStorage.setItem(tokenKey, token);
      localStorage.setItem(userKey, JSON.stringify(userData));
      setUser(userData);
      
      return { success: true };
    } catch (error) {
      return { 
        success: false, 
        message: error.response?.data?.message || 'Login failed' 
      };
    }
  };

  const signup = async (payload) => {
    try {
      const response = await authAPI.signup(payload);
      const { token, user: userData } = response.data;

      localStorage.setItem(tokenKey, token);
      localStorage.setItem(userKey, JSON.stringify(userData));
      setUser(userData);

      return { success: true };
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'Signup failed'
      };
    }
  };

  const logout = () => {
    localStorage.removeItem(tokenKey);
    localStorage.removeItem(userKey);
    setUser(null);
  };

  const value = {
    user,
    login,
    signup,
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
