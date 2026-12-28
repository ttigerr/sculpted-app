import {useState} from 'react';
import {Alert} from 'react-native';
import {NavigationPropsType} from 'src/utils/types';
import {navigationScreenNames} from 'src/utils/navigation-screen-names';
import {useDispatch} from 'react-redux';
import {useForm, FieldValues} from 'react-hook-form';
import {setUserData} from 'src/store/slices/auth/authSlice';
import {signInWithEmail} from 'src/config/auth/neon-auth';
import {resolvePostAuth} from 'src/modules/auth/shared/post-auth-route';
import {goToPostAuthStep} from 'src/modules/auth/shared/post-auth-navigate';
import {emailRules, passwordRules} from 'src/modules/auth/sign-up/useSignUp';
import useContinueWithGoogle from 'src/modules/auth/shared/useContinueWithGoogle';
import {openPrivacy, openTerms} from 'src/modules/auth/shared/legal-links';

type EmailLoginFormData = {
  email: string;
  password: string;
};

const useEmailLogin = ({navigation}: NavigationPropsType) => {
  const [isLoading, setIsLoading] = useState(false);
  const dispatch = useDispatch();
  const {continueWithGoogle, loading: googleLoading} = useContinueWithGoogle(
    navigation,
    dispatch,
  );
  const {control: emailLoginControl, handleSubmit: handleEmailLoginSubmit} =
    useForm<FieldValues | EmailLoginFormData>({
      defaultValues: {email: '', password: ''},
    });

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
      const result = await resolvePostAuth({virtuesMissing: isNewUser});
      goToPostAuthStep(navigation, result, {reset: false});
    } catch (error) {
      Alert.alert(
        'Log in failed',
        (error as Error)?.message ?? 'Please try again.',
      );
    } finally {
      setIsLoading(false);
    }
  });

  const goToSignUp = () => {
    navigation.navigate({
      name: navigationScreenNames.signUp,
      params: {source: 'auth'},
    });
  };

  return {
    loading: isLoading || googleLoading,
    emailLoginControl,
    emailRules,
    passwordRules,
    handleEmailLogin,
    continueWithGoogle,
    goToSignUp,
    goBack: () => navigation.goBack(),
    handleOpenTermUrl: openTerms,
    handleOpenPrivacyUrl: openPrivacy,
  };
};

export default useEmailLogin;
