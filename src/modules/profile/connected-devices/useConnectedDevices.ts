import {useEffect, useRef, useState} from 'react';
import Toast from 'react-native-toast-message';
import {NavigationPropsType} from 'src/utils/types';
import {TOAST_SAVE_ERROR_CONFIG} from 'src/consts/constants';
import {
  useGetIntegrationsQuery,
  useSaveIntegrationsMutation,
} from 'src/store/api/api';
import {Provider} from 'src/models/integrations/integrations';

const useConnectedDevices = (props: NavigationPropsType) => {
  const {navigation} = props;
  const {data, isError, isFetching, refetch} = useGetIntegrationsQuery(
    undefined,
    {refetchOnMountOrArgChange: true},
  );
  const [saveIntegrations] = useSaveIntegrationsMutation();
  // null until the user changes something; until then show the saved answer.
  const [edited, setEdited] = useState<Provider[] | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const submittingRef = useRef(false);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const isLoaded = data !== undefined;
  const loadFailed = !isLoaded && isError && !isFetching;
  const selected = edited ?? data?.interested ?? [];

  const goBack = () => navigation.goBack();

  const toggleProvider = (provider: Provider) => {
    if (!isLoaded) {
      return;
    }
    setEdited(
      selected.includes(provider)
        ? selected.filter(item => item !== provider)
        : [...selected, provider],
    );
  };

  const onSave = async () => {
    // Never save before the current answer has loaded: a blank form would
    // overwrite it.
    if (!isLoaded || submittingRef.current) {
      return;
    }
    submittingRef.current = true;
    setIsSaving(true);
    try {
      await saveIntegrations({interested: selected}).unwrap();
      // The user may have gone back while we were saving.
      if (isMountedRef.current) {
        navigation.goBack();
      }
    } catch (error) {
      console.error('Error saving device interest:', error);
      Toast.show(TOAST_SAVE_ERROR_CONFIG);
    } finally {
      submittingRef.current = false;
      setIsSaving(false);
    }
  };

  return {
    goBack,
    selected,
    toggleProvider,
    isLoaded,
    loadFailed,
    retry: refetch,
    canSave: isLoaded && !isSaving,
    onSave,
  };
};

export default useConnectedDevices;
