import React from 'react';
import {jest, it, expect} from '@jest/globals';
import {render, screen, fireEvent} from '@testing-library/react-native';
import {PaperProvider} from 'react-native-paper';
import {theme} from 'src/config/theme';
import ProviderOption from './provider-option';

const wrapper = ({children}: {children: React.ReactNode}) => (
  <PaperProvider theme={theme}>{children}</PaperProvider>
);

it('follows the checked prop after mount and reports presses', () => {
  const onToggle = jest.fn();
  const {rerender} = render(
    <ProviderOption label="Garmin" checked={false} onToggle={onToggle} />,
    {wrapper},
  );
  expect(screen.getByRole('checkbox').props.accessibilityState.checked).toBe(
    false,
  );

  rerender(<ProviderOption label="Garmin" checked onToggle={onToggle} />);
  expect(screen.getByRole('checkbox').props.accessibilityState.checked).toBe(
    true,
  );

  fireEvent.press(screen.getByRole('checkbox'));
  expect(onToggle).toHaveBeenCalledTimes(1);
});
