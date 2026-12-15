import {
  StyleProp,
  StyleSheet,
  TextStyle,
  TouchableWithoutFeedback,
  ViewProps,
} from 'react-native';
import React from 'react';
import {theme} from 'src/config/theme';
import Text from '../text';

type LinkProps = {
  label: string;
  onPress?: () => void;
  // Applied to the label text.
  style?: StyleProp<TextStyle>;
};
const Link: React.FC<LinkProps & Omit<ViewProps, 'style'>> = ({
  label,
  onPress,
  style,
  ...rest
}) => {
  return (
    <TouchableWithoutFeedback onPress={onPress} {...rest}>
      <Text variant="body1" style={[styles.text, style]}>
        {label}
      </Text>
    </TouchableWithoutFeedback>
  );
};

export default Link;

const styles = StyleSheet.create({
  text: {
    color: theme.colors.h1,
    textDecorationLine: 'underline',
    fontWeight: '500',
  },
});
