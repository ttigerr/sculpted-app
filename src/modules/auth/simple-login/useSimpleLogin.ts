import {useEffect, useState} from 'react';
import {NavigationPropsType} from 'src/utils/types';
import {navigationScreenNames} from 'src/utils/navigation-screen-names';
import {useDispatch} from 'react-redux';
import {setToken} from 'src/store/slices/auth/authSlice';
import {getAccessToken} from 'src/config/storage/token-storage';
import InAppBrowser from 'react-native-inappbrowser-reborn';
import {PRIVACY_STATEMENT, TERM_AND_CONDITION} from 'src/consts/constants';
import useContinueWithGoogle from 'src/modules/auth/shared/useContinueWithGoogle';
import {resolvePostAuth} from 'src/modules/auth/shared/post-auth-route';
import {goToPostAuthStep} from 'src/modules/auth/shared/post-auth-navigate';

const useSimpleLogin = ({navigation}: NavigationPropsType) => {
  const dispatch = useDispatch();
  const {continueWithGoogle, loading} = useContinueWithGoogle(
    navigation,
    dispatch,
  );

  // True until we know whether a saved session sends the user elsewhere.
  const [checkingSession, setCheckingSession] = useState(true);

  // Still signed in from an earlier launch: the session tokens are in the
  // Keychain/Keystore. An expired access token is refreshed on the first
  // API call (see src/store/api/base-query.ts). The user goes to whatever
  // they still have to complete, or to the dashboard.
  useEffect(() => {
    let active = true;
    const restoreSession = async () => {
      const token = await getAccessToken();
      if (!active) {
        return;
      }
      if (!token) {
        setCheckingSession(false);
        return;
      }
      dispatch(setToken(token));
      const result = await resolvePostAuth();
      if (!active) {
        return;
      }
      goToPostAuthStep(navigation, result, {reset: true});
      // Otherwise this screen is being replaced.
      if (result.step === 'signedOut') {
        setCheckingSession(false);
      }
    };
    restoreSession().catch(error => {
      console.log('Could not read the saved session:', error);
      if (active) {
        setCheckingSession(false);
      }
    });
    return () => {
      active = false;
    };
  }, [dispatch, navigation]);

  const handleSignUp = continueWithGoogle;

  const goToSignUp = () => {
    navigation.navigate({
      name: navigationScreenNames.signUp,
      params: {source: 'auth'},
    });
  };

  const goToEmailLogin = () => {
    navigation.navigate(navigationScreenNames.emailLogin);
  };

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
    checkingSession,
    loading,
    handleSignUp,
    goToSignUp,
    goToEmailLogin,
    handleOpenTermUrl,
    handleOpenPrivacyUrl,
  };
};

export default useSimpleLogin;
