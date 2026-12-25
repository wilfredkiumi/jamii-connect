import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSegments } from 'expo-router';
import { useEffect, useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

import { parseAnswer, screenName, type Answer } from './analytics-consent';
import { forgetInstall, sendScreen, setCollection } from './firebase-analytics';

/** "loading" until the stored answer is read; "off" where analytics never runs. */
export type Consent = Answer | 'unanswered' | 'loading' | 'off';

const STORAGE_KEY = 'jamii-analytics-consent';

let consent: Consent = Platform.OS === 'web' ? 'off' : 'loading';
const listeners = new Set<() => void>();

function update(next: Consent) {
  consent = next;
  listeners.forEach((listener) => listener());
}

/** Changes to the SDK run one at a time, so a quick on-off-on ends in the right state. */
let queue: Promise<void> = Promise.resolve();
function enqueue(work: () => Promise<void>) {
  queue = queue.then(work).catch((error) => console.warn('Analytics failed', error));
}

function apply(on: boolean) {
  enqueue(async () => {
    await setCollection(on && !__DEV__);
    if (!on) await forgetInstall();
  });
}

async function load() {
  const stored = await AsyncStorage.getItem(STORAGE_KEY).catch(() => null);
  // They may have answered while this was being read.
  if (consent !== 'loading') return;
  const answer = parseAnswer(stored, Date.now());
  // The SDK keeps its own copy of the setting, so bring it back in line, e.g. once an answer expires.
  apply(answer === 'granted');
  update(answer ?? 'unanswered');
}
if (consent === 'loading') load();

export function setAnalyticsConsent(answer: Answer) {
  apply(answer === 'granted');
  update(answer);
  AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ answer, at: Date.now() })).catch(() => undefined);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
const read = () => consent;

export const useAnalyticsConsent = (): Consent => useSyncExternalStore(subscribe, read, read);

/** Reports each screen a member opens, once they've said yes. */
export function useScreenTracking(ready: boolean) {
  const granted = useAnalyticsConsent() === 'granted';
  const name = screenName(useSegments() as string[]);

  useEffect(() => {
    if (ready && granted && !__DEV__) enqueue(() => sendScreen(name));
  }, [ready, granted, name]);
}
