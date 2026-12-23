'use client';

import { useSyncExternalStore } from 'react';
import { GA_ID, readConsent, subscribeToConsent, type AnalyticsConsent } from '@/lib/analytics';

type ConsentState = AnalyticsConsent | 'unanswered' | 'off';

// 'off' until the browser takes over, and wherever analytics isn't configured.
const serverState = (): ConsentState => 'off';
const browserState = (): ConsentState => (GA_ID ? readConsent() ?? 'unanswered' : 'off');

export function useAnalyticsConsent(): ConsentState {
  return useSyncExternalStore(subscribeToConsent, browserState, serverState);
}
