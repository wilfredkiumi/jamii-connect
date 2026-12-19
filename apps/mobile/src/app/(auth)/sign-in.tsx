import { Link, router } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';

import { AuthScreen } from '@/components/auth-screen';
import { Button, FormError, TextField } from '@/components/ui';
import { authErrorMessage, useAuth } from '@/lib/auth';
import { colours } from '@/lib/theme';

export default function SignIn() {
  const auth = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setError(null);
    setBusy(true);
    try {
      const outcome = await auth.signIn(email, password);
      if (outcome === 'confirm') router.push({ pathname: '/verify', params: { email } });
    } catch (e) {
      setError(authErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthScreen title="Welcome back" subtitle="Sign in with the email and password you use on joinjamii.com.">
      <TextField
        label="Email"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        textContentType="emailAddress"
      />
      <TextField
        label="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="current-password"
        textContentType="password"
        onSubmitEditing={submit}
      />
      <FormError message={error} />
      <Button title="Sign in" onPress={submit} loading={busy} disabled={!email || !password} />
      <Link href="/forgot-password" style={{ color: colours.terracotta, fontWeight: '600', textAlign: 'center' }}>
        Forgot your password?
      </Link>
      <Text style={{ textAlign: 'center', color: colours.clay500 }}>
        New here?{' '}
        <Link href="/sign-up" replace style={{ color: colours.terracotta, fontWeight: '600' }}>
          Join Jamii
        </Link>
      </Text>
    </AuthScreen>
  );
}
