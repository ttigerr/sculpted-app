import {StyleSheet, ScrollView, View} from 'react-native';
import React from 'react';
import moment from 'moment';
import MainWrapper from 'src/modules/core/components/wrapper/MainWrapper';
import {
  TextInput,
  Button,
  Text,
  Link,
  Separator,
  CheckBox,
} from 'src/modules/core/ui-library';
import Icon from 'src/modules/core/components/icon';
import DateButton from 'src/modules/profile/components/date-button';
import DateSelector from 'src/modules/core/components/date-selector';
import LoadingModal from 'src/modules/core/components/loading-modal';
import {NavigationPropsType} from 'src/utils/types';
import useSignUp from './useSignUp';
import {theme} from 'src/config/theme';
import {RFValue} from 'react-native-responsive-fontsize';
import {SafeAreaView} from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';
import {toastConfig} from 'src/modules/core/ui-library/components/toast';

const SignUp = (props: NavigationPropsType) => {
  const {
    control,
    onSubmit,
    loading,
    goToLogin,
    emailRules,
    nameRules,
    passwordRules,
    confirmPasswordRules,
    phoneRules,
    open,
    setOpen,
    bdDate,
    setBdDate,
    dobError,
    onConfirmDateSelector,
    handleOpenTermUrl,
    handleOpenPrivacyUrl,
  } = useSignUp(props);
  const [checked, setChecked] = React.useState(true);
  return (
    <MainWrapper>
      <SafeAreaView style={styles.container}>
        <ScrollView style={styles.scrollView}>
          <Text variant="h1" style={{fontSize: 36, lineHeight: 53}}>
            {'Unleash Your Full Potential!!'}
          </Text>
          <Separator height={RFValue(20)} />
          <TextInput
            control={control}
            name="firstName"
            label="First name"
            rules={nameRules}
            placeholder={'Enter first name'}
            left={<Icon name="user" size="normal" />}
            maxLength={50}
            borderRoundness={25}
            height={62}
          />
          <Separator height={RFValue(20)} />
          <TextInput
            control={control}
            name="lastName"
            label="Last name"
            rules={nameRules}
            placeholder={'Enter last name'}
            left={<Icon name="user" size="normal" />}
            maxLength={50}
            borderRoundness={25}
            height={62}
          />
          <Separator height={RFValue(20)} />
          <TextInput
            control={control}
            name="email"
            label="Email"
            rules={emailRules}
            placeholder={'Enter email'}
            left={<Icon name="email" size="normal" />}
            autoCapitalize="none"
            borderRoundness={25}
            height={62}
          />
          <Separator height={RFValue(20)} />
          <TextInput
            control={control}
            name="password"
            label="Password"
            rules={passwordRules}
            placeholder={'Enter your password'}
            left={<Icon name="lock" size="normal" />}
            type="password"
            borderRoundness={25}
            height={62}
          />
          <Separator height={RFValue(20)} />
          <TextInput
            control={control}
            name="confirmPassword"
            label="Confirm Password"
            rules={confirmPasswordRules}
            placeholder={'Re-enter your password'}
            left={<Icon name="lock" size="normal" />}
            type="password"
            borderRoundness={25}
            height={62}
          />
          <Separator height={RFValue(20)} />
          <DateButton
            onPress={() => setOpen(true)}
            label="Date of birth"
            innerText={moment(bdDate).format('DD/MM/YYYY') || 'Select date'}
          />
          {dobError && (
            <Text style={styles.errorLabel} variant="body2">
              {'*' + dobError}
            </Text>
          )}
          <Separator height={RFValue(20)} />
          <TextInput
            control={control}
            name="phone"
            label="Phone (optional)"
            rules={phoneRules}
            placeholder={'Enter phone number'}
            type="phone"
            keyboardType="phone-pad"
            borderRoundness={25}
            height={62}
          />
          <Separator height={RFValue(20)} />

          <View style={{flexDirection: 'row', alignItems: 'flex-start'}}>
            <CheckBox checked={checked} onPress={() => setChecked(!checked)} />
            <Text
              variant="caption"
              style={{
                flex: 1,
                fontSize: 12,
              }}>
              {'By signing up, you agree to our '}
              <Link
                label="Terms of Service"
                onPress={handleOpenTermUrl}
                style={{textDecorationLine: 'none', fontSize: 12}}
              />
              {' and '}
              <Link
                label="Privacy Policy"
                onPress={handleOpenPrivacyUrl}
                style={{textDecorationLine: 'none', fontSize: 12}}
              />
            </Text>
          </View>
          <Separator height={RFValue(20)} />
          <Button
            // `disabled` only dims this button, so drop the handler too.
            onPress={checked ? onSubmit : undefined}
            label="Sign up"
            height={62}
            buttonFontSize={24}
            disabled={!checked}
          />
          <Separator height={RFValue(20)} />
          <Text variant="paragraph" style={styles.bottomLink}>
            {'Already have an account? '}
            <Link label="Log in" onPress={goToLogin} style={{fontSize: 16}} />
          </Text>
          <Separator height={RFValue(42)} />
        </ScrollView>
        <DateSelector
          visible={open}
          onDateChange={setBdDate}
          date={bdDate}
          onClose={onConfirmDateSelector}
        />
        <LoadingModal visible={loading} />
        <Toast config={toastConfig} />
      </SafeAreaView>
    </MainWrapper>
  );
};

export default SignUp;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    marginTop: RFValue(20),
  },
  scrollView: {
    paddingHorizontal: RFValue(16),
  },
  bottomLink: {
    fontSize: 16,
    alignSelf: 'center',
    color: theme.colors.caption,
  },
  termsAndCondtionsText: {
    flex: 1,
    flexWrap: 'wrap',
  },
  errorLabel: {
    color: '#FF505A',
    lineHeight: RFValue(0),
    fontSize: RFValue(12),
  },
});
