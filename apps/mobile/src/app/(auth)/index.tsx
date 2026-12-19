import { brand } from '@jamii/brand';
import { Image } from 'expo-image';
import { router, useFocusEffect } from 'expo-router';
import { setStatusBarStyle } from 'expo-status-bar';
import { useCallback } from 'react';
import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/ui';
import { colours, space } from '@/lib/theme';

/** First screen for signed-out members. */
export default function Welcome() {
  // Light clock and battery icons on this dark screen only. The welcome screen
  // stays mounted under sign-in and sign-up, so a <StatusBar> here would leave
  // them white on the cream screens too.
  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle('light');
      return () => setStatusBarStyle('dark');
    }, [])
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colours.clay }}>
      <View style={{ flex: 1, padding: space.xl, justifyContent: 'space-between' }}>
        <View style={{ marginTop: space.xxl * 2, gap: space.xl }}>
          <Image
            source={require('@/assets/images/wordmark-reversed.png')}
            style={{ width: 168, height: 64 }}
            contentFit="contain"
            accessibilityLabel="Join Jamii"
          />
          <Text style={{ fontSize: 36, fontWeight: '700', color: colours.paper, letterSpacing: -0.8, lineHeight: 42 }}>
            {brand.slogan}
          </Text>
          <Text style={{ fontSize: 17, lineHeight: 25, color: colours.clay300 }}>
            {brand.supportingLine} {brand.descriptor}
          </Text>
        </View>
        <View style={{ gap: space.md, marginBottom: space.lg }}>
          <Button title="Join Jamii" onPress={() => router.push('/sign-up')} />
          <Button
            title="I already have an account"
            variant="outlineLight"
            onPress={() => router.push('/sign-in')}
          />
          <Text style={{ textAlign: 'center', color: colours.clay400, fontSize: 13, marginTop: space.sm }}>
            One account for the app and joinjamii.com
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
}
