import {store} from 'src/store/store';
import {api} from 'src/store/api/api';

/* permanently delete the signed-in user's account and all their data on the server */
function deleteAccount(): Promise<void> {
  return store.dispatch(api.endpoints.deleteAccount.initiate()).unwrap();
}

export const userService = {
  deleteAccount,
};
