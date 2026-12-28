import {Compass} from 'src/models/compass/compass';
import {store} from 'src/store/store';
import {api} from 'src/store/api/api';

// Promise-style access to the compass endpoints for code outside React
// components. Screens use the RTK Query hooks from src/store/api/api.ts.

/* get the user's compass entries for the selected date range
 * params: {fromDate: only show dates including and after this date}
 * optional params: {toDate: show dates upto this date}
 */
function getUserCompass(fromDate: string, toDate?: string): Promise<Compass[]> {
  return store
    .dispatch(
      api.endpoints.getCompass.initiate(
        toDate ? {fromDate, toDate} : {fromDate},
        {subscribe: false, forceRefetch: true},
      ),
    )
    .unwrap();
}

function postCompass(data: Compass): Promise<Compass> {
  return store.dispatch(api.endpoints.saveCompass.initiate(data)).unwrap();
}

export const compassService = {
  getUserCompass,
  postCompass,
};
