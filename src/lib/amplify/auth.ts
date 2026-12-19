// Make sure Amplify is configured before any auth call, whatever imports this first.
import './client';
import { 
  signIn, 
  signOut, 
  signUp, 
  confirmSignUp,
  autoSignIn,
  resendSignUpCode,
  resetPassword,
  confirmResetPassword,
  deleteUser,
  getCurrentUser,
  fetchAuthSession,
  type AuthUser,
} from 'aws-amplify/auth';

export async function signUpUser(email: string, password: string, firstName: string, lastName: string) {
  try {
    const { userId, isSignUpComplete, nextStep } = await signUp({
      username: email,
      password,
      options: {
        userAttributes: {
          email,
          given_name: firstName,
          family_name: lastName,
        },
        // Lets the verify page sign the member straight in after the code,
        // instead of making them type the password again.
        autoSignIn: true,
      },
    });

    return { userId, isSignUpComplete, nextStep };
  } catch (error) {
    console.error('Error signing up:', error);
    throw error;
  }
}

export async function confirmSignUpUser(email: string, code: string) {
  try {
    const { isSignUpComplete, nextStep } = await confirmSignUp({
      username: email,
      confirmationCode: code,
    });

    return { isSignUpComplete, nextStep };
  } catch (error) {
    console.error('Error confirming sign up:', error);
    throw error;
  }
}

/**
 * Finish the sign-in that sign-up started. Only works in the same browser tab
 * session as the sign-up; returns false otherwise so the caller can fall back
 * to the log-in page.
 */
export async function completeAutoSignIn(): Promise<boolean> {
  try {
    const { isSignedIn } = await autoSignIn();
    return isSignedIn;
  } catch {
    return false;
  }
}

export async function signInUser(email: string, password: string) {
  try {
    const { isSignedIn, nextStep } = await signIn({
      username: email,
      password,
    });

    return { isSignedIn, nextStep };
  } catch (error) {
    console.error('Error signing in:', error);
    throw error;
  }
}

export async function signOutUser() {
  try {
    await signOut();
  } catch (error) {
    console.error('Error signing out:', error);
    throw error;
  }
}

export async function getAuthenticatedUser(): Promise<AuthUser | null> {
  try {
    const user = await getCurrentUser();
    return user;
  } catch (error) {
    console.error('No authenticated user:', error);
    return null;
  }
}

export async function getAuthSession() {
  try {
    const session = await fetchAuthSession();
    return session;
  } catch (error) {
    console.error('Error fetching auth session:', error);
    throw error;
  }
}

export async function resendVerificationCode(email: string) {
  return resendSignUpCode({ username: email });
}

/** Sends a reset code to the member's email. */
export async function requestPasswordReset(email: string) {
  return resetPassword({ username: email });
}

export async function confirmPasswordReset(email: string, code: string, newPassword: string) {
  return confirmResetPassword({ username: email, confirmationCode: code, newPassword });
}

/** Deletes the signed-in member's Cognito identity. Call after the app data is erased. */
export async function deleteCognitoUser() {
  return deleteUser();
}
