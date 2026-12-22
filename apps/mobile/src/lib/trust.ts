import { useQuery } from '@tanstack/react-query';

import { api, unwrap } from '@/lib/api';

/** GET /api/me/trust: what's unlocked for the signed-in member and what's left to do. */
export interface Trust {
  trusted: boolean;
  phone_required: boolean;
  phone_verified: boolean;
  vouched: boolean;
  needs_vouch: boolean;
  residence_set: boolean;
  lives_in_home_country: boolean;
  connections: number;
  connections_needed: number;
  unlocks_at: string | null;
  hint: string | null;
  /** Trusted and has a mobile number that allows listing jobs, services and events. */
  can_list: boolean;
  /** Masked, e.g. +44 •••• 456. */
  phone: string | null;
  /** Whether SMS codes can be sent right now. */
  phone_available: boolean;
  vouches_left: number | null;
}

export function useTrust() {
  return useQuery({ queryKey: ['trust'], queryFn: () => unwrap(api.getTrustStatus<Trust>()) });
}
