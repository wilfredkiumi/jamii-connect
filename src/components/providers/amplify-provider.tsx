'use client';

import { configureAmplify } from '@/lib/amplify/config';

// Configure at import time, not in an effect: child components' effects run before a
// parent's, so pages checking the session on load would otherwise see Amplify unconfigured
// and treat a signed-in member as signed out.
if (typeof window !== 'undefined') {
  configureAmplify();
}

export function AmplifyProvider({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
