import * as WebBrowser from 'expo-web-browser';
import { Modal, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/ui';
import { setAnalyticsConsent, useAnalyticsConsent } from '@/lib/analytics';
import { API_URL } from '@/lib/config';
import { colours, radius, space, type } from '@/lib/theme';

/** Asks once before any usage data is collected. Both answers carry the same weight. */
export function AnalyticsPrompt() {
  const consent = useAnalyticsConsent();
  const decline = () => setAnalyticsConsent('denied');

  return (
    <Modal visible={consent === 'unanswered'} transparent animationType="slide" onRequestClose={decline}>
      <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(28, 25, 23, 0.5)' }}>
        <SafeAreaView
          edges={['bottom']}
          accessibilityViewIsModal
          style={{ backgroundColor: colours.white, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg }}>
          <View style={{ padding: space.xl, gap: space.md }}>
            <Text style={type.title} accessibilityRole="header">
              Help us improve Join Jamii?
            </Text>
            <Text style={type.body}>
              With your OK, Google Analytics tells us which screens people use. It never gets your name, or who and what
              you look at. You can change this any time under Me.
            </Text>
            <View style={{ flexDirection: 'row', gap: space.md, marginTop: space.sm }}>
              <Button title="No thanks" variant="secondary" onPress={decline} style={{ flex: 1 }} />
              <Button title="Allow" variant="secondary" onPress={() => setAnalyticsConsent('granted')} style={{ flex: 1 }} />
            </View>
            <Button
              title="Privacy Policy"
              variant="ghost"
              onPress={() => WebBrowser.openBrowserAsync(`${API_URL}/privacy`)}
              style={{ height: 36 }}
            />
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
}
