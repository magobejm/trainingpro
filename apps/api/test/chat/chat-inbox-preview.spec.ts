import { chatInboxPreview } from '../../src/modules/chat/domain/chat-inbox-preview';

describe('chatInboxPreview', () => {
  it('uses the message text when the last message has text', () => {
    expect(
      chatInboxPreview({
        attachmentKind: null,
        text: 'He movido "Pata" a hoy.',
      }),
    ).toBe('He movido "Pata" a hoy.');
  });

  it('uses the attachment kind when the last message has no text', () => {
    expect(chatInboxPreview({ attachmentKind: 'IMAGE', text: null })).toBe('IMAGE');
  });

  it('returns null when there is no last message content', () => {
    expect(chatInboxPreview({ attachmentKind: null, text: '   ' })).toBeNull();
  });
});
