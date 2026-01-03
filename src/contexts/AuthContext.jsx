import React, { createContext, useContext, useEffect, useState } from 'react';
import { useAuth } from '@clerk/clerk-react';

const AuthContext = createContext({ token: null, setToken: () => {} });

export function AuthProvider({ children }) {
  const [token, setToken] = useState(null);
  const { getToken, isSignedIn, sessionId } = useAuth();

  useEffect(() => {
    let active = true;

    async function refreshToken() {
      if (!isSignedIn) {
        if (active) setToken(null);
        return;
      }

      try {
        const freshToken = await getToken({ skipCache: true });
        if (active) setToken(freshToken ?? null);
      } catch (err) {
        console.error('Failed to load token', err);
        if (active) setToken(null);
      }
    }

    refreshToken();

    return () => {
      active = false;
    };
  }, [getToken, isSignedIn, sessionId]);

  return (
    <AuthContext.Provider value={{ token, setToken }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuthToken = () => useContext(AuthContext);
