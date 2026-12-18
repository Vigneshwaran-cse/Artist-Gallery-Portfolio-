import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { Profile, UserRoleType } from '@atelier/shared-types';
import {
  fetchCurrentUserContext,
  signOutAccount,
  subscribeToCatalogChanges,
} from '@atelier/supabase-client';
import { studioSupabase } from '../lib/supabase';

interface StudioAuthState {
  userId: string | null;
  email: string | null;
  profile: Profile | null;
  role: UserRoleType | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  refreshAuth: () => Promise<void>;
  signOut: () => Promise<void>;
}

const StudioAuthContext = createContext<StudioAuthState>({
  userId: null,
  email: null,
  profile: null,
  role: null,
  isLoading: false,
  isAuthenticated: false,
  refreshAuth: async () => {},
  signOut: async () => {},
});

export const StudioAuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const queryClient = useQueryClient();
  const [userId, setUserId] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [role, setRole] = useState<UserRoleType | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(Boolean(studioSupabase));

  const refreshAuth = useCallback(async () => {
    if (!studioSupabase) {
      setIsLoading(false);
      return;
    }
    try {
      const ctx = await fetchCurrentUserContext(studioSupabase);
      if (ctx) {
        setUserId(ctx.userId);
        setEmail(ctx.email);
        setProfile(ctx.profile);
        setRole(ctx.role);
      } else {
        setUserId(null);
        setEmail(null);
        setProfile(null);
        setRole(null);
      }
    } catch {
      setUserId(null);
      setEmail(null);
      setProfile(null);
      setRole(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!studioSupabase) {
      setIsLoading(false);
      return;
    }

    void refreshAuth();

    const {
      data: { subscription },
    } = studioSupabase.auth.onAuthStateChange(() => {
      void refreshAuth();
    });

    const unsubscribeCatalog = subscribeToCatalogChanges(studioSupabase, () => {
      void queryClient.invalidateQueries({ queryKey: ['homepage-artworks'] });
      void queryClient.invalidateQueries({ queryKey: ['published-artworks'] });
      void queryClient.invalidateQueries({ queryKey: ['artwork-detail'] });
      void queryClient.invalidateQueries({ queryKey: ['active-categories'] });
      void queryClient.invalidateQueries({ queryKey: ['studio-copy'] });
    });

    return () => {
      subscription.unsubscribe();
      unsubscribeCatalog();
    };
  }, [queryClient, refreshAuth]);

  const signOut = useCallback(async () => {
    if (!studioSupabase) return;
    await signOutAccount(studioSupabase);
    setUserId(null);
    setEmail(null);
    setProfile(null);
    setRole(null);
    void queryClient.invalidateQueries({ queryKey: ['my-order-requests'] });
    void queryClient.invalidateQueries({ queryKey: ['my-commission-requests'] });
  }, [queryClient]);

  return (
    <StudioAuthContext.Provider
      value={{
        userId,
        email,
        profile,
        role,
        isLoading,
        isAuthenticated: Boolean(userId),
        refreshAuth,
        signOut,
      }}
    >
      {children}
    </StudioAuthContext.Provider>
  );
};

export function useStudioAuth(): StudioAuthState {
  return useContext(StudioAuthContext);
}
