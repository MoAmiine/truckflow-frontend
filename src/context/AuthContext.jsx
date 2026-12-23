import { createContext, useContext, useState, useCallback, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../shared/api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children, initialSession = null }) {
  const [session, setSession] = useState(initialSession);
  const [isSwitchingAccount, setIsSwitchingAccount] = useState(false);
  const queryClient = useQueryClient();
  const activeSessionSeqRef = useRef(0);

  const scope = session
    ? `${session.role}:${session.id || session._id || session.email || 'user'}`
    : null;

  const clearPrivateCache = useCallback(async () => {
    await queryClient.cancelQueries({ queryKey: ['private'] });
    queryClient.removeQueries({ queryKey: ['private'] });
  }, [queryClient]);

  const login = useCallback(
    async (result) => {
      const nextSession = result?.data || result;
      activeSessionSeqRef.current += 1;
      setIsSwitchingAccount(true);
      setSession(null);
      await clearPrivateCache();
      setSession(nextSession);
      setIsSwitchingAccount(false);
    },
    [clearPrivateCache]
  );

  const logout = useCallback(async () => {
    const token = session?.accessToken;
    activeSessionSeqRef.current += 1;
    setIsSwitchingAccount(true);
    setSession(null);
    await clearPrivateCache();
    setIsSwitchingAccount(false);

    if (token) {
      try {
        await apiClient('/auth/logout', { method: 'POST', token });
      } catch (error) {
        console.error('Erreur lors du logout:', error.message);
      }
    }
  }, [session?.accessToken, clearPrivateCache]);

  const isSessionActive = useCallback(
    (seq) => activeSessionSeqRef.current === seq,
    []
  );

  return (
    <AuthContext.Provider
      value={{
        session,
        scope,
        isSwitchingAccount,
        sessionSeq: activeSessionSeqRef.current,
        isSessionActive,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth doit être utilisé à l'intérieur de AuthProvider");
  }
  return context;
}
