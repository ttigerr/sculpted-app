export type Provider = 'garmin' | 'coros';

// Which providers the user says they are interested in. Nothing is linked to
// any provider yet.
export type Integrations = {
  answered: boolean;
  interested: Provider[];
};
