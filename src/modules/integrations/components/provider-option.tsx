import React from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import {RFValue} from 'react-native-responsive-fontsize';
import {theme} from 'src/config/theme';
import Icon from 'src/modules/core/components/icon';
import Text from 'src/modules/core/ui-library/components/text';

type ProviderOptionProps = {
  label: string;
  checked: boolean;
  onToggle: () => void;
};

// Fully controlled: what is shown always follows the `checked` prop.
const ProviderOption = ({label, checked, onToggle}: ProviderOptionProps) => (
  <Pressable
    accessibilityRole="checkbox"
    accessibilityState={{checked}}
    accessibilityLabel={label}
    onPress={onToggle}
    style={[styles.container, checked && styles.containerChecked]}>
    <View style={[styles.box, checked && styles.boxChecked]}>
      {checked && <Icon name="tick" size="small" fill={theme.colors.primary} />}
    </View>
    <Text variant="body1">{label}</Text>
  </Pressable>
);

export default ProviderOption;

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'stretch',
    gap: RFValue(12),
    padding: RFValue(16),
    backgroundColor: theme.colors.dashboardCardBackground,
    borderRadius: RFValue(17),
    borderWidth: 1,
    borderColor: theme.colors.listItemBorderColor,
  },
  containerChecked: {
    borderColor: theme.colors.primary,
  },
  box: {
    width: RFValue(22),
    height: RFValue(22),
    borderRadius: RFValue(6),
    borderWidth: 1,
    borderColor: theme.colors.listItemBorderColor,
    justifyContent: 'center',
    alignItems: 'center',
  },
  boxChecked: {
    borderColor: theme.colors.primary,
  },
});
