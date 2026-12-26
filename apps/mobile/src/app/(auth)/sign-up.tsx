import { Link, router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { Switch, Text, View } from 'react-native';

import { AuthScreen } from '@/components/auth-screen';
import { Button, FormError, TextField } from '@/components/ui';
import { authErrorMessage, useAuth } from '@/lib/auth';
import { API_URL } from '@/lib/config';
import { colours, space, type } from '@/lib/theme';

export default function SignUp() {
  const auth = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [wantsNews, setWantsNews] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setError(null);
    setBusy(true);
    try {
      await auth.signUp({ name, email, password, wantsNews });
      router.push({ pathname: '/verify', params: { email } });
    } catch (e) {
      setError(authErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const open = (path: string) => WebBrowser.openBrowserAsync(`${API_URL}${path}`);

  return (
    <AuthScreen title="Find your people" subtitle="Create your Join Jamii account. It works here and on joinjamii.com.">
      <TextField label="Full name" value={name} onChangeText={setName} autoComplete="name" textContentType="name" />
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
        autoComplete="new-password"
        textContentType="newPassword"
        placeholder="At least 8 characters"
      />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <Text style={[type.small, { flex: 1 }]}>Email me news and offers from Join Jamii. Optional, and you can stop at any time.</Text>
        <Switch
          value={wantsNews}
          onValueChange={setWantsNews}
          trackColor={{ true: colours.terracotta }}
          accessibilityLabel="Email me news and offers from Join Jamii"
        />
      </View>
      <FormError message={error} />
      <Button title="Create account" onPress={submit} loading={busy} disabled={!name || !email || password.length < 8} />
      <Text style={{ textAlign: 'center', color: colours.clay500, fontSize: 13, lineHeight: 19 }}>
        By joining you agree to our{' '}
        <Text style={{ color: colours.terracotta }} onPress={() => open('/terms')}>
          Terms
        </Text>{' '}
        and{' '}
        <Text style={{ color: colours.terracotta }} onPress={() => open('/privacy')}>
          Privacy Policy
        </Text>
        .
      </Text>
      <Text style={{ textAlign: 'center', color: colours.clay500 }}>
        Already a member?{' '}
        <Link href="/sign-in" replace style={{ color: colours.terracotta, fontWeight: '600' }}>
          Sign in
        </Link>
      </Text>
    </AuthScreen>
  );
}
