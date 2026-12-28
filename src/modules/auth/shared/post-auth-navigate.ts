import {navigationScreenNames} from 'src/utils/navigation-screen-names';
import {NavigationType} from 'src/utils/types';
import {PostAuthResult} from './post-auth-route';

/**
 * Sends the user to the screen for `result`. With `reset` (app relaunch) the
 * screen replaces the whole history; otherwise it is pushed as usual.
 * A signed-out user stays where they are.
 */
export function goToPostAuthStep(
  navigation: NavigationType,
  result: PostAuthResult,
  {reset = false}: {reset?: boolean} = {},
) {
  const {step, devicesAnswered} = result;
  if (step === 'signedOut') {
    return;
  }

  const name = {
    virtues: navigationScreenNames.onboardingFirstStep,
    devices: navigationScreenNames.onboardingDevicesStep,
    done: navigationScreenNames.bottomNavigation,
  }[step];
  const params = {
    source: 'auth',
    // Lets the virtues step skip an already answered devices step.
    ...(step === 'virtues' && devicesAnswered && {devicesAnswered}),
  };

  if (!reset) {
    navigation.navigate({name, params});
    return;
  }

  // These screens sit inside nested navigators; reset the outermost one.
  let root = navigation;
  for (
    let parent = navigation.getParent?.();
    parent;
    parent = parent.getParent?.()
  ) {
    root = parent;
  }
  root.reset({
    index: 0,
    routes: [
      // The dashboard is a root screen; onboarding lives in AuthNavigation.
      step === 'done'
        ? {name, params}
        : {
            name: navigationScreenNames.authNavigation,
            state: {routes: [{name, params}]},
          },
    ],
  });
}
