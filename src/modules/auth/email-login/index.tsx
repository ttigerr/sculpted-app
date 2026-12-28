import React from 'react';
import {Image, Pressable, SafeAreaView, ScrollView, View} from 'react-native';
import {
  Text,
  Link,
  Separator,
  Button,
  TextInput,
} from 'src/modules/core/ui-library';
import {GoogleLogo} from 'assets/img';
import {NavigationPropsType} from 'src/utils/types';
import useEmailLogin from './useEmailLogin';
import AuthHeader from 'src/modules/auth/components/auth-header';
import LoadingModal from 'src/modules/core/components/loading-modal';
import {styles} from './index.styles';
import {RFValue} from 'react-native-responsive-fontsize';
import MainWrapper from 'src/modules/core/components/wrapper/MainWrapper';

const OrDivider = () => (
  <View style={styles.divider}>
    <View style={styles.dividerLine} />
    <Text variant="paragraph" style={styles.dividerText}>
      {'or'}
    </Text>
    <View style={styles.dividerLine} />
  </View>
);

const EmailLogin = (props: NavigationPropsType) => {
  const {
    loading,
    emailLoginControl,
    emailRules,
    passwordRules,
    handleEmailLogin,
    continueWithGoogle,
    goToSignUp,
    goBack,
    handleOpenTermUrl,
    handleOpenPrivacyUrl,
  } = useEmailLogin(props);

  return (
    <MainWrapper>
      <SafeAreaView style={styles.container}>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled">
          <AuthHeader onBack={goBack} />
          <View style={styles.form}>
            <Text variant="h1" style={styles.title}>
              {'Log in'}
            </Text>
            <Separator height={RFValue(20)} />

            <TextInput
              control={emailLoginControl}
              name="email"
              label="Email"
              rules={emailRules}
              placeholder={'Enter email'}
              autoCapitalize="none"
              variant="filled"
              borderRoundness={25}
              height={56}
            />
            <Separator height={RFValue(20)} />
            <TextInput
              control={emailLoginControl}
              name="password"
              label="Password"
              rules={passwordRules}
              placeholder={'Enter your password'}
              type="password"
              variant="filled"
              borderRoundness={25}
              height={56}
            />
            <Separator height={RFValue(20)} />
            <Button onPress={handleEmailLogin} label="Log in" height={56} />
            <OrDivider />
            <Pressable
              onPress={continueWithGoogle}
              style={({pressed}) => [
                styles.googleButton,
                pressed && styles.googleButtonPressed,
              ]}
              accessibilityRole="button"
              accessibilityLabel="Continue with Google">
              <Image
                source={GoogleLogo}
                style={styles.googleLogo}
                resizeMode="contain"
              />
              <Text variant="body2" style={styles.googleButtonText}>
                {'Continue with Google'}
              </Text>
            </Pressable>
            <Separator height={16} />
            <Text variant="caption" style={styles.legal}>
              {'By continuing, you agree to our '}
              <Link
                label="Terms of Service"
                onPress={handleOpenTermUrl}
                style={styles.legalLink}
              />
              {' and '}
              <Link
                label="Privacy Policy"
                onPress={handleOpenPrivacyUrl}
                style={styles.legalLink}
              />
            </Text>
          </View>

          <Text variant="paragraph" style={styles.bottomLink}>
            {'New here? '}
            <Link
              label="Sign up"
              onPress={goToSignUp}
              style={styles.signUpText}
            />
          </Text>
          <Separator height={RFValue(20)} />
        </ScrollView>
        <LoadingModal visible={loading} />
      </SafeAreaView>
    </MainWrapper>
  );
};

export default EmailLogin;
