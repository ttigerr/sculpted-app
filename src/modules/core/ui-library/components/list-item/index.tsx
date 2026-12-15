import * as React from 'react';
import {List, ListItemProps as ListProps} from 'react-native-paper';
import {StyleSheet} from 'react-native';
import {Text} from '@ui-library';
import {theme} from 'src/config/theme';

type ListItemProps = {
  title: string;
  variant: React.ComponentProps<typeof Text>['variant'];
  right?: React.ReactNode;
  left?: React.ReactNode;
};

const ListItem: React.FC<
  ListItemProps & Omit<ListProps, 'title' | 'left' | 'right'>
> = ({title, variant, left, right, style, onPress}) => {
  return (
    <List.Item
      title={<Text variant={variant}>{title}</Text>}
      left={() => <List.Icon icon={() => left} />}
      right={() => right}
      style={[styles.container, style]}
      onPress={onPress}
    />
  );
};

export default ListItem;

const styles = StyleSheet.create({
  container: {
    color: theme.colors.listItemColor,
    height: 49,
    borderRadius: 20,
    padding: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
