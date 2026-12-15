import {NavigationPropsType} from 'src/utils/types';
import {useSelector} from 'react-redux';

const userDataSelector = (state: any) => state.auth.user;

const useDashboard = (_props: NavigationPropsType) => {
  const userData = useSelector(userDataSelector);

  return {
    userData,
  };
};

export default useDashboard;
