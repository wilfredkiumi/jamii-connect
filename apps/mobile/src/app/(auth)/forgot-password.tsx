import { router } from 'expo-router';
import { useState } from 'react';

import { AuthScreen } from '@/components/auth-screen';
import { Button, FormError, TextField } from '@/components/ui';
import { authErrorMessage, useAuth } from '@/lib/auth';

export default function ForgotPassword() {
  const auth = useAuth();
  const [step, setStep] = useState<'email' | 'reset'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const run = async (action: () => Promise<void>) => {
    setError(null);
    setBusy(true);
    try {
      await action();
    } catch (e) {
      setError(authErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  if (step === 'email') {
    return (
      <AuthScreen title="Reset your password" subtitle="We’ll email you a code to set a new one.">
        <TextField
          label="Email"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          autoComplete="email"
        />
        <FormError message={error} />
        <Button
          title="Send code"
          loading={busy}
          disabled={!email}
          onPress={() => run(async () => {
            await auth.forgotPassword(email);
            setStep('reset');
          })}
        />
      </AuthScreen>
    );
  }

  return (
    <AuthScreen title="Set a new password" subtitle={`Enter the code we sent to ${email}.`}>
      <TextField label="Code" value={code} onChangeText={setCode} keyboardType="number-pad" autoComplete="one-time-code" />
      <TextField label="New password" value={password} onChangeText={setPassword} secureTextEntry autoComplete="new-password" />
      <FormError message={error} />
      <Button
        title="Save password"
        loading={busy}
        disabled={!code || password.length < 8}
        onPress={() => run(async () => {
          await auth.resetPassword({ email, code, password });
          await auth.signIn(email, password);
        })}
      />
      <Button title="Back to sign in" variant="ghost" onPress={() => router.replace('/sign-in')} />
    </AuthScreen>
  );
}
