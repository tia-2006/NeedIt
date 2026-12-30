import { useCallback, useEffect, useMemo, useState } from 'react';
import api, { TOKEN_STORAGE_KEY } from './api.js';
import { AuthContext } from './authContext.js';

const USER_STORAGE_KEY = 'needit-user';

function readStoredUser() {
  try {
    const storedUser = window.localStorage.getItem(USER_STORAGE_KEY);
    return storedUser ? JSON.parse(storedUser) : null;
  } catch {
    return null;
  }
}

function isExpiredToken(token) {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const decoded = JSON.parse(window.atob(payload));
    return typeof decoded.exp !== 'number' || decoded.exp * 1000 <= Date.now();
  } catch {
    return true;
  }
}

function clearStoredAuth() {
  window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  window.localStorage.removeItem(USER_STORAGE_KEY);
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => {
    const storedToken = window.localStorage.getItem(TOKEN_STORAGE_KEY);
    const storedUser = readStoredUser();
    if (!storedToken || !storedUser || isExpiredToken(storedToken)) {
      clearStoredAuth();
      return null;
    }
    return storedToken;
  });
  const [user, setUser] = useState(() => {
    if (!window.localStorage.getItem(TOKEN_STORAGE_KEY)) {
      return null;
    }
    return readStoredUser();
  });

  const logout = useCallback(() => {
    clearStoredAuth();
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    window.addEventListener('needit:unauthorized', logout);
    return () => window.removeEventListener('needit:unauthorized', logout);
  }, [logout]);

  const login = useCallback(async (credentials) => {
    const response = await api.post('/auth/login', credentials);
    const { token: receivedToken, user: receivedUser } = response.data;
    if (!receivedToken || !receivedUser) {
      throw new Error('The server returned an incomplete login response.');
    }
    window.localStorage.setItem(TOKEN_STORAGE_KEY, receivedToken);
    window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(receivedUser));
    setToken(receivedToken);
    setUser(receivedUser);
    return receivedUser;
  }, []);

  const register = useCallback(async (details) => {
    const response = await api.post('/auth/register', details);
    return response.data;
  }, []);

  const updateUser = useCallback((profile) => {
    if (!profile || typeof profile.id !== 'string' || !profile.name) {
      throw new Error('A valid user profile is required.');
    }

    const storedUser = readStoredUser() || {};
    const updatedUser = {
      ...storedUser,
      id: profile.id,
      name: profile.name,
      email: profile.email || storedUser.email || '',
      phone: profile.phone || '',
      location: profile.location || '',
      profileImage: profile.profileImage || '',
      createdAt: profile.createdAt || storedUser.createdAt || '',
    };
    window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(updatedUser));
    setUser(updatedUser);
    return updatedUser;
  }, []);

  const value = useMemo(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(token && user),
      login,
      register,
      updateUser,
      logout,
    }),
    [user, token, login, register, updateUser, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

