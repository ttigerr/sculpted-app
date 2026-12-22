import {StyleSheet} from 'react-native';
import {theme} from 'src/config/theme';
import {RFValue} from 'react-native-responsive-fontsize';

export const styles = StyleSheet.create({
  container: {
    flex: 1,
    marginTop: RFValue(20),
  },
  content: {
    flex: 1,
    paddingHorizontal: RFValue(16),
    justifyContent: 'center',
  },
  loginText: {
    fontSize: 16,
  },
  bottomLink: {
    fontSize: 16,
    alignSelf: 'center',
    color: theme.colors.caption,
  },
});
