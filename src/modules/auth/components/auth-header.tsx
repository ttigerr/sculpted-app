import React from 'react';
import {Image, ImageStyle, StyleSheet, View} from 'react-native';
import {SplashLogo} from 'assets/img';
import BackButton from 'src/modules/core/components/back-button';

type AuthHeaderProps = {
  // Leave out on a screen with nothing to go back to.
  onBack?: () => void;
};

const AuthHeader: React.FC<AuthHeaderProps> = ({onBack}) => (
  <View style={styles.container}>
    {onBack && (
      <BackButton
        style={styles.backButton}
        onPress={onBack}
        hitSlop={16}
        accessibilityRole="button"
        accessibilityLabel="Back"
      />
    )}
    <Image
      source={SplashLogo}
      style={styles.logo as ImageStyle}
      resizeMode="contain"
    />
  </View>
);

export default AuthHeader;

const styles = StyleSheet.create({
  container: {
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backButton: {
    position: 'absolute',
    left: 0,
  },
  logo: {
    width: 36,
    height: 28,
  },
});
