import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  fetchCurrentUserContext,
  signInWithEmailPassword,
  signOutAccount,
  verifyServerArtistAdmin,
} from '@atelier/supabase-client';
import { adminSupabase } from '../lib/supabase';

interface AdminAuthState {
  userId: string | null;
  email: string | null;
  displayName: string | null;
  isAuthorizedArtist: boolean;
  isLoading: boolean;
  accessDeniedReason: string | null;
  signInArtist: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AdminAuthContext = createContext<AdminAuthState>({
  userId: null,
  email: null,
  displayName: null,
  isAuthorizedArtist: false,
  isLoading: false,
  accessDeniedReason: null,
  signInArtist: async () => {},
  signOut: async () => {},
});

export const AdminAuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [userId, setUserId] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState<string | null>(null);
  const [isAuthorizedArtist, setIsAuthorizedArtist] = useState(false);
  const [isLoading, setIsLoading] = useState<boolean>(Boolean(adminSupabase));
  const [accessDeniedReason, setAccessDeniedReason] = useState<string | null>(null);

  const evaluateSession = useCallback(async () => {
    if (!adminSupabase) {
      setIsLoading(false);
      return;
    }

    try {
      const ctx = await fetchCurrentUserContext(adminSupabase);
      if (!ctx) {
        setUserId(null);
        setEmail(null);
        setDisplayName(null);
        setIsAuthorizedArtist(false);
        setIsLoading(false);
        return;
      }

      const isAdmin = await verifyServerArtistAdmin(adminSupabase);
      if (!isAdmin) {
        await signOutAccount(adminSupabase);
        setUserId(null);
        setEmail(null);
        setDisplayName(null);
        setIsAuthorizedArtist(false);
        setAccessDeniedReason(
          'Access restricted: This workspace is reserved exclusively for the authorized Atelier Noire Studio artist account.',
        );
      } else {
        setAccessDeniedReason(null);
        setUserId(ctx.userId);
        setEmail(ctx.email);
        setDisplayName(ctx.profile?.display_name ?? 'Studio Artist');
        setIsAuthorizedArtist(true);
      }
    } catch {
      setUserId(null);
      setIsAuthorizedArtist(false);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!adminSupabase) {
      setIsLoading(false);
      return;
    }
    void evaluateSession();
    const {
      data: { subscription },
    } = adminSupabase.auth.onAuthStateChange(() => {
      void evaluateSession();
    });
    return () => subscription.unsubscribe();
  }, [evaluateSession]);

  const signInArtist = useCallback(
    async (artistEmail: string, password: string) => {
      if (!adminSupabase) {
        throw new Error('Studio connection settings are not configured.');
      }
      setAccessDeniedReason(null);
      await signInWithEmailPassword(adminSupabase, artistEmail, password);
      const isAdmin = await verifyServerArtistAdmin(adminSupabase);
      if (!isAdmin) {
        await signOutAccount(adminSupabase);
        throw new Error(
          'This account does not hold studio management privileges. Customer accounts cannot enter the artist workspace.',
        );
      }
      await evaluateSession();
    },
    [evaluateSession],
  );

  const signOut = useCallback(async () => {
    if (!adminSupabase) return;
    await signOutAccount(adminSupabase);
    setUserId(null);
    setEmail(null);
    setDisplayName(null);
    setIsAuthorizedArtist(false);
  }, []);

  return (
    <AdminAuthContext.Provider
      value={{
        userId,
        email,
        displayName,
        isAuthorizedArtist,
        isLoading,
        accessDeniedReason,
        signInArtist,
        signOut,
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
};

export function useAdminAuth(): AdminAuthState {
  return useContext(AdminAuthContext);
}
