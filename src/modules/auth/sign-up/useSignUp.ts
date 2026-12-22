import {useState} from 'react';
import {Alert} from 'react-native';
import {useDispatch} from 'react-redux';
import {NavigationPropsType} from 'src/utils/types';
import {useForm, FieldValues} from 'react-hook-form';
import {navigationScreenNames} from 'src/utils/navigation-screen-names';
import {PRIVACY_STATEMENT, TERM_AND_CONDITION} from 'src/consts/constants';
import InAppBrowser from 'react-native-inappbrowser-reborn';
import moment from 'moment';
import {setUserData} from 'src/store/slices/auth/authSlice';
import {signUpWithEmail} from 'src/config/auth/neon-auth';
import {useUpdateProfileMutation} from 'src/store/api/api';

type SignUpFormData = {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  confirmPassword: string;
  phone: string;
};

const useSignUp = (navigationProps: NavigationPropsType) => {
  const {navigation} = navigationProps;
  const dispatch = useDispatch();
  const [updateProfile] = useUpdateProfileMutation();
  const [loading, setIsLoading] = useState(false);

  // Date of birth is handled the same way as src/modules/profile/profile-edit:
  // a DateButton that opens a DateSelector modal, outside react-hook-form.
  const [open, setOpen] = useState(false);
  const [bdDate, setBdDate] = useState(new Date());
  const onConfirmDateSelector = () => setOpen(false);

  const {
    control,
    handleSubmit,
    setValue,
    formState: {errors, isValid},
    getValues,
  } = useForm<FieldValues | SignUpFormData>({
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      password: '',
      confirmPassword: '',
      phone: '',
    },
  });

  const emailPattern =
    /^([a-zA-Z0-9_\.\-])+\@(([a-zA-Z0-9\-])+\.)+([a-zA-Z0-9]{2,4})+$/i;
  const passwordPattern = /^(?=.*[0-9])(?=.*[a-z])(?=.*[A-Z]).{8,32}$/;
  const nameRules = {
    required: 'Required field',
    maxLength: {
      value: 50,
      message: 'Invalid name',
    },
  };
  const emailRules = {
    required: 'Required field',
    pattern: {
      value: emailPattern,
      message: 'Invalid email',
    },
  };
  const passwordRules = {
    required: 'Required field',
    pattern: {value: passwordPattern, message: 'Invalid password'},
    minLength: {value: 8, message: 'Invalid password'},
  };
  const confirmPasswordRules = {
    required: 'Required field',
    validate: (value: string) => {
      const passwordValue = getValues('password');
      if (value == passwordValue) {
        return true;
      } else {
        return 'Passwords do not match';
      }
    },
  };
  // Phone is profile-only (never a login credential) and optional, so it
  // has no format validation beyond whatever the user types.
  const phoneRules = {};

  const onSubmit = handleSubmit(async data => {
    const {firstName, lastName, email, password, phone} =
      data as SignUpFormData;
    setIsLoading(true);
    try {
      const tokens = await signUpWithEmail(
        email,
        password,
        `${firstName} ${lastName}`.trim(),
      );
      const birthday = moment(bdDate).toISOString();
      dispatch(
        setUserData({
          token: tokens.accessToken,
          id: tokens.user.id,
          name: tokens.user.name,
          email: tokens.user.email,
          firstName,
          lastName,
          birthday,
          phone: phone || undefined,
        }),
      );

      try {
        // TODO(KAN-5): PATCH /api/me only persists firstName/lastName/phone
        // once that backend branch ships; until then this may be a no-op.
        await updateProfile({
          firstName,
          lastName,
          birthday,
          phone: phone || undefined,
        }).unwrap();
      } catch (error) {
        console.log('Could not save the profile fields:', error);
      }

      // Native sign-ups are always new users: send them to onboarding, using
      // the same object-overload navigate() shape as useSimpleLogin.ts so
      // route.params stays {source: 'auth'} (not nested under `params`).
      navigation.navigate({
        name: navigationScreenNames.onboardingFirstStep,
        params: {source: 'auth'},
      });
    } catch (error) {
      Alert.alert(
        'Sign-up failed',
        (error as Error)?.message ?? 'Please try again.',
      );
    } finally {
      setIsLoading(false);
    }
  });

  const goToLogin = () => {
    navigation.navigate({
      name: navigationScreenNames.login,
      params: {source: 'auth'},
      key: `auth-${Date.now()}`, // this forces a new screen instance
    });
  };

  const handleOpenTermUrl = async () => {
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
    onSubmit,
    control,
    setValue,
    errors,
    isValid,
    loading,
    goToLogin,
    emailRules,
    passwordRules,
    confirmPasswordRules,
    nameRules,
    phoneRules,
    open,
    setOpen,
    bdDate,
    setBdDate,
    onConfirmDateSelector,
    handleOpenTermUrl,
    handleOpenPrivacyUrl,
  };
};

export default useSignUp;
