import { describe, expect, it } from 'vitest';
import { chatInboxRows, formatChatInboxTime } from './chat-inbox-rows';

const t = (key: string) => key;

describe('chatInboxRows', () => {
  it('shows last message, time and unread instead of objective, email and plan', () => {
    const rows = chatInboxRows(
      [
        {
          clientId: 'cinco',
          lastMessageAt: '2026-12-18T06:36:12.858Z',
          lastMessagePreview: 'He movido "Pata" a hoy.',
          name: 'Cliente Cinco',
          unread: true,
        },
      ],
      t,
      'es',
      new Date('2026-12-22T08:00:00.000Z'),
    );

    expect(rows).toEqual([
      {
        clientId: 'cinco',
        lastMessage: 'He movido "Pata" a hoy.',
        name: 'Cliente Cinco',
        timeLabel: '18 dic 2026',
        unread: true,
        unreadLabel: 'coach.chat.unread',
      },
    ]);
    expect(JSON.stringify(rows)).not.toContain('Plan asignado');
    expect(JSON.stringify(rows)).not.toContain('@');
  });

  it('shows an empty preview when the conversation has no messages', () => {
    const rows = chatInboxRows(
      [
        {
          clientId: 'circuito',
          lastMessageAt: null,
          lastMessagePreview: null,
          name: 'Circuito Prueba',
          unread: false,
        },
      ],
      t,
      'es',
      new Date('2026-12-22T08:00:00.000Z'),
    );

    expect(rows[0]?.lastMessage).toBe('coach.chat.noMessages');
    expect(rows[0]?.timeLabel).toBe('');
    expect(rows[0]?.unread).toBe(false);
  });
});

describe('formatChatInboxTime', () => {
  it('shows the hour when the last message is from today', () => {
    expect(formatChatInboxTime('2026-12-22T07:36:00.000Z', 'es', new Date('2026-12-22T10:00:00.000Z'))).toMatch(
      /^\d{2}:\d{2}$/,
    );
  });
});
