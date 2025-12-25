import React, { createContext, useContext, useEffect, useState } from 'react';
import { useAuth } from '@clerk/clerk-react';

const AuthContext = createContext({ token: null, setToken: () => {} });

export function AuthProvider({ children }) {
  const [token, setToken] = useState(null);
  const { getToken } = useAuth();

  useEffect(() => {
    let mounted = true;

    async function load() {
      try {
        const t = await getToken();
        if (mounted) setToken(t);
      } catch (err) {
        console.error('Failed to load token', err);
      }
    }

    load();
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <AuthContext.Provider value={{ token, setToken }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuthToken = () => useContext(AuthContext);
