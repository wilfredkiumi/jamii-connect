import { createApiClient } from '@jamii/api-client';
import { fetchAuthSession } from 'aws-amplify/auth';

import { API_URL } from './config';

/**
 * The shared Join Jamii API client. Each request carries the member's
 * Cognito ID token, which the API verifies as a Bearer token.
 */
export const api = createApiClient({
  baseUrl: API_URL,
  getToken: async () => {
    try {
      const session = await fetchAuthSession();
      return session.tokens?.idToken?.toString() ?? null;
    } catch {
      return null;
    }
  },
});

/** Unwraps an API result for TanStack Query, which expects a throw on failure. */
export async function unwrap<T>(result: Promise<{ data: T | null; error: Error | null }>): Promise<T> {
  const { data, error } = await result;
  if (error) throw error;
  return data as T;
}
