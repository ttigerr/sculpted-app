import {StyleSheet} from 'react-native';
import {theme} from 'src/config/theme';
import {RFValue} from 'react-native-responsive-fontsize';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    marginTop: RFValue(15),
  },
  scrollView: {
    paddingHorizontal: RFValue(16),
  },
  headerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backButton: {
    left: 0,
    position: 'absolute',
  },
  paragraph: {
    lineHeight: 18,
    color: theme.colors.caption,
    textAlign: 'center',
  },
});

export default styles;
