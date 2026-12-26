import {useCallback} from 'react';
import moment from 'moment';
import Toast from 'react-native-toast-message';
import {Task} from 'src/utils/types';
import {
  TaskChanges,
  useCreateTaskMutation,
  useDeleteTaskMutation,
  useGetTasksQuery,
  useUpdateTaskMutation,
} from 'src/store/api/api';
import {TOAST_SAVE_ERROR_CONFIG} from 'src/consts/constants';

// The day a task belongs to: its scheduled day, or the day it was created
// if it has no schedule.
export const taskDay = (task: Task) =>
  moment(task.scheduledDate ?? task.creationDate);

// Completed tasks first, otherwise keep the API's newest-first order.
export const completedFirst = (a: Task, b: Task) => {
  if (a.isCompleted === b.isCompleted) {
    return 0;
  }
  return a.isCompleted ? -1 : 1;
};

const NO_TASKS: Task[] = [];

const showSaveError = () => Toast.show(TOAST_SAVE_ERROR_CONFIG);

// Resolves to true on success; failures show a message and resolve to false.
const reportResult = (request: Promise<unknown>) =>
  request.then(
    () => true,
    () => {
      showSaveError();
      return false;
    },
  );

// The signed-in user's tasks from GET /api/tasks, shared by every to-do
// screen through the RTK Query cache, so ticking a task on one screen
// updates the others.
const useTasks = () => {
  const {
    data: tasks = NO_TASKS,
    isLoading,
    isError,
    refetch,
  } = useGetTasksQuery();
  const [createTask] = useCreateTaskMutation();
  const [updateTask] = useUpdateTaskMutation();
  const [deleteTask] = useDeleteTaskMutation();

  const addTask = useCallback(
    (data: TaskChanges & {title: string}) =>
      reportResult(createTask(data).unwrap()),
    [createTask],
  );

  const changeTask = useCallback(
    (task: Task, changes: TaskChanges) =>
      reportResult(updateTask({id: task.id, changes}).unwrap()),
    [updateTask],
  );

  const removeTasks = useCallback(
    async (ids: string[]) => {
      if (ids.length === 0) {
        return true;
      }
      const results = await Promise.allSettled(
        ids.map(id => deleteTask(id).unwrap()),
      );
      // A failed delete reloads the list (see the deleteTask endpoint).
      if (results.every(r => r.status === 'fulfilled')) {
        return true;
      }
      showSaveError();
      return false;
    },
    [deleteTask],
  );

  return {
    tasks,
    isLoading,
    hasError: isError,
    addTask,
    changeTask,
    removeTasks,
    reload: refetch,
  };
};

export default useTasks;
