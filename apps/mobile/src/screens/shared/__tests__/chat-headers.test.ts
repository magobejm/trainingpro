import { DARK, LIGHT } from '../../../theme/light';
import { createChatHeaderStyles, resolveChatInterlocutorName } from '../ChatHeaders';

jest.mock('react-native', () => ({
  StyleSheet: { create: (s: unknown) => s },
  Text: () => null,
  View: () => null,
}));
jest.mock('@trainerpro/ui', () => ({ Banner: () => null }), { virtual: true });
jest.mock('../../../theme/theme', () => ({
  useThemedStyles: (factory: (theme: typeof LIGHT) => unknown) => factory(LIGHT),
}));

describe('ChatHeaders', () => {
  it('resolves interlocutor name with explicit prop > peerName > fallback', () => {
    expect(resolveChatInterlocutorName('Ana Coach', 'Laura Pérez', 'Tu coach')).toBe('Ana Coach');
    expect(resolveChatInterlocutorName('   ', 'Laura Pérez', 'Tu coach')).toBe('Laura Pérez');
    expect(resolveChatInterlocutorName(undefined, '  Carlos Gómez  ', 'Tu coach')).toBe('Carlos Gómez');
    expect(resolveChatInterlocutorName(undefined, '   ', 'Tu coach')).toBe('Tu coach');
    expect(resolveChatInterlocutorName(undefined, null, 'Tu coach')).toBe('Tu coach');
  });

  it('uses app card header styling instead of emerald background in light and dark themes', () => {
    for (const theme of [LIGHT, DARK]) {
      const styles = createChatHeaderStyles(theme);
      expect(styles.embeddedHeader.backgroundColor).toBe(theme.bgCard);
      expect(styles.embeddedHeader.backgroundColor).not.toBe(theme.emeraldBg);
      expect(styles.embeddedHeader.borderBottomColor).toBe(theme.border);
      expect(styles.embeddedCoachName.color).toBe(theme.textStrong);
      expect(styles.embeddedOnline.color).toBe(theme.textMuted);
      expect(styles.embeddedAvatar.backgroundColor).toBe(theme.accentSoft);
      expect(styles.embeddedAvatarIcon.color).toBe(theme.accentText);
    }
  });
});
