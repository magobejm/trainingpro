import { groupChatTimeline, isAppChatNotice } from '../chat-notices';
import type { ChatMessage } from '../http/chat';

const at = (id: string, createdAt: string, text: string | null, extra: Partial<ChatMessage> = {}): ChatMessage => ({
  attachments: [],
  callProposal: null,
  createdAt,
  expiresAt: '2099-01-01T00:00:00Z',
  id,
  senderRole: 'CLIENT',
  senderSubject: 'client',
  text,
  threadId: 'thread',
  ...extra,
});

describe('isAppChatNotice', () => {
  it('detects session, move, measurement, photo and exercise notices', () => {
    expect(isAppChatNotice(at('1', '2026-12-01T10:00:00Z', 'RPE de la sesión registrado: 7.5/10 (Muy duro).'))).toBe(true);
    expect(
      isAppChatNotice(
        at('2', '2026-12-01T10:00:00Z', 'He movido "Pata" a hoy. Estaba planificado para el 18 de diciembre.'),
      ),
    ).toBe(true);
    expect(
      isAppChatNotice(
        at(
          '3',
          '2026-12-01T10:00:00Z',
          'He empezado "Día 2" y no había ningún entrenamiento pendiente de ese día, así que lo he registrado en el calendario.',
        ),
      ),
    ).toBe(true);
    expect(isAppChatNotice(at('4', '2026-12-01T10:00:00Z', 'He actualizado mis medidas: peso 70 kg.'))).toBe(true);
    expect(isAppChatNotice(at('5', '2026-12-01T10:00:00Z', 'He subido una foto de progreso (frente).'))).toBe(true);
    expect(
      isAppChatNotice(
        at('6', '2026-12-01T10:00:00Z', '💬 Comentario sobre el ejercicio:\n📅 Fecha: 01/12/2026\n🎯 Ejercicio: Sentadilla'),
      ),
    ).toBe(true);
    expect(
      isAppChatNotice(
        at('7', '2026-12-01T10:00:00Z', '⚠️ Incidencia reportada:\n📅 Fecha: 01/12/2026\n🎯 Ejercicio: Press'),
      ),
    ).toBe(true);
  });

  it('keeps a person message and a call proposal as conversation', () => {
    expect(isAppChatNotice(at('8', '2026-12-01T10:00:00Z', 'Hoy me ha costado la sentadilla'))).toBe(false);
    expect(
      isAppChatNotice(
        at('9', '2026-12-01T10:00:00Z', null, {
          callProposal: {
            date: '2026-12-02',
            id: 'call',
            initiatedBy: 'CLIENT',
            lastProposedBy: 'CLIENT',
            proposedTime: '18:00',
            status: 'pending',
          },
        }),
      ),
    ).toBe(false);
  });
});

describe('groupChatTimeline', () => {
  it('keeps person messages together and collapses four same-day RPE notices into one activity row', () => {
    const items = groupChatTimeline([
      at('a', '2026-12-01T09:00:00Z', 'Buenos días'),
      at('b', '2026-12-01T10:00:00Z', 'RPE de la sesión registrado: 7/10 (Duro).'),
      at('c', '2026-12-01T11:00:00Z', 'RPE de la sesión registrado: 7.5/10 (Muy duro).'),
      at('d', '2026-12-01T12:00:00Z', '¿Puedes mirar la técnica?'),
      at('e', '2026-12-01T13:00:00Z', 'RPE de la sesión registrado: 8/10 (Muy duro).'),
      at('f', '2026-12-01T14:00:00Z', 'RPE de la sesión registrado: 6/10 (Moderado).'),
    ]);
    expect(items.map((item) => item.kind)).toEqual(['message', 'message', 'notices']);
    expect(items[0]).toMatchObject({ kind: 'message', message: { id: 'a' } });
    expect(items[1]).toMatchObject({ kind: 'message', message: { id: 'd' } });
    expect(items[2]).toMatchObject({
      kind: 'notices',
      id: 'notices-2026-12-01',
      messages: [{ id: 'b' }, { id: 'c' }, { id: 'e' }, { id: 'f' }],
    });
  });

  it('keeps notices from different days in separate activity rows', () => {
    const items = groupChatTimeline([
      at('a', '2026-12-01T10:00:00Z', 'RPE de la sesión registrado: 7/10 (Duro).'),
      at('b', '2026-12-02T10:00:00Z', 'He movido "Pata" a hoy. Estaba planificado para el 18 de diciembre.'),
    ]);
    expect(items).toHaveLength(2);
    expect(items[0]).toMatchObject({ kind: 'notices', id: 'notices-2026-12-01', messages: [{ id: 'a' }] });
    expect(items[1]).toMatchObject({ kind: 'notices', id: 'notices-2026-12-02', messages: [{ id: 'b' }] });
  });
});
