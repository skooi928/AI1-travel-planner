"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { authApi } from "@/services/api/authApi";
import { userApi } from "@/services/api/userApi";
import {
  createDemoProfile,
  createDemoToken,
  DEMO_AUTH_ENABLED,
  isDemoToken,
} from "@/lib/demo-auth";
import {
  onTokenChange,
  readToken,
  toApiError,
  writeToken,
} from "@/services/api/client";
import type {
  LoginCredentials,
  RegisterPayload,
  UserProfile,
} from "@/types/travel";

interface AuthContextValue {
  token: string | null;
  profile: UserProfile | null;
  /** true until the stored session has been checked. */
  booting: boolean;
  signIn: (credentials: LoginCredentials) => Promise<void>;
  signUp: (payload: RegisterPayload) => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  setProfile: (profile: UserProfile) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [booting, setBooting] = useState(true);

  const loadProfile = useCallback(async () => {
    if (isDemoToken(readToken())) {
      if (DEMO_AUTH_ENABLED) setProfile(createDemoProfile());
      else {
        writeToken(null);
        setToken(null);
        setProfile(null);
      }
      return;
    }

    try {
      const next = await userApi.getProfile();
      setProfile(next);
    } catch (error) {
      const apiError = toApiError(error);
      if (apiError.isAuthError) {
        writeToken(null);
        setToken(null);
        setProfile(null);
      }
      // A down backend keeps the token so the UI can retry once it is up.
    }
  }, []);

  useEffect(() => {
    const stored = readToken();
    setToken(stored);

    const unsubscribe = onTokenChange((next) => {
      setToken(next);
      if (!next) setProfile(null);
      else if (isDemoToken(next) && DEMO_AUTH_ENABLED) {
        setProfile(createDemoProfile());
      } else if (isDemoToken(next)) {
        writeToken(null);
      }
    });

    if (!stored) {
      setBooting(false);
      return unsubscribe;
    }
    if (isDemoToken(stored)) {
      if (DEMO_AUTH_ENABLED) setProfile(createDemoProfile());
      else writeToken(null);
      setBooting(false);
      return unsubscribe;
    }
    void loadProfile().finally(() => setBooting(false));
    return unsubscribe;
  }, [loadProfile]);

  const signIn = useCallback(
    async (credentials: LoginCredentials) => {
      if (DEMO_AUTH_ENABLED) {
        const demoToken = createDemoToken();
        writeToken(demoToken);
        setToken(demoToken);
        setProfile(createDemoProfile());
        return;
      }

      const response = await authApi.login(credentials);
      setToken(response.access_token);
      if (response.user) setProfile(response.user);
      else await loadProfile();
    },
    [loadProfile],
  );

  const signUp = useCallback(
    async (payload: RegisterPayload) => {
      const response = await authApi.register(payload);
      setToken(response.access_token);
      if (response.user) setProfile(response.user);
      else await loadProfile();
    },
    [loadProfile],
  );

  const signOut = useCallback(async () => {
    if (isDemoToken(token)) {
      writeToken(null);
      setToken(null);
      setProfile(null);
      return;
    }

    try {
      await authApi.logout();
    } finally {
      setToken(null);
      setProfile(null);
    }
  }, [token]);

  const value = useMemo<AuthContextValue>(
    () => ({
      token,
      profile,
      booting,
      signIn,
      signUp,
      signOut,
      refreshProfile: loadProfile,
      setProfile,
    }),
    [token, profile, booting, signIn, signUp, signOut, loadProfile],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside <AuthProvider>");
  return context;
}
