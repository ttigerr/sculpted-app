import {StyleSheet, View, ScrollView, SafeAreaView} from 'react-native';
import React from 'react';
import MainWrapper from 'src/modules/core/components/wrapper/MainWrapper';
import {
  ProgressBar,
  Separator,
  Text,
  Button,
} from 'src/modules/core/ui-library';
import {RFValue} from 'react-native-responsive-fontsize';
import BackButton from 'src/modules/core/components/back-button';
import {NavigationPropsType} from 'src/utils/types';
import {theme} from 'src/config/theme';
import Toast from 'react-native-toast-message';
import {toastConfig} from 'src/modules/core/ui-library/components/toast';
import ProviderOption from 'src/modules/integrations/components/provider-option';
import {integrationProviders} from 'src/consts/arrays';
import useOnboardingDevices from './useOnboardingDevices';

const DevicesStep = (props: NavigationPropsType) => {
  const {goBack, selected, toggleProvider, isSaving, onSubmit, onSkip} =
    useOnboardingDevices(props);

  return (
    <MainWrapper>
      <SafeAreaView style={styles.container}>
        <ScrollView style={styles.scrollView}>
          <Separator height={RFValue(20)} />
          <View style={styles.navigationBarContainer}>
            {/* Nothing to go back to when a relaunch opened this screen. */}
            {props.navigation.canGoBack?.() !== false && (
              <BackButton style={styles.backButton} onPress={goBack} />
            )}
            <View style={styles.progressBarContainer}>
              <ProgressBar progress={2 / 3} />
            </View>
          </View>
          <Separator height={RFValue(20)} />
          <View style={styles.contentContainer}>
            <Text variant="h3" style={styles.h3}>
              {'STEP 2/3'}
            </Text>
            <Separator height={RFValue(14)} />
            <Text variant="h1" style={styles.h1}>
              {'Do you use Garmin or COROS?'}
            </Text>
            <Separator height={RFValue(14)} />
            <Text variant="paragraph2" style={styles.paragraph}>
              {
                "We're planning to use your activities to personalise your goals. Nothing is linked or shared today. We'll ask your permission before reading any data."
              }
            </Text>
            <Separator height={RFValue(20)} />
            {integrationProviders.map(({id, label}) => (
              <React.Fragment key={id}>
                <ProviderOption
                  label={label}
                  checked={selected.includes(id)}
                  onToggle={() => toggleProvider(id)}
                />
                <Separator height={RFValue(12)} />
              </React.Fragment>
            ))}
          </View>
          <Separator height={RFValue(220)} />
        </ScrollView>
      </SafeAreaView>
      <SafeAreaView style={styles.buttonContainer}>
        <Button
          onPress={isSaving ? undefined : onSubmit}
          disabled={isSaving}
          label="Continue"
          height={62}
          buttonFontSize={24}
        />
        <Separator height={RFValue(12)} />
        <Button
          mode="outlined"
          onPress={isSaving ? undefined : onSkip}
          disabled={isSaving}
          label="Skip for now"
          height={62}
          buttonFontSize={24}
        />
      </SafeAreaView>
      <Toast config={toastConfig} />
    </MainWrapper>
  );
};

export default DevicesStep;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    marginTop: RFValue(15),
  },
  scrollView: {
    paddingHorizontal: RFValue(16),
  },
  progressBarContainer: {
    width: 167,
  },
  navigationBarContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: RFValue(13),
  },
  backButton: {
    position: 'absolute',
    left: 0,
  },
  contentContainer: {
    alignItems: 'center',
  },
  h3: {
    color: theme.colors.caption,
  },
  h1: {
    textAlign: 'center',
    textTransform: 'capitalize',
    lineHeight: 35,
  },
  paragraph: {
    lineHeight: 16,
    color: theme.colors.caption,
    textAlign: 'center',
  },
  buttonContainer: {
    position: 'absolute',
    bottom: RFValue(20),
    right: RFValue(16),
    left: RFValue(16),
    backgroundColor: theme.colors.background,
    paddingTop: 30,
  },
});
