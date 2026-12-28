import {StyleSheet} from 'react-native';
import {RFValue} from 'react-native-responsive-fontsize';
import {theme} from 'src/config/theme';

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
    fontSize: 30,
    lineHeight: 36,
    fontWeight: '700',
  },
  outlinedButton: {
    paddingVertical: 0,
  },
  googleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 56,
    borderRadius: 40,
    borderWidth: 1,
    borderColor: theme.colors.textInputBorderColor,
    backgroundColor: '#FFFFFF',
    gap: 12,
  },
  googleButtonPressed: {
    opacity: 0.8,
  },
  googleLogo: {
    width: 20,
    height: 20,
  },
  googleButtonText: {
    color: '#1F1F1F',
    fontWeight: '500',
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
