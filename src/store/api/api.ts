import {createApi} from '@reduxjs/toolkit/query/react';
import {Compass} from 'src/models/compass/compass';
import {Integrations} from 'src/models/integrations/integrations';
import {Task} from 'src/utils/types';
import {baseQueryWithReauth} from './base-query';

// sculpted-api endpoints (see https://github.com/ttigerr/sculpted-api). The
// cache is cleared on sign-in and sign-out (see store.ts).

export type CompassRange = {fromDate: string; toDate?: string};

// TODO(KAN-5): firstName/lastName/phone are only persisted once the backend
// PATCH /api/me accepts them; until then the API may silently ignore them.
export type ProfileChanges = {
  firstName?: string;
  lastName?: string;
  birthday?: string | null;
  phone?: string;
};

// Task as the API sends it. Dates arrive as ISO strings.
type TaskDto = {
  id: string;
  title: string;
  description: string | null;
  isCompleted: boolean;
  scheduledDate: string | null;
  creationDate: string;
};

export type TaskChanges = {
  title?: string;
  description?: string;
  isCompleted?: boolean;
  scheduledDate?: Date | number | null;
};

// Dates become timestamps (numbers) so tasks can be kept in Redux, which
// only stores plain serializable values.
export const toTask = (dto: TaskDto): Task => ({
  id: dto.id,
  title: dto.title,
  description: dto.description ?? '',
  isCompleted: dto.isCompleted,
  creationDate: Date.parse(dto.creationDate),
  scheduledDate: dto.scheduledDate ? Date.parse(dto.scheduledDate) : null,
});

const toTaskBody = ({scheduledDate, ...rest}: TaskChanges) => ({
  ...rest,
  ...(scheduledDate !== undefined && {
    scheduledDate:
      scheduledDate === null ? null : new Date(scheduledDate).toISOString(),
  }),
});

// The same changes as stored in the cache: timestamps instead of Dates.
const toCachedChanges = ({scheduledDate, ...rest}: TaskChanges) => ({
  ...rest,
  ...(scheduledDate !== undefined && {
    scheduledDate:
      scheduledDate === null ? null : new Date(scheduledDate).getTime(),
  }),
});

const inRange = ({fromDate, toDate}: CompassRange, day: string) =>
  day >= fromDate && (!toDate || day <= toDate);

