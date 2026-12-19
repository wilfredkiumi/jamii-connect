import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { AuthScreen } from '@/components/auth-screen';
import { Button, FormError, TextField } from '@/components/ui';
import { authErrorMessage, useAuth } from '@/lib/auth';

export default function Verify() {
  const auth = useAuth();
  const params = useLocalSearchParams<{ email: string }>();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setError(null);
    setBusy(true);
    try {
      const signedIn = await auth.confirmSignUp(params.email, code);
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
      await auth.resendCode(params.email);
      setNotice('We’ve sent a new code.');
    } catch (e) {
      setError(authErrorMessage(e));
    }
  };

  return (
    <AuthScreen title="Check your email" subtitle={notice ?? `We sent a 6-digit code to ${params.email}.`}>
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
      <Button title="Verify email" onPress={submit} loading={busy} disabled={code.length < 6} />
      <Button title="Send a new code" variant="ghost" onPress={resend} />
    </AuthScreen>
  );
}
