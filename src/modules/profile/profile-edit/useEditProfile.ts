import React from 'react';
import {NavigationPropsType} from 'src/utils/types';
import {navigationScreenNames} from 'src/utils/navigation-screen-names';
import moment, {Moment} from 'moment';

const useEditProfile = (navigationProps: NavigationPropsType) => {
  const {navigation} = navigationProps;
  const [date, setDate] = React.useState(moment());
  const [open, setOpen] = React.useState(false);

  const onCancelButtonPressed = () => {
    navigation.goBack();
  };

  const onDismissSingle = React.useCallback(() => {
    setOpen(false);
  }, [setOpen]);

  const onConfirmDate = React.useCallback(
    (date: Moment) => {
      setOpen(false);
      setDate(date);
    },
    [setOpen, setDate],
  );

  const onRemindersPress = () => {
    navigation.navigate(navigationScreenNames.reminderEdit, {
      from: navigationScreenNames.profileNavigation,
    });
  };

  return {
    date,
    open,
    setDate,
    setOpen,
    onCancelButtonPressed,
    onDismissSingle,
    onConfirmDate,
    onRemindersPress,
  };
};

export default useEditProfile;
