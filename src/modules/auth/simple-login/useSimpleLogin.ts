import {useEffect, useState} from 'react';
import {Alert} from 'react-native';
import {NavigationPropsType} from 'src/utils/types';
import {navigationScreenNames} from 'src/utils/navigation-screen-names';
import {useDispatch} from 'react-redux';
import {useForm, FieldValues} from 'react-hook-form';
import {setToken, setUserData} from 'src/store/slices/auth/authSlice';
import {getAccessToken} from 'src/config/storage/token-storage';
import InAppBrowser from 'react-native-inappbrowser-reborn';
import {PRIVACY_STATEMENT, TERM_AND_CONDITION} from 'src/consts/constants';
import {
  SignInCancelledError,
  signInWithEmail,
  signInWithGoogle,
} from 'src/config/auth/neon-auth';
import {emailRules, passwordRules} from 'src/modules/auth/sign-up/useSignUp';

type EmailLoginFormData = {
  email: string;
  password: string;
};

const useSimpleLogin = ({navigation}: NavigationPropsType) => {
  const [loading, setIsLoading] = useState(false);
  const dispatch = useDispatch();
  const {control: emailLoginControl, handleSubmit: handleEmailLoginSubmit} =
    useForm<FieldValues | EmailLoginFormData>({
      defaultValues: {email: '', password: ''},
    });

  // Still signed in from an earlier launch: the session tokens are in the
  // Keychain/Keystore. An expired access token is refreshed on the first
  // API call (see src/store/api/base-query.ts).
  useEffect(() => {
    let active = true;
    getAccessToken()
      .then(token => {
        if (!active || !token) {
          return;
        }
        dispatch(setToken(token));
        navigation.navigate(navigationScreenNames.bottomNavigation, {
          source: 'auth',
        });
      })
      .catch(error => console.log('Could not read the saved session:', error));
    return () => {
      active = false;
    };
  }, [dispatch, navigation]);

  // Google sign-in through Neon Auth (see src/config/auth/neon-auth.ts).
  // Sign-up and log-in are the same Google flow; the API says whether this
  // is a new user, who still has to pick their virtues in onboarding.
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

  const handleSignUp = continueWithGoogle;
  const handleLogin = continueWithGoogle;

  const goToSignUp = () => {
    navigation.navigate({
      name: navigationScreenNames.signUp,
      params: {source: 'auth'},
    });
  };

  // Email + password login (see src/config/auth/neon-auth.ts). Phone is
  // profile-only, so email stays the only native login credential.
  const handleEmailLogin = handleEmailLoginSubmit(async data => {
    const {email, password} = data as EmailLoginFormData;
    setIsLoading(true);
    try {
      const {accessToken, user, isNewUser} = await signInWithEmail(
        email,
        password,
      );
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
      Alert.alert(
        'Log in failed',
        (error as Error)?.message ?? 'Please try again.',
      );
    } finally {
      setIsLoading(false);
    }
  });

  const handleOpenTermUrl = async () => {
    //Linking.openURL(TERM_AND_CONDITION).catch(err => console.error('Failed to open URL:', err));
    try {
      await InAppBrowser.isAvailable();
      InAppBrowser.openAuth(TERM_AND_CONDITION, '', {
        dismissButtonStyle: 'cancel',
        ephemeralWebSession: false,

        // For android
        showTitle: true,
        enableUrlBarHiding: true,
        enableDefaultShare: true,
        forceCloseOnRedirection: true,
      });
    } catch (error) {
      console.log(error);
    }
  };

  const handleOpenPrivacyUrl = async () => {
    //Linking.openURL(PRIVACY_STATEMENT).catch(err => console.error('Failed to open URL:', err));
    try {
      await InAppBrowser.isAvailable();
      InAppBrowser.openAuth(PRIVACY_STATEMENT, '', {
        dismissButtonStyle: 'cancel',
        ephemeralWebSession: false,

        // For android
        showTitle: true,
        enableUrlBarHiding: true,
        enableDefaultShare: true,
        forceCloseOnRedirection: true,
      });
    } catch (error) {
      console.log(error);
    }
  };

  return {
    loading,
    handleSignUp,
    handleLogin,
    goToSignUp,
    emailLoginControl,
    emailRules,
    passwordRules,
    handleEmailLogin,
    handleOpenTermUrl,
    handleOpenPrivacyUrl,
  };
};

export default useSimpleLogin;
