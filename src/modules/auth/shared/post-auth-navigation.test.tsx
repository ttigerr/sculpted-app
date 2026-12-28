// The relaunch reset and the onboarding params against real React Navigation
// navigators, nested the same way as src/navigation.
import {jest, it, expect} from '@jest/globals';
import React from 'react';
import {act, render} from '@testing-library/react-native';
import {
  createNavigationContainerRef,
  createNavigatorFactory,
  NavigationContainer,
  StackRouter,
  useNavigationBuilder,
} from '@react-navigation/native';
import {goToPostAuthStep} from './post-auth-navigate';
import {PostAuthResult} from './post-auth-route';
import useOnboardingFirstStep from 'src/modules/auth/onboarbing/screens/first-step/useOnboardingFirst';

jest.mock('react-native-toast-message', () => ({
  __esModule: true,
  default: {show: jest.fn()},
}));
jest.mock('src/config/api/services/compass-service', () => ({
  compassService: {
    getUserCompass: jest.fn(async () => []),
    postCompass: jest.fn(async () => ({})),
  },
}));

// A bare stack: the real router and builder, without native views.
const TestStack = ({children, initialRouteName}: any) => {
  const {state, descriptors, NavigationContent} = useNavigationBuilder(
    StackRouter,
    {children, initialRouteName},
  );
  return (
    <NavigationContent>
      {state.routes.map(route => (
        <React.Fragment key={route.key}>
          {descriptors[route.key].render()}
        </React.Fragment>
      ))}
    </NavigationContent>
  );
};
const Stack = createNavigatorFactory(TestStack)();

let login: any;
let firstStep: ReturnType<typeof useOnboardingFirstStep>;
let current: any;

const Login = ({navigation}: any) => {
  login = navigation;
  return null;
};
const FirstStep = (props: any) => {
  current = props.navigation;
  firstStep = useOnboardingFirstStep(props);
  return null;
};
const Other = ({navigation}: any) => {
  current = navigation;
  return null;
};

const Auth = () => (
  <Stack.Navigator initialRouteName="Login">
    <Stack.Screen name="Login" component={Login} />
    <Stack.Screen name="OnboardingFirstStep" component={FirstStep} />
    <Stack.Screen name="OnboardingDevicesStep" component={Other} />
    <Stack.Screen name="OnboardingSecondStep" component={Other} />
  </Stack.Navigator>
);

const start = (result: PostAuthResult) => {
  const ref = createNavigationContainerRef<any>();
  render(
    <NavigationContainer ref={ref}>
      <Stack.Navigator initialRouteName="AuthNavigation">
        <Stack.Screen name="AuthNavigation" component={Auth} />
        <Stack.Screen name="BottomNavigation" component={Other} />
      </Stack.Navigator>
    </NavigationContainer>,
  );
  act(() => goToPostAuthStep(login, result, {reset: true}));
  return ref;
};

const names = (state: any) => state.routes.map((route: any) => route.name);

const submitVirtues = async () => {
  for (const virtue of ['A', 'B', 'C']) {
    act(() => firstStep.toggleChip(virtue));
  }
  await act(async () => {
    await firstStep.onSubmit();
  });
};

it.each([
  ['virtues' as const, 'OnboardingFirstStep'],
  ['devices' as const, 'OnboardingDevicesStep'],
])('resets %s to %s with nothing to go back to', (step, screen) => {
  const root = start({step}).getRootState();

  expect(names(root)).toEqual(['AuthNavigation']);
  expect(names(root.routes[0].state)).toEqual([screen]);
  expect(current.canGoBack()).toBe(false);
});

it('resets done to the dashboard with nothing to go back to', () => {
  const root = start({step: 'done'}).getRootState();

  expect(names(root)).toEqual(['BottomNavigation']);
  expect(root.routes[0].params).toEqual({source: 'auth'});
  expect(current.canGoBack()).toBe(false);
});

it.each([
  [true, 'OnboardingSecondStep'],
  [false, 'OnboardingDevicesStep'],
])(
  'after the virtues step, devicesAnswered=%s leads to %s',
  async (devicesAnswered, next) => {
    const ref = start({step: 'virtues', devicesAnswered});

    await submitVirtues();

    const auth = ref.getRootState().routes[0].state;
    expect(names(auth)).toEqual(['OnboardingFirstStep', next]);
  },
);
