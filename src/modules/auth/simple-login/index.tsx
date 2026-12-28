import React, {useEffect, useRef} from 'react';
import {View, SafeAreaView, Image, ImageStyle, Animated} from 'react-native';
import {Text, Link, Separator, Button} from 'src/modules/core/ui-library';
import {NavigationPropsType} from 'src/utils/types';
import useSimpleLogin from './useSimpleLogin';
import {SplashLogo} from 'assets/img';
import {styles} from './index.styles';
import {RFValue} from 'react-native-responsive-fontsize';
import MainWrapper from 'src/modules/core/components/wrapper/MainWrapper';

const SimpleLogin = (props: NavigationPropsType) => {
  const {checkingSession, handleGetStarted, goToEmailLogin} =
    useSimpleLogin(props);

  // Handle the animations
  const fadeAnim1 = useRef(new Animated.Value(0)).current;
  const fadeAnim2 = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Fade in first text
    Animated.timing(fadeAnim1, {
      toValue: 1,
      duration: 500,
      useNativeDriver: true,
    }).start();

    // Fade in second text after delay
    setTimeout(() => {
      Animated.timing(fadeAnim2, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }).start();
    }, 1200);
  }, [fadeAnim1, fadeAnim2]);

  return (
    <MainWrapper>
      <SafeAreaView style={styles.container}>
        <View style={styles.content}>
          <View style={styles.logoContent}>
            {/* App's logo */}
            <Image
              source={SplashLogo}
              style={styles.logo as ImageStyle}
              resizeMode="contain"
            />

            <Animated.Text style={{opacity: fadeAnim1}}>
              <Text variant="body2">
                <Text
                  variant="body2"
                  style={[styles.bold, {lineHeight: RFValue(17)}]}>
                  {'Start '}
                </Text>
                <Text variant="paragraph1" style={styles.light}>
                  {'small...'}
                </Text>
              </Text>
            </Animated.Text>

            <Animated.Text style={[styles.bold, {opacity: fadeAnim2}]}>
              <Text variant="body2">
                <Text
                  variant="body2"
                  style={[styles.bold, {lineHeight: RFValue(17)}]}>
                  {'Every day '}
                </Text>
                <Text variant="paragraph1" style={styles.light}>
                  {'count'}
                </Text>
              </Text>
            </Animated.Text>
          </View>

          {/* Kept in the layout but hidden while a saved session is checked,
              so nobody taps into sign-up just before being moved on. */}
          <View
            testID="landing-actions"
            style={[styles.actions, checkingSession && styles.hidden]}
            pointerEvents={checkingSession ? 'none' : 'auto'}
            accessibilityElementsHidden={checkingSession}
            importantForAccessibility={
              checkingSession ? 'no-hide-descendants' : 'auto'
            }>
            <Button
              onPress={handleGetStarted}
              label="Get Started"
              height={62}
            />
            <Separator height={16} />
            <Text variant="paragraph" style={styles.bottomLink}>
              {'Already have an account? '}
              <Link
                label="Log in"
                onPress={goToEmailLogin}
                style={styles.loginText}
              />
            </Text>
          </View>
          <Separator height={RFValue(42)} />
        </View>
      </SafeAreaView>
    </MainWrapper>
  );
};

export default SimpleLogin;
