import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MORE_SECTIONS, MoreScreen } from '../MoreScreen';

const mockPressables: Array<{ children: React.ReactNode; onPress: () => void }> = [];

jest.mock('react-native', () => {
  const react = jest.requireActual<typeof import('react')>('react');
  const element = ({ children }: { children?: React.ReactNode }) => react.createElement('div', null, children);
  return {
    Pressable: (props: { children: React.ReactNode; onPress: () => void }) => {
      mockPressables.push(props);
      return react.createElement('button', null, props.children);
    },
    ScrollView: element,
    Text: element,
    View: element,
  };
});
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
jest.mock('../client-shell.styles', () => ({ useClientShellStyles: () => ({}) }));
jest.mock('../../../health/HealthConnectRow', () => ({
  HealthConnectRow: () => reactHealth('Health Connect'),
}));
jest.mock('../../../health/WearablesSection', () => ({
  WearablesSection: () => reactHealth('Garmin Polar Strava'),
}));
jest.mock('../../../features/coach/CoachUi', () => ({
  CoachButton: (props: { label: string; onPress: () => void }) => {
    mockPressables.push({ children: props.label, onPress: props.onPress });
    const react = jest.requireActual<typeof import('react')>('react');
    return react.createElement('button', null, props.label);
  },
}));
const mockLogout = jest.fn();
jest.mock('../../../data/hooks/useAuthMutations', () => ({
  useLogout: () => mockLogout,
}));

function reactHealth(label: string) {
  const react = jest.requireActual<typeof import('react')>('react');
  return react.createElement('div', null, label);
}

describe('MoreScreen sections', () => {
  beforeEach(() => {
    mockPressables.length = 0;
  });

  it('groups menu rows into Entrenamiento, Salud and Cuenta', () => {
    expect(MORE_SECTIONS.map((section) => section.id)).toEqual(['training', 'health', 'account']);
    expect(MORE_SECTIONS[0]?.items.map((item) => item.id)).toEqual(['calendar', 'planning', 'library', 'volume']);
    expect(MORE_SECTIONS[1]?.items.map((item) => item.id)).toEqual(['measures', 'physicalTests', 'incidents']);
    expect(MORE_SECTIONS[2]?.items.map((item) => item.id)).toEqual(['tools', 'password', 'help', 'glossary', 'notes']);
  });

  it('renders the three headings and keeps each row opening the same destination', () => {
    const onNavigate = jest.fn();
    const html = renderToStaticMarkup(React.createElement(MoreScreen, { onNavigate }));
    const training = html.indexOf('mobile.client.more.training');
    const health = html.indexOf('mobile.client.more.health');
    const account = html.indexOf('mobile.client.more.account');
    expect(training).toBeGreaterThan(-1);
    expect(health).toBeGreaterThan(training);
    expect(account).toBeGreaterThan(health);
    expect(html.indexOf('mobile.client.more.calendar')).toBeGreaterThan(training);
    expect(html.indexOf('mobile.client.more.calendar')).toBeLessThan(health);
    expect(html.indexOf('Health Connect')).toBeGreaterThan(health);
    expect(html.indexOf('Garmin Polar Strava')).toBeGreaterThan(html.indexOf('Health Connect'));
    expect(html.indexOf('Garmin Polar Strava')).toBeLessThan(account);
    expect(html.indexOf('mobile.client.more.tools')).toBeGreaterThan(account);

    const calendar = mockPressables.find((card) =>
      renderToStaticMarkup(React.createElement(React.Fragment, null, card.children)).includes('mobile.client.more.calendar'),
    );
    expect(calendar).toBeDefined();
    calendar!.onPress();
    expect(onNavigate).toHaveBeenCalledWith('calendar');
  });

  it('shows Cerrar sesión at the end of Más and signs the client out', () => {
    mockLogout.mockClear();
    const html = renderToStaticMarkup(React.createElement(MoreScreen, { onNavigate: jest.fn() }));
    expect(html.indexOf('mobile.shell.logout')).toBeGreaterThan(html.indexOf('mobile.client.more.notes'));
    const logout = mockPressables.find((card) =>
      renderToStaticMarkup(React.createElement(React.Fragment, null, card.children)).includes('mobile.shell.logout'),
    );
    expect(logout).toBeDefined();
    logout!.onPress();
    expect(mockLogout).toHaveBeenCalledTimes(1);
  });
});
