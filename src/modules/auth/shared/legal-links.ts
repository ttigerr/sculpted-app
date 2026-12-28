import InAppBrowser from 'react-native-inappbrowser-reborn';
import {PRIVACY_STATEMENT, TERM_AND_CONDITION} from 'src/consts/constants';

// Opens a legal page in the in-app browser.
const openLegalPage = async (url: string) => {
  try {
    await InAppBrowser.isAvailable();
    InAppBrowser.openAuth(url, '', {
      dismissButtonStyle: 'cancel',
      ephemeralWebSession: false,

      // For android
      showTitle: true,
      enableUrlBarHiding: true,
      enableDefaultShare: true,
      forceCloseOnRedirection: true,
    });
  } catch (error) {
    console.log(error);
  }
};

export const openTerms = () => openLegalPage(TERM_AND_CONDITION);
export const openPrivacy = () => openLegalPage(PRIVACY_STATEMENT);
