import 'react-native-get-random-values';
import { Amplify } from 'aws-amplify';

import { USER_POOL_CLIENT_ID, USER_POOL_ID } from './config';

let configured = false;

/**
 * Points Amplify at the Jamii Cognito pool. On iOS and Android Amplify keeps
 * tokens in the device's secure storage and refreshes them itself.
 */
export function configureAmplify() {
  if (configured) return;
  Amplify.configure({
    Auth: {
      Cognito: {
        userPoolId: USER_POOL_ID,
        userPoolClientId: USER_POOL_CLIENT_ID,
        loginWith: { email: true },
        signUpVerificationMethod: 'code',
      },
    },
  });
  configured = true;
}
