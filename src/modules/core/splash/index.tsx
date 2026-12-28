import React, {useEffect} from 'react';
import {StyleSheet, View} from 'react-native';
import MainWrapper from '../components/wrapper/MainWrapper';
import Animated, {
  useSharedValue,
  withTiming,
  Easing,
  runOnJS,
} from 'react-native-reanimated';
import {SplashLogo, SplashVector} from 'assets/img';
import {SCREEN_WIDTH, SPLASH_SCREEN_DURATION} from 'src/consts/constants';

interface SplashProps {
  onAnimationFinished: () => void;
}

const Splash: React.FC<SplashProps> = ({onAnimationFinished}) => {
  const logoOpacity = useSharedValue(0);
  const vectorOpacity = useSharedValue(0);

  useEffect(() => {
    vectorOpacity.value = withTiming(1, {
      duration: SPLASH_SCREEN_DURATION,
      easing: Easing.linear,
    });
    // Fire onAnimationFinished when the logo fade-in completes — this is the
    // signal App.tsx uses to swap splash out for the main navigator.
    logoOpacity.value = withTiming(
      1,
      {
        duration: SPLASH_SCREEN_DURATION,
        easing: Easing.inOut(Easing.ease),
      },
      finished => {
        if (finished) {
          runOnJS(onAnimationFinished)();
        }
      },
    );
    // Run once on mount: restarting the animation on a parent re-render
    // would replay the splash.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <MainWrapper>
      <View style={styles.container}>
        <Animated.Image
          source={SplashVector}
          style={[styles.coverContainer, {opacity: vectorOpacity}]}
          resizeMode="contain"
        />
        <Animated.Image
          source={SplashLogo}
          style={[styles.logoContainer, {opacity: logoOpacity}]}
          resizeMode="contain"
        />
      </View>
    </MainWrapper>
  );
};

export default Splash;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoContainer: {
    position: 'absolute',
    width: 180,
    height: undefined,
    aspectRatio: 1,
  },
  coverContainer: {
    position: 'absolute',
    width: SCREEN_WIDTH * 1.1,
    height: undefined,
    aspectRatio: 1,
  },
});
