import React from 'react';
import {
  Button as PaperButton,
  ButtonProps as PaperButtonProps,
} from 'react-native-paper';
import LinearGradient from 'react-native-linear-gradient';
import {theme} from 'src/config/theme';
import {Text} from '../../';
import styles from './styles';

type UIButtonProps = Omit<PaperButtonProps, 'children' | 'mode'> & {
  children?: React.ReactNode;
  label?: string;
  loading?: boolean;
  mode?: 'outlined' | 'contained';
};

const Button: React.FC<UIButtonProps> = ({
  onPress,
  label,
  disabled: _disabled,
  style: _style,
  mode = 'contained',
  loading: _loading = false,
  children,
  ...rest
}) => {
  return mode == 'outlined' ? (
    <PaperButton
      mode="outlined"
      onPress={onPress}
      style={styles.outlinedContainer}
      {...rest}>
      {label ? (
        <Text style={[styles.buttonText, {fontSize: 14}]} variant="paragraph">
          {label}
        </Text>
      ) : (
        children
      )}
    </PaperButton>
  ) : (
    <LinearGradient
      colors={theme.gradientColors.button}
      start={{x: 0, y: 0}}
      end={{x: 1, y: 0}}
      style={styles.gradientContainer}>
      <PaperButton
        mode={mode}
        onPress={onPress}
        style={styles.containedContainer}
        {...rest}>
        {label ? <Text style={styles.buttonText}>{label}</Text> : children}
      </PaperButton>
    </LinearGradient>
  );
};

export default Button;
