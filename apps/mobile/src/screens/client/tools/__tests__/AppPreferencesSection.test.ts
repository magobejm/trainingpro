import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { useClientPreferencesStore } from '../../../../store/client-preferences.store';
import { AppPreferencesSection } from '../AppPreferencesSection';

type ButtonProps = {
  accessibilityState?: { selected?: boolean };
  children?: React.ReactNode;
  onPress?: () => void;
};

const buttons: Array<{ label: string; onPress?: () => void; selected?: boolean }> = [];
const switches: Array<{ onValueChange?: (value: boolean) => void; testID?: string; value?: boolean }> = [];

function extractText(node: React.ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(extractText).join('');
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) return extractText(node.props.children);
  return '';
}

jest.mock('react-native', () => {
  const react = jest.requireActual<typeof import('react')>('react');
  const element = ({ children }: { children?: React.ReactNode }) => react.createElement('div', null, children);
  return {
    Linking: { openSettings: jest.fn() },
    Platform: { OS: 'web' },
    Pressable: (props: ButtonProps) => {
      buttons.push({
        label: extractText(props.children),
        onPress: props.onPress,
        selected: props.accessibilityState?.selected,
      });
      return react.createElement('button', null, props.children);
    },
    StyleSheet: { create: (styles: unknown) => styles },
    Switch: (props: { onValueChange?: (value: boolean) => void; testID?: string; value?: boolean }) => {
      switches.push(props);
      return react.createElement('input', { type: 'checkbox' });
    },
    Text: element,
    View: element,
  };
});

jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
jest.mock('../../../../data/use-push-registration', () => ({
  toggleDevicePushNotifications: jest.fn().mockResolvedValue('enabled'),
}));
jest.mock('../../../../data/hooks/useChatPresence', () => ({
  useChatPresencePreferenceQuery: () => ({ data: { showOnlineStatus: true }, isLoading: false }),
  useSetChatPresencePreferenceMutation: () => ({ isPending: false, mutate: jest.fn() }),
}));
jest.mock('../../../../store/auth.store', () => ({
  useAuthStore: (selector: (s: { accessToken: null; activeRole: 'client' }) => unknown) =>
    selector({ accessToken: null, activeRole: 'client' }),
}));

beforeEach(() => {
  buttons.length = 0;
  switches.length = 0;
  useClientPreferencesStore.getState().setWeightUnit('kg');
  useClientPreferencesStore.getState().setDistanceUnit('km');
  useClientPreferencesStore.getState().setThemeMode('light');
  useClientPreferencesStore.getState().setCardView(false);
});

describe('AppPreferencesSection', () => {
  it('renders interactive unit and theme selectors without Coming Soon', () => {
    const html = renderToStaticMarkup(React.createElement(AppPreferencesSection));
    expect(html).toContain('mobile.client.tools.unitsLabel');
    expect(html).toContain('mobile.client.tools.weightUnitLabel');
    expect(html).toContain('mobile.client.tools.distanceUnitLabel');
    expect(html).toContain('mobile.client.tools.unitKg');
    expect(html).toContain('mobile.client.tools.unitLb');
    expect(html).toContain('mobile.client.tools.unitKm');
    expect(html).toContain('mobile.client.tools.unitMi');
    expect(html).toContain('mobile.client.tools.themeLabel');
    expect(html).toContain('mobile.client.tools.themeHint');
    expect(html).toContain('mobile.client.tools.themeLight');
    expect(html).toContain('mobile.client.tools.themeDark');
    expect(html).toContain('mobile.client.tools.themeSystem');
    expect(html).toContain('mobile.client.tools.cardViewLabel');
    expect(html).toContain('mobile.client.tools.cardViewHint');
    expect(html).toContain('chat.presence.privacyToggleLabel');
    expect(html).not.toContain('mobile.client.tools.comingSoon');

    expect(buttons.find((b) => b.label === 'mobile.client.tools.unitKg')?.selected).toBe(true);
    expect(buttons.find((b) => b.label === 'mobile.client.tools.unitKm')?.selected).toBe(true);
    expect(buttons.find((b) => b.label === 'mobile.client.tools.themeLight')?.selected).toBe(false);
    expect(buttons.find((b) => b.label === 'mobile.client.tools.themeDark')?.selected).toBe(false);
    expect(buttons.find((b) => b.label === 'mobile.client.tools.themeSystem')?.selected).toBe(true);

    buttons.find((b) => b.label === 'mobile.client.tools.unitLb')?.onPress?.();
    buttons.find((b) => b.label === 'mobile.client.tools.unitMi')?.onPress?.();
    buttons.find((b) => b.label === 'mobile.client.tools.themeDark')?.onPress?.();

    expect(useClientPreferencesStore.getState().weightUnit).toBe('lb');
    expect(useClientPreferencesStore.getState().distanceUnit).toBe('mi');
    expect(useClientPreferencesStore.getState().themeMode).toBe('dark');

    buttons.find((b) => b.label === 'mobile.client.tools.themeSystem')?.onPress?.();
    expect(useClientPreferencesStore.getState().themeMode).toBe('system');

    const cardSwitch = switches.find((s) => s.testID === 'card-view-preference');
    expect(cardSwitch?.value).toBe(false);
    cardSwitch?.onValueChange?.(true);
    expect(useClientPreferencesStore.getState().cardView).toBe(true);
  });
});
