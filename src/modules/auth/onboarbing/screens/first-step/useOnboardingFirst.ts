import {useState, useEffect, useRef} from 'react';
import {NavigationPropsType} from 'src/utils/types';
import {VIRTUES_MAX_SELECTION, TOAST_BASE_CONFIG} from 'src/consts/constants';
import Toast from 'react-native-toast-message';
import {navigationScreenNames} from 'src/utils/navigation-screen-names';

const useOnboardingFirstStep = (props: NavigationPropsType) => {

  const {navigation} = props;
  const [selectedChips, setSelectedChips] = useState<string[]>([]);
  const submittingRef = useRef(false);
  const [source, setSource] = useState(''); // default fallback

  useEffect(() => {
    if (props.route.params?.source) {
      setSource(props.route.params.source);
    }
  }, [props.route.params?.source]);

  // const goBack = async () => {
  //   try {
  //     const storedData = await AsyncStorage.getItem('compass');
  //     if (storedData) {
  //       const parsedData = JSON.parse(storedData);
  //       const existingData = Array.isArray(parsedData) ? parsedData : (parsedData?.compass || []);
  
  //       // Remove the last 3 entries
  //       const updatedData = existingData.slice(0, -3);
  
  //       // Save updated data back
  //       await AsyncStorage.setItem('compass', JSON.stringify(updatedData));
  //     }
  
  //     // Navigate back
  //     navigation.goBack();
  
  //   } catch (error) {
  //     console.error('Error removing last 3 compass entries:', error);
  //   }
  // };

  const goBack = () => navigation.goBack();
  

  const toggleChip = (chip: string) => {
    if (selectedChips.includes(chip)) {
      setSelectedChips(selectedChips.filter(item => item !== chip));
    } else {
      if (selectedChips.length < VIRTUES_MAX_SELECTION) {
        setSelectedChips([...selectedChips, chip]);
      } else {
        Toast.show(TOAST_BASE_CONFIG);
      }
    }
    console.log('Selected chips: ', selectedChips); // Logging las selecciones
  };

  const onSubmit = () => {
    if (selectedChips.length == VIRTUES_MAX_SELECTION) {
      props.navigation.navigate(navigationScreenNames.onboardingSecondStep);
    } else {
      Toast.show(TOAST_BASE_CONFIG);
    }
  };

  return {
    goBack,
    toggleChip,
    selectedChips,
    onSubmit,
  };
};

export default useOnboardingFirstStep;
