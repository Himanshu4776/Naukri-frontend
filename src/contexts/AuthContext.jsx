import React, { createContext, useContext, useEffect, useState } from 'react';
import { useAuth } from '@clerk/clerk-react';

const AuthContext = createContext({ token: null, setToken: () => {}, getFreshToken: async () => null });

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
        const freshToken = await getToken({ skipCache: true, template: 'Joga-Bonito' });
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
    <AuthContext.Provider
      value={{
        token,
        setToken,
        getFreshToken: async (options = {}) => {
          try {
            return await getToken({ skipCache: true, template: 'Joga-Bonito', ...options });
          } catch (err) {
            console.error('Failed to refresh token on demand', err);
            return null;
          }
        },
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuthToken = () => useContext(AuthContext);
