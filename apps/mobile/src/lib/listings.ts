import type { QueryClient } from '@tanstack/react-query';
import type { z } from 'zod';

export type ListingKind = 'job' | 'event' | 'service';

/** Field errors keyed by field name, from the shared validation schemas. */
export type FieldErrors = Record<string, string>;

/**
 * Checks a form against the same schema the API uses, so the member sees what
 * to fix next to the field, before anything is sent.
 */
export function validate<S extends z.ZodType>(schema: S, values: unknown): { data: z.infer<S> } | { errors: FieldErrors } {
  const parsed = schema.safeParse(values);
  if (parsed.success) return { data: parsed.data };
  const errors: FieldErrors = {};
  for (const issue of parsed.error.issues) {
    const key = String(issue.path[0] ?? '_');
    if (!errors[key]) errors[key] = friendly(issue.message);
  }
  return { errors };
}

function friendly(message: string) {
  if (/at least 1 character|>=1 character/i.test(message)) return 'Required';
  if (/Invalid (url|URL)/.test(message)) return 'Enter a full link, starting https://';
  if (/Invalid email/i.test(message)) return 'Enter a valid email address';
  return message.replace(/^String must contain/, 'Must contain').replace(/^Too small: expected string to have >=(\d+) characters?/, 'At least $1 characters');
}

/** Refreshes every list a listing can appear in after it changes. */
export async function refreshListings(queryClient: QueryClient, kind: ListingKind, id?: string) {
  const list = { job: 'jobs', event: 'events', service: 'services' }[kind];
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: ['my-listings'] }),
    queryClient.invalidateQueries({ queryKey: [list] }),
    id ? queryClient.invalidateQueries({ queryKey: [kind, id] }) : null,
  ]);
}
