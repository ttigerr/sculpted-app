import {jest, it, expect, afterAll} from '@jest/globals';
import React from 'react';
import {act, render} from '@testing-library/react-native';
import {useForm} from 'react-hook-form';
import {StyleSheet} from 'react-native';
import {PaperProvider} from 'react-native-paper';
import {theme} from 'src/config/theme';
import TextInput from './index';

jest.mock('src/modules/core/components/icon', () => () => null);
jest.mock(
  'react-native-safe-area-context',
  () => require('react-native-safe-area-context/jest/mock').default,
);

jest.useFakeTimers();
afterAll(() => {
  jest.clearAllTimers();
});

let form: ReturnType<typeof useForm>;
const Field = ({variant}: {variant?: 'outlined' | 'filled'}) => {
  form = useForm({defaultValues: {email: ''}});
  return <TextInput control={form.control} name="email" variant={variant} />;
};

const outline = (screen: ReturnType<typeof render>) =>
  StyleSheet.flatten(screen.getByTestId('text-input-outline').props.style);

const show = (variant?: 'filled') =>
  render(
    <PaperProvider theme={theme}>
      <Field variant={variant} />
    </PaperProvider>,
  );

const fail = () => act(() => form.setError('email', {message: 'Invalid'}));

it('keeps the outlined look by default, including on error', () => {
  const screen = show();
  const resting = {borderColor: '#606060', backgroundColor: '#00000000'};
  expect(outline(screen)).toMatchObject(resting);

  fail();
  expect(outline(screen)).toMatchObject(resting);
});

it('filled has no resting border and a red one on error', () => {
  const screen = show('filled');
  expect(outline(screen)).toMatchObject({
    borderColor: 'transparent',
    backgroundColor: '#161718',
  });

  fail();
  expect(outline(screen)).toMatchObject({borderColor: '#FF505A'});
});
