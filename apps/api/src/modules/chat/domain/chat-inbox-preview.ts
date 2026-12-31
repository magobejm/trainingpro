const ATTACHMENT_KINDS = new Set(['AUDIO', 'IMAGE', 'PDF', 'VIDEO']);

export function chatInboxPreview(input: { attachmentKind: null | string; text: null | string }): null | string {
  const text = input.text?.trim() ?? '';
  if (text) return text;
  if (input.attachmentKind && ATTACHMENT_KINDS.has(input.attachmentKind)) return input.attachmentKind;
  return null;
}
