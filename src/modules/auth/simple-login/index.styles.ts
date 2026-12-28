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
    paddingHorizontal: 24,
  },
  logoContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    width: RFValue(82),
    height: RFValue(64),
    marginBottom: RFValue(20),
  },
  actions: {
    marginTop: 32,
  },
  hidden: {
    opacity: 0,
  },
  loginText: {
    fontSize: 16,
  },
  bottomLink: {
    fontSize: 16,
    alignSelf: 'center',
    color: theme.colors.caption,
  },
  bold: {
    fontSize: RFValue(16),
    fontWeight: '700',
    color: '#FFFFFF',
  },
  light: {
    fontSize: RFValue(16),
    fontWeight: '200',
  },
});
