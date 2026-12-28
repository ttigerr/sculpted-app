import {jest, it, expect} from '@jest/globals';
import {goToPostAuthStep} from './post-auth-navigate';

const makeNavigation = () => ({
  navigate: jest.fn(),
  goBack: jest.fn(),
  push: jest.fn(),
  dispatch: jest.fn(),
  reset: jest.fn(),
  setOptions: jest.fn(),
});

// A screen inside a nested navigator: reset must target the outermost one.
const makeNested = () => {
  const root = makeNavigation();
  const nested = {...makeNavigation(), getParent: () => root};
  return {root, nested};
};

it.each([
  [
    {step: 'virtues' as const, devicesAnswered: false},
    {name: 'OnboardingFirstStep', params: {source: 'auth'}},
  ],
  [
    {step: 'virtues' as const, devicesAnswered: true},
    {
      name: 'OnboardingFirstStep',
      params: {source: 'auth', devicesAnswered: true},
    },
  ],
  [
    {step: 'devices' as const, devicesAnswered: false},
    {name: 'OnboardingDevicesStep', params: {source: 'auth'}},
  ],
])('resets to %j inside AuthNavigation', (result, route) => {
  const {root, nested} = makeNested();

  goToPostAuthStep(nested, result, {reset: true});

  expect(root.reset).toHaveBeenCalledWith({
    index: 0,
    routes: [{name: 'AuthNavigation', state: {routes: [route]}}],
  });
  expect(nested.reset).not.toHaveBeenCalled();
  expect(nested.navigate).not.toHaveBeenCalled();
});

it('resets to the dashboard as a root screen when done', () => {
  const {root, nested} = makeNested();

  goToPostAuthStep(
    nested,
    {step: 'done', devicesAnswered: true},
    {reset: true},
  );

  expect(root.reset).toHaveBeenCalledWith({
    index: 0,
    routes: [{name: 'BottomNavigation', params: {source: 'auth'}}],
  });
});

it('pushes with the object navigate overload without reset', () => {
  const navigation = makeNavigation();

  goToPostAuthStep(navigation, {step: 'done'}, {reset: false});

  expect(navigation.navigate).toHaveBeenCalledWith({
    name: 'BottomNavigation',
    params: {source: 'auth'},
  });
  expect(navigation.reset).not.toHaveBeenCalled();
});

it('stays put when signed out', () => {
  const navigation = makeNavigation();

  goToPostAuthStep(navigation, {step: 'signedOut'}, {reset: true});

  expect(navigation.navigate).not.toHaveBeenCalled();
  expect(navigation.reset).not.toHaveBeenCalled();
});
