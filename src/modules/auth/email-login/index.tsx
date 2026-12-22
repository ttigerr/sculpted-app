import React from 'react';
import {SafeAreaView, View} from 'react-native';
import {
  Text,
  Link,
  Separator,
  Button,
  TextInput,
} from 'src/modules/core/ui-library';
import {NavigationPropsType} from 'src/utils/types';
import useEmailLogin from './useEmailLogin';
import LoadingModal from 'src/modules/core/components/loading-modal';
import {styles} from './index.styles';
import {RFValue} from 'react-native-responsive-fontsize';
import MainWrapper from 'src/modules/core/components/wrapper/MainWrapper';

const EmailLogin = (props: NavigationPropsType) => {
  const {
    loading,
    emailLoginControl,
    emailRules,
    passwordRules,
    handleEmailLogin,
    continueWithGoogle,
    goToSignUp,
  } = useEmailLogin(props);

  return (
    <MainWrapper>
      <SafeAreaView style={styles.container}>
        <View style={styles.content}>
          <Text variant="h1" style={{fontSize: 36, lineHeight: 53}}>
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
            borderRoundness={25}
            height={62}
          />
          <Separator height={RFValue(20)} />
          <TextInput
            control={emailLoginControl}
            name="password"
            label="Password"
            rules={passwordRules}
            placeholder={'Enter your password'}
            type="password"
            borderRoundness={25}
            height={62}
          />
          <Separator height={RFValue(20)} />
          <Button onPress={handleEmailLogin} label="Log in" height={62} />
          <Separator height={RFValue(20)} />
          <Button
            onPress={continueWithGoogle}
            label="Continue with Google"
            mode="outlined"
            height={62}
          />
          <Separator height={RFValue(20)} />

          <Text variant="paragraph" style={styles.bottomLink}>
            {'New here? '}
            <Link
              label="Sign up"
              onPress={goToSignUp}
              style={styles.loginText}
            />
          </Text>

          <LoadingModal visible={loading} />
        </View>
      </SafeAreaView>
    </MainWrapper>
  );
};

export default EmailLogin;
