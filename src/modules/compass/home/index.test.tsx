// Mock deps before imports
jest.mock('@env', () => ({}));

// Capture the setSelectedDate prop passed to DayPicker so tests can trigger date changes.
let capturedSetSelectedDate: ((d: any) => void) | null = null;
jest.mock('src/modules/todo/components/day-picker', () => ({
  __esModule: true,
  default: ({setSelectedDate}: any) => {
    capturedSetSelectedDate = setSelectedDate;
    return null;
  },
}));

// Capture setValue props from CompassItem so tests can trigger handleChange.
const capturedSetValues: Array<(v: number) => void> = [];
jest.mock('../components/compass-item-card', () => ({
  __esModule: true,
  default: ({setValue}: any) => {
    capturedSetValues.push(setValue);
    return null;
  },
}));

jest.mock('../components/compass-info-card', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('src/modules/core/components/wrapper/MainWrapper', () => ({
  __esModule: true,
  default: ({children}: any) => children,
}));
jest.mock('src/modules/core/ui-library', () => ({
  Separator: () => null,
  Text: () => null,
}));
jest.mock('src/modules/core/components/back-button', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('src/consts/arrays', () => ({tertiaryGradientColorList: []}));
jest.mock('react-native-responsive-fontsize', () => ({
  RFValue: (n: number) => n,
}));
jest.mock('moment', () => {
  const m: any = (_v?: any) => ({
    format: () => '2024-01-01',
    toISOString: () => '2024-01-01T00:00:00.000Z',
    subtract: () => ({format: () => '2023-12-25'}),
  });
  m.utc = () => ({
    format: () => '2024-01-01',
    toISOString: () => '2024-01-01T00:00:00.000Z',
  });
  return m;
});
jest.mock('src/config/api/services/compass-service', () => ({
  compassService: {
    getUserCompass: jest.fn(),
    postCompass: jest.fn(),
  },
}));

const mockPostData = jest.fn();
jest.mock('src/config/api/hooks/usePost', () => ({
  __esModule: true,
  default: () => ({postData: mockPostData, isSubmitting: false, error: null}),
}));
jest.mock('src/config/api/hooks/useFetch', () => ({
  __esModule: true,
  default: () => ({data: null, isLoading: false, error: null}),
}));

import React from 'react';
import {act, create} from 'react-test-renderer';
import CompassHome from './index';

const mockNavigation = {goBack: jest.fn(), navigate: jest.fn()};
const mockProps = {navigation: mockNavigation} as any;

describe('CompassHome save guard (QA-2)', () => {
  beforeEach(() => {
    mockPostData.mockClear();
    capturedSetSelectedDate = null;
    capturedSetValues.length = 0;
  });

  it('does not call postData on initial mount (no edits made)', () => {
    act(() => {
      create(React.createElement(CompassHome, mockProps));
    });
    // On mount the [selectedDate] effect fires but hasUnsavedChangesRef is false,
    // so postData must NOT be called.
    expect(mockPostData).not.toHaveBeenCalled();
  });

  it('does not call postData when date changes without prior edit', () => {
    act(() => {
      create(React.createElement(CompassHome, mockProps));
    });
    mockPostData.mockClear();

    // Simulate a date tap without any prior handleChange call.
    act(() => {
      capturedSetSelectedDate?.({
        title: 'Mon',
        date: {
          format: () => '2024-01-02',
          toISOString: () => '2024-01-02T00:00:00.000Z',
        },
      });
    });

    expect(mockPostData).not.toHaveBeenCalled();
  });

  it('calls postData exactly once when date changes after the user edits a virtue score', () => {
    act(() => {
      create(React.createElement(CompassHome, mockProps));
    });
    mockPostData.mockClear();

    // Simulate user editing a virtue score via the first CompassItem's setValue.
    act(() => {
      if (capturedSetValues[0]) {
        capturedSetValues[0](5);
      }
    });

    // Now change the date — the guard should fire postData once to save the edit.
    act(() => {
      capturedSetSelectedDate?.({
        title: 'Tue',
        date: {
          format: () => '2024-01-03',
          toISOString: () => '2024-01-03T00:00:00.000Z',
        },
      });
    });

    expect(mockPostData).toHaveBeenCalledTimes(1);
  });
});
