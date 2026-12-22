import {useState} from 'react';
import {Alert} from 'react-native';
import {NavigationPropsType} from 'src/utils/types';
import {navigationScreenNames} from 'src/utils/navigation-screen-names';
import {setUserData} from 'src/store/slices/auth/authSlice';
import {
  SignInCancelledError,
  signInWithGoogle,
} from 'src/config/auth/neon-auth';
import {Dispatch, UnknownAction} from '@reduxjs/toolkit';

// Google sign-in through Neon Auth (see src/config/auth/neon-auth.ts).
// Sign-up and log-in are the same Google flow; the API says whether this
// is a new user, who still has to pick their virtues in onboarding.
//
// Shared between src/modules/auth/simple-login and
// src/modules/auth/email-login, which both offer a "Continue with Google"
// button alongside their native-credential forms.
const useContinueWithGoogle = (
  navigation: NavigationPropsType['navigation'],
  dispatch: Dispatch<UnknownAction>,
) => {
  const [loading, setIsLoading] = useState(false);

  const continueWithGoogle = async () => {
    setIsLoading(true);
    try {
      const {accessToken, user, isNewUser} = await signInWithGoogle();
      dispatch(
        setUserData({
          token: accessToken,
          id: user.id,
          name: user.name,
          email: user.email,
          profilePictureUrl: user.image ?? '',
        }),
      );
      if (isNewUser) {
        navigation.navigate({
          name: navigationScreenNames.onboardingFirstStep,
          params: {source: 'auth'},
        });
      } else {
        navigation.navigate(navigationScreenNames.bottomNavigation, {
          source: 'auth',
        });
      }
    } catch (error) {
      if (!(error instanceof SignInCancelledError)) {
        Alert.alert(
          'Sign-in failed',
          (error as Error)?.message ?? String(error),
        );
      }
    } finally {
      setIsLoading(false);
    }
  };

  return {continueWithGoogle, loading};
};

export default useContinueWithGoogle;