export const api = createApi({
  reducerPath: 'api',
  baseQuery: baseQueryWithReauth,
  tagTypes: ['Compass', 'Task', 'Integrations', 'Virtues'],
  endpoints: builder => ({
    // ---- compass ----

    // Entries with creationDate in [fromDate, toDate], oldest first.
    getCompass: builder.query<Compass[], CompassRange>({
      query: ({fromDate, toDate}) => ({
        url: 'compass',
        params: toDate ? {fromDate, toDate} : {fromDate},
      }),
      transformResponse: (res: unknown) =>
        Array.isArray(res) ? (res as Compass[]) : [],
      providesTags: ['Compass'],
    }),

    // Upserts a whole day's entry. The saved entry is written into every
    // cached range that covers its day, so other screens stay in sync
    // without refetching while the user is still editing.
    saveCompass: builder.mutation<Compass, Compass>({
      query: entry => ({url: 'compass', method: 'POST', body: entry}),
      onQueryStarted: async (_entry, {dispatch, getState, queryFulfilled}) => {
        let saved: Compass;
        try {
          saved = (await queryFulfilled).data;
        } catch {
          return;
        }
        upsertCachedCompass(dispatch, getState, saved);
      },
    }),

    // ---- tasks ----

    // All of the user's tasks, newest first.
    getTasks: builder.query<Task[], void>({
      query: () => 'tasks',
      transformResponse: (res: unknown) =>
        Array.isArray(res) ? (res as TaskDto[]).map(toTask) : [],
      providesTags: ['Task'],
    }),

    createTask: builder.mutation<Task, TaskChanges & {title: string}>({
      query: data => ({url: 'tasks', method: 'POST', body: toTaskBody(data)}),
      transformResponse: (dto: TaskDto) => toTask(dto),
      onQueryStarted: async (_data, {dispatch, queryFulfilled}) => {
        try {
          const {data: task} = await queryFulfilled;
          dispatch(
            api.util.updateQueryData('getTasks', undefined, draft => {
              draft.unshift(task);
            }),
          );
        } catch {
          // The caller shows the error.
        }
      },
    }),

    // Applied on screen straight away and rolled back if the API rejects it.
    updateTask: builder.mutation<Task, {id: string; changes: TaskChanges}>({
      query: ({id, changes}) => ({
        url: `tasks/${id}`,
        method: 'PATCH',
        body: toTaskBody(changes),
      }),
      transformResponse: (dto: TaskDto) => toTask(dto),
      onQueryStarted: async ({id, changes}, {dispatch, queryFulfilled}) => {
        const patch = dispatch(
          api.util.updateQueryData('getTasks', undefined, draft => {
            const task = draft.find(t => t.id === id);
            if (task) {
              Object.assign(task, toCachedChanges(changes));
            }
          }),
        );
        try {
          const {data: saved} = await queryFulfilled;
          dispatch(
            api.util.updateQueryData('getTasks', undefined, draft => {
              const index = draft.findIndex(t => t.id === saved.id);
              if (index !== -1) {
                draft[index] = saved;
              }
            }),
          );
        } catch {
          patch.undo();
        }
      },
    }),

    // Removed on screen straight away. If the delete fails, reload from the
    // API so the screen matches what the server has.
    deleteTask: builder.mutation<void, string>({
      query: id => ({url: `tasks/${id}`, method: 'DELETE'}),
      onQueryStarted: async (id, {dispatch, queryFulfilled}) => {
        dispatch(
          api.util.updateQueryData('getTasks', undefined, draft =>
            draft.filter(t => t.id !== id),
          ),
        );
        try {
          await queryFulfilled;
        } catch {
          dispatch(api.util.invalidateTags(['Task']));
        }
      },
    }),

    // ---- virtues ----

    // The user's saved virtues; empty until they have onboarded.
    getVirtues: builder.query<{virtues: string[]}, void>({
      query: () => 'me/virtues',
      providesTags: ['Virtues'],
    }),

    // ---- integrations ----

    // Interest in Garmin/COROS only; nothing is linked to either yet.
    getIntegrations: builder.query<Integrations, void>({
      query: () => 'me/integrations',
      providesTags: ['Integrations'],
    }),

    saveIntegrations: builder.mutation<
      Integrations,
      Pick<Integrations, 'interested'>
    >({
      query: body => ({url: 'me/integrations', method: 'PUT', body}),
      invalidatesTags: ['Integrations'],
    }),

    // ---- account ----

    // Saves profile fields collected outside the Google flow (native
    // sign-up, profile editing). firstName/lastName/phone depend on the
    // KAN-5 backend branch adding them to PATCH /api/me; until that ships
    // the API will likely ignore fields it doesn't know yet.
    updateProfile: builder.mutation<void, ProfileChanges>({
      query: changes => ({url: 'me', method: 'PATCH', body: changes}),
    }),

    // Permanently deletes the account and all of its data on the server.
    deleteAccount: builder.mutation<void, void>({
      query: () => ({url: 'me', method: 'DELETE'}),
    }),
  }),
});

function upsertCachedCompass(
  dispatch: (action: any) => unknown,
  getState: () => any,
  entry: Compass,
) {
  for (const range of api.util.selectCachedArgsForQuery(
    getState(),
    'getCompass',
  )) {
    if (!inRange(range, entry.creationDate)) {
      continue;
    }
    dispatch(
      api.util.updateQueryData('getCompass', range, draft => {
        const index = draft.findIndex(
          e => e.creationDate === entry.creationDate,
        );
        if (index !== -1) {
          draft[index] = entry;
        } else {
          draft.push(entry);
          draft.sort((a, b) => a.creationDate.localeCompare(b.creationDate));
        }
      }),
    );
  }
}

export const {
  useGetCompassQuery,
  useSaveCompassMutation,
  useGetTasksQuery,
  useCreateTaskMutation,
  useUpdateTaskMutation,
  useDeleteTaskMutation,
  useGetVirtuesQuery,
  useGetIntegrationsQuery,
  useSaveIntegrationsMutation,
  useUpdateProfileMutation,
  useDeleteAccountMutation,
} = api;
