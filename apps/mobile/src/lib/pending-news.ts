import AsyncStorage from '@react-native-async-storage/async-storage';

import { api } from './api';

const KEY = 'jamii-signup-news';
const MAX_AGE = 30 * 24 * 60 * 60 * 1000;

/**
 * Keeps a yes to news emails from sign-up until the member is signed in, as on
 * the website. It holds the address it was given for, so on a shared phone it
 * can never opt in someone else.
 */
export async function rememberSignupNews(email: string, wanted: boolean) {
  try {
    if (wanted) await AsyncStorage.setItem(KEY, JSON.stringify({ email: email.trim().toLowerCase(), at: Date.now() }));
    else await AsyncStorage.removeItem(KEY);
  } catch {
    // They can turn it on under Me instead.
  }
}

/** Saves that yes, once signed in with the same address. Kept for next time if it fails. */
export async function applyPendingNews(email: string) {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return;
    const pending = JSON.parse(raw) as { email?: string; at?: number };
    if (!pending.at || Date.now() - pending.at > MAX_AGE) return void (await AsyncStorage.removeItem(KEY));
    if (pending.email !== email.trim().toLowerCase()) return;
    const { error } = await api.saveNewsEmails(true, 'signup_app');
    if (!error) await AsyncStorage.removeItem(KEY);
  } catch {
    // Try again at the next sign-in.
  }
}
