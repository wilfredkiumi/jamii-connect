import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { AuthScreen } from '@/components/auth-screen';
import { Button, FormError, TextField } from '@/components/ui';
import { authErrorMessage, useAuth } from '@/lib/auth';

export default function Verify() {
  const auth = useAuth();
  const params = useLocalSearchParams<{ email?: string }>();
  // Normally passed from sign-up or sign-in; ask for it if the screen was opened without one.
  const [email, setEmail] = useState(params.email ?? '');
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setError(null);
    setBusy(true);
    try {
      const signedIn = await auth.confirmSignUp(email.trim(), code);
      // Straight in after sign-up; after an unverified sign-in attempt, sign in again.
      if (!signedIn) router.replace('/sign-in');
    } catch (e) {
      setError(authErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    setError(null);
    try {
      await auth.resendCode(email.trim());
      setNotice('We’ve sent a new code.');
    } catch (e) {
      setError(authErrorMessage(e));
    }
  };

  return (
    <AuthScreen title="Check your email" subtitle={notice ?? (params.email ? `We sent a 6-digit code to ${params.email}.` : 'Enter your email and the 6-digit code we sent you.')}>
      {params.email ? null : (
        <TextField label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
      )}
      <TextField
        label="Code"
        value={code}
        onChangeText={setCode}
        keyboardType="number-pad"
        autoComplete="one-time-code"
        textContentType="oneTimeCode"
        maxLength={6}
      />
      <FormError message={error} />
      <Button title="Verify email" onPress={submit} loading={busy} disabled={code.length < 6 || !email.trim()} />
      <Button title="Send a new code" variant="ghost" onPress={resend} disabled={!email.trim()} />
    </AuthScreen>
  );
}
