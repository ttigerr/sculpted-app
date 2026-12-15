import {NavigationPropsType} from 'src/utils/types';

const useProfileEdit = (props: NavigationPropsType) => {
  const {navigation} = props;

  const onBackButtonPressed = () => navigation.goBack();

  return {
    onBackButtonPressed,
  };
};

export default useProfileEdit;
