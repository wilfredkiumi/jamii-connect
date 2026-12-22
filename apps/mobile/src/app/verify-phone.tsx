import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Text } from 'react-native';

import { FormScreen } from '@/components/form';
import { Button, FormError, TextField } from '@/components/ui';
import { api } from '@/lib/api';
import { useTrust } from '@/lib/trust';
import { type } from '@/lib/theme';

export default function VerifyPhone() {
  const queryClient = useQueryClient();
  const trust = useTrust();
  const [phone, setPhone] = useState('+44 ');
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const send = async () => {
    setBusy(true);
    setError(null);
    const { data, error: failed } = await api.startPhoneVerification(phone.trim());
    setBusy(false);
    if (failed || !data) return setError(failed?.message ?? 'We couldn’t send a code. Please try again.');
    setSentTo(data.phone);
    setCode('');
  };

  const confirm = async () => {
    setBusy(true);
    setError(null);
    const { error: failed } = await api.confirmPhoneVerification(code);
    setBusy(false);
    if (failed) return setError(failed.message);
    await Promise.all([queryClient.invalidateQueries({ queryKey: ['trust'] }), queryClient.invalidateQueries({ queryKey: ['me'] })]);
    Alert.alert('Number verified', undefined, [{ text: 'OK', onPress: () => router.back() }]);
  };

  return (
    <FormScreen>
      <Text style={type.body}>One account per number keeps fake accounts out. We only use it for this code, and other members never see it.</Text>
      {trust.data?.phone_verified ? (
        <Text style={type.small}>Your number {trust.data.phone} is verified. You can verify a different number if it has changed.</Text>
      ) : null}
      {trust.data && !trust.data.phone_available ? (
        <Text style={type.small}>Text codes aren’t available right now. Please try again later.</Text>
      ) : null}

      <TextField
        label="Mobile number, with country code"
        value={phone}
        onChangeText={setPhone}
        keyboardType="phone-pad"
        textContentType="telephoneNumber"
        autoComplete="tel"
        placeholder="+44 7400 123456"
      />
      <Button title={sentTo ? 'Send a new code' : 'Text me a code'} variant={sentTo ? 'secondary' : 'primary'} onPress={send} loading={busy && !sentTo} />

      {sentTo ? (
        <>
          <TextField
            label={`6-digit code sent to ${sentTo}`}
            value={code}
            onChangeText={(v) => setCode(v.replace(/\D/g, '').slice(0, 6))}
            keyboardType="number-pad"
            textContentType="oneTimeCode"
            autoComplete="sms-otp"
            maxLength={6}
          />
          <Button title="Verify" onPress={confirm} loading={busy} disabled={code.length !== 6} />
        </>
      ) : null}
      <FormError message={error} />
    </FormScreen>
  );
}
