import {StyleSheet} from 'react-native';
import {theme} from 'src/config/theme';
import {RFValue} from 'react-native-responsive-fontsize';

export const styles = StyleSheet.create({
  container: {
    flex: 1,
    marginTop: RFValue(20),
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: 24,
  },
  form: {
    flex: 1,
    justifyContent: 'center',
    paddingVertical: 24,
  },
  title: {
    fontSize: 28,
    lineHeight: 36,
  },
  outlinedButton: {
    paddingVertical: 0,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 20,
  },
  dividerLine: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
    backgroundColor: theme.colors.textInputBorderColor,
  },
  dividerText: {
    marginHorizontal: 12,
    color: theme.colors.caption,
  },
  legal: {
    textAlign: 'center',
    lineHeight: 18,
  },
  legalLink: {
    fontSize: 12,
  },
  signUpText: {
    fontSize: 16,
  },
  bottomLink: {
    fontSize: 16,
    alignSelf: 'center',
    color: theme.colors.caption,
  },
});
