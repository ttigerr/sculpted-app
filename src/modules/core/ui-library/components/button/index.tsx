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
  label?: string;
  loading?: boolean;
  height?: number;
  buttonFontSize?: number;
  mode?: 'outlined' | 'contained';
  children?: React.ReactNode;
};

const Button: React.FC<UIButtonProps> = ({
  onPress,
  label,
  disabled,
  style,
  mode = 'contained',
  loading: _loading = false,
  children,
  height,
  buttonFontSize,
  ...rest
}) => {
  const buttonOpacity = disabled ? 0.8 : 1;
  const labelStyle = [
    styles.buttonText,
    buttonFontSize ? {fontSize: buttonFontSize} : null,
  ];
  return mode == 'outlined' ? (
    <PaperButton
      mode="outlined"
      onPress={onPress}
      disabled={disabled}
      style={[
        styles.outlinedContainer,
        {height: height, opacity: buttonOpacity},
        style,
      ]}
      {...rest}>
      {label ? (
        <Text style={labelStyle} variant="button">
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
      style={[styles.gradientContainer, {opacity: buttonOpacity}]}>
      <PaperButton
        mode={mode}
        onPress={onPress}
        style={[styles.containedContainer, {height: height}]}
        {...rest}>
        {label ? (
          <Text variant="button" style={labelStyle}>
            {label}
          </Text>
        ) : (
          children
        )}
      </PaperButton>
    </LinearGradient>
  );
};

export default Button;
