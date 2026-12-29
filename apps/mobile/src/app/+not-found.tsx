import { router, Stack } from 'expo-router';

import { CenteredMessage } from '@/components/ui';

/** Replaces expo-router's own page, which links to a developer sitemap that crashes on phones. */
export default function NotFound() {
  return (
    <>
      <Stack.Screen options={{ title: 'Page not found' }} />
      <CenteredMessage
        title="We couldn’t find that page"
        body="The link may be old, or the page may have been removed."
        action={{ title: 'Go to home', onPress: () => router.replace('/') }}
      />
    </>
  );
}
