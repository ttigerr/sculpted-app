import React from 'react';
import {View, ScrollView, SafeAreaView} from 'react-native';
import Toast from 'react-native-toast-message';
import {RFValue} from 'react-native-responsive-fontsize';
import MainWrapper from 'src/modules/core/components/wrapper/MainWrapper';
import {Separator, Text, Button} from 'src/modules/core/ui-library';
import {toastConfig} from 'src/modules/core/ui-library/components/toast';
import BackButton from 'src/modules/core/components/back-button';
import ProviderOption from 'src/modules/integrations/components/provider-option';
import {integrationProviders} from 'src/consts/arrays';
import {NavigationPropsType} from 'src/utils/types';
import useConnectedDevices from './useConnectedDevices';
import styles from './styles';

const ConnectedDevices = (props: NavigationPropsType) => {
  const {
    goBack,
    selected,
    toggleProvider,
    isLoaded,
    loadFailed,
    retry,
    canSave,
    onSave,
  } = useConnectedDevices(props);

  return (
    <MainWrapper>
      <SafeAreaView style={styles.container}>
        <ScrollView style={styles.scrollView}>
          <Separator height={RFValue(20)} />
          <View style={styles.headerContainer}>
            <BackButton onPress={goBack} style={styles.backButton} />
            <Text variant="h4">{'Garmin & COROS'}</Text>
          </View>
          <Separator height={RFValue(33)} />
          <Text variant="paragraph2" style={styles.paragraph}>
            {
              "Let us know if you're interested in using your Garmin or COROS activities to personalise your goals. This is coming later."
            }
          </Text>
          <Separator height={RFValue(20)} />
          {isLoaded &&
            integrationProviders.map(({id, label}) => (
              <React.Fragment key={id}>
                <ProviderOption
                  label={label}
                  checked={selected.includes(id)}
                  onToggle={() => toggleProvider(id)}
                />
                <Separator height={RFValue(12)} />
              </React.Fragment>
            ))}
          {!isLoaded && !loadFailed && (
            <Text variant="paragraph2" style={styles.paragraph}>
              {'Loading your answer...'}
            </Text>
          )}
          {loadFailed && (
            <>
              <Text variant="paragraph2" style={styles.paragraph}>
                {"Couldn't load your answer. Check your internet connection."}
              </Text>
              <Separator height={RFValue(12)} />
              <Button mode="outlined" label="Retry" onPress={retry} />
            </>
          )}
          <Separator height={RFValue(20)} />
          {/* The contained Button only dims when disabled, so drop onPress too. */}
          <Button
            label="Save"
            disabled={!canSave}
            onPress={canSave ? onSave : undefined}
            height={62}
          />
        </ScrollView>
      </SafeAreaView>
      <Toast config={toastConfig} />
    </MainWrapper>
  );
};

export default ConnectedDevices;
