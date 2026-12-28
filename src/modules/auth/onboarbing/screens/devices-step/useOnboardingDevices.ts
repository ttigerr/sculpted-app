import {useCallback, useEffect, useRef, useState} from 'react';
import {useFocusEffect} from '@react-navigation/native';
import Toast from 'react-native-toast-message';
import {NavigationPropsType} from 'src/utils/types';
import {navigationScreenNames} from 'src/utils/navigation-screen-names';
import {
  TOAST_DEVICE_REQUIRED_CONFIG,
  TOAST_SAVE_ERROR_CONFIG,
} from 'src/consts/constants';
import {useSaveIntegrationsMutation} from 'src/store/api/api';
import {Provider} from 'src/models/integrations/integrations';

const useOnboardingDevices = (props: NavigationPropsType) => {
  const {navigation, route} = props;
  const source = route.params?.source ?? '';
  const [selected, setSelected] = useState<Provider[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  // Shared by Continue and Skip, so only one answer is ever sent: held while a
  // save is in flight and after it went through.
  const submittingRef = useRef(false);
  const isMountedRef = useRef(true);
  const [saveIntegrations] = useSaveIntegrationsMutation();

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // This screen stays mounted under the reminder step. Coming back to it is a
  // new choice, so both buttons must work again.
  useFocusEffect(
    useCallback(() => {
      submittingRef.current = false;
    }, []),
  );

  const goBack = () => navigation.goBack();

  const toggleProvider = (provider: Provider) =>
    setSelected(current =>
      current.includes(provider)
        ? current.filter(item => item !== provider)
        : [...current, provider],
    );

  const goToReminder = () =>
    navigation.navigate({
      name: navigationScreenNames.onboardingSecondStep,
      params: {source},
    });

  const onSubmit = async () => {
    // Ignore taps once either button has started a save.
    if (submittingRef.current) {
      return;
    }
    if (selected.length === 0) {
      Toast.show(TOAST_DEVICE_REQUIRED_CONFIG);
      return;
    }
    submittingRef.current = true;
    setIsSaving(true);
    try {
      await saveIntegrations({interested: selected}).unwrap();
      // The user may have gone back while we were saving.
      if (isMountedRef.current) {
        goToReminder();
      }
    } catch (error) {
      // Nothing was saved, so let the user retry or skip.
      submittingRef.current = false;
      console.error('Error saving device interest:', error);
      Toast.show(TOAST_SAVE_ERROR_CONFIG);
    } finally {
      setIsSaving(false);
    }
  };

  const onSkip = () => {
    if (submittingRef.current) {
      return;
    }
    submittingRef.current = true;
    // Fire and forget: a failed save must never hold up onboarding.
    saveIntegrations({interested: []});
    goToReminder();
  };

  return {
    goBack,
    selected,
    toggleProvider,
    isSaving,
    onSubmit,
    onSkip,
  };
};

export default useOnboardingDevices;
