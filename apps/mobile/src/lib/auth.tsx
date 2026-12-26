import {
  confirmResetPassword,
  confirmSignUp,
  deleteUser,
  fetchUserAttributes,
  getCurrentUser,
  resendSignUpCode,
  resetPassword,
  signIn,
  signOut,
  signUp,
} from 'aws-amplify/auth';
import { Hub } from 'aws-amplify/utils';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { api } from './api';
import { applyPendingNews, rememberSignupNews } from './pending-news';
import { unregisterForPush } from './push';

type Status = 'loading' | 'signedOut' | 'signedIn';

interface Member {
  sub: string;
  email: string;
  name: string | null;
}

interface AuthContextValue {
  status: Status;
  member: Member | null;
  signIn: (email: string, password: string) => Promise<'done' | 'confirm'>;
  signUp: (input: { email: string; password: string; name: string; wantsNews: boolean }) => Promise<void>;
  /** Confirms the email; signs straight in when the password is still in memory from sign-up. Returns whether it did. */
  confirmSignUp: (email: string, code: string) => Promise<boolean>;
  resendCode: (email: string) => Promise<void>;
  forgotPassword: (email: string) => Promise<void>;
  resetPassword: (input: { email: string; code: string; password: string }) => Promise<void>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

async function loadMember(): Promise<Member | null> {
  try {
    const user = await getCurrentUser();
    const attrs = await fetchUserAttributes();
    return { sub: user.userId, email: attrs.email ?? '', name: attrs.name ?? null };
  } catch {
    return null;
  }
}

/** Sign-in state for the whole app, backed by the Jamii Cognito pool. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>('loading');
  const [member, setMember] = useState<Member | null>(null);
  // Held in memory only, between sign-up and email verification, so the member
  // isn't asked for their password twice. Never written to storage or the URL.
  const pendingSignUp = useRef<{ email: string; password: string } | null>(null);

  const refresh = useCallback(async () => {
    const current = await loadMember();
    setMember(current);
    setStatus(current ? 'signedIn' : 'signedOut');
  }, []);

  useEffect(() => {
    refresh();
    return Hub.listen('auth', ({ payload }) => {
      if (payload.event === 'signedIn' || payload.event === 'signedOut' || payload.event === 'tokenRefresh_failure') {
        refresh();
      }
    });
  }, [refresh]);

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      member,
      signIn: async (email, password) => {
        const result = await signIn({ username: email.trim().toLowerCase(), password });
        if (result.nextStep.signInStep === 'CONFIRM_SIGN_UP') return 'confirm';
        await applyPendingNews(email);
        await refresh();
        return 'done';
      },
      signUp: async ({ email, password, name, wantsNews }) => {
        await signUp({
          username: email.trim().toLowerCase(),
          password,
          options: { userAttributes: { email: email.trim().toLowerCase(), name: name.trim() } },
        });
        pendingSignUp.current = { email: email.trim().toLowerCase(), password };
        await rememberSignupNews(email, wantsNews);
      },
      confirmSignUp: async (email, code) => {
        const username = email.trim().toLowerCase();
        await confirmSignUp({ username, confirmationCode: code.trim() });
        const pending = pendingSignUp.current;
        pendingSignUp.current = null;
        if (pending?.email !== username) return false;
        await signIn({ username, password: pending.password });
        await applyPendingNews(email);
        await refresh();
        return true;
      },
      resendCode: async (email) => {
        await resendSignUpCode({ username: email.trim().toLowerCase() });
      },
      forgotPassword: async (email) => {
        await resetPassword({ username: email.trim().toLowerCase() });
      },
      resetPassword: async ({ email, code, password }) => {
        await confirmResetPassword({
          username: email.trim().toLowerCase(),
          confirmationCode: code.trim(),
          newPassword: password,
        });
      },
      signOut: async () => {
        // While still signed in, so the API knows whose phone to forget.
        await unregisterForPush();
        await signOut();
        await refresh();
      },
      deleteAccount: async () => {
        // Erase Jamii data first (its phones go with it), then the Cognito identity, as the website does.
        const { error } = await api.deleteAccount();
        if (error) throw error;
        await deleteUser();
        await refresh();
      },
    }),
    [member, refresh, status]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}

/** Turns Cognito errors into sentences members can act on. */
export function authErrorMessage(error: unknown): string {
  const name = error instanceof Error ? error.name : '';
  switch (name) {
    case 'NotAuthorizedException':
      return 'That email and password don’t match. Try again or reset your password.';
    case 'UserNotFoundException':
      return 'We can’t find an account with that email.';
    case 'UsernameExistsException':
      return 'There’s already an account with that email. Try signing in.';
    case 'CodeMismatchException':
      return 'That code isn’t right. Check the email we sent and try again.';
    case 'ExpiredCodeException':
      return 'That code has expired. We can send you a new one.';
    case 'InvalidPasswordException':
      return 'Use at least 8 characters, with a number and a capital letter.';
    case 'LimitExceededException':
    case 'TooManyRequestsException':
      return 'Too many attempts. Please wait a few minutes and try again.';
    default:
      return error instanceof Error && error.message ? error.message : 'Something went wrong. Please try again.';
  }
}
