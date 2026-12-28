import {theme} from 'src/config/theme';
export const onboardingTenses = [
  ' Honesty',
  'Integrity',
  'Courage',
  'Compassion',
  'Respect',
  'Responsibility',
  'Perseverance',
  'Humility',
  'Kindness',
  'Grateful',
  'Patience',
  'Discipline',
  'Generosity',
  'Forgivness',
  'Joyfulness',
  'Loyalty',
  'Wisdom',
  'Empathy',
  'Diligence',
  'Dedication',
];

export const secondaryGradientColorList = [
  {
    offset: '0%',
    color: theme.colors.gradientBackgroundTopSecondary,
    opacity: '1',
  },
  {offset: '87%', color: theme.colors.background, opacity: '1'},
  {offset: '100%', color: theme.colors.background, opacity: '1'},
];

export const tertiaryGradientColorList = [
  {
    offset: '0%',
    color: theme.colors.gradientBackgroundTopTertiary,
    opacity: '1',
  },
  {offset: '80%', color: theme.colors.background, opacity: '1'},
  {offset: '100%', color: theme.colors.background, opacity: '1'},
];

export const integrationProviders = [
  {id: 'garmin', label: 'Garmin'},
  {id: 'coros', label: 'COROS'},
] as const;
