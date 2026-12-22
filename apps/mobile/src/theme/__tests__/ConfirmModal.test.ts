import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ConfirmModal } from '../ConfirmModal';

const mockModalProps: Array<Record<string, unknown>> = [];
const mockPressables: Array<{ children?: React.ReactNode; onPress?: () => void; testID?: string }> = [];

jest.mock('react-native', () => {
  const react = jest.requireActual<typeof import('react')>('react');
  return {
    Modal: (props: Record<string, unknown> & { children?: React.ReactNode }) => {
      mockModalProps.push(props);
      return react.createElement(
        'div',
        { 'data-animation': props.animationType, 'data-testid': 'rn-modal' },
        props.children,
      );
    },
    Pressable: (props: { children?: React.ReactNode; onPress?: () => void; testID?: string }) => {
      mockPressables.push(props);
      return react.createElement('button', { 'data-testid': props.testID }, props.children);
    },
    StyleSheet: { absoluteFill: { bottom: 0, left: 0, position: 'absolute', right: 0, top: 0 }, create: (s: unknown) => s },
    Text: ({ children }: { children?: React.ReactNode }) => react.createElement('span', null, children),
    View: ({ children, testID }: { children?: React.ReactNode; testID?: string }) =>
      react.createElement('div', { 'data-testid': testID }, children),
  };
});

jest.mock('../theme', () => ({
  useThemedStyles: (factory: (t: Record<string, unknown>) => unknown) => factory({}),
}));

beforeEach(() => {
  mockModalProps.length = 0;
  mockPressables.length = 0;
});

describe('ConfirmModal single-dialog rendering (#281)', () => {
  it('returns null without mounting Modal when visible is false', () => {
    const html = renderToStaticMarkup(
      React.createElement(ConfirmModal, {
        cancelLabel: 'No, volver',
        confirmLabel: 'Sí, continuar',
        message: 'Se moverá Pierna del martes a hoy.',
        onCancel: jest.fn(),
        onConfirm: jest.fn(),
        question: '¿Quieres cambiar la planificación?',
        title: 'Cambio de planificación',
        visible: false,
      }),
    );
    expect(html).toBe('');
    expect(mockModalProps).toHaveLength(0);
  });

  it('renders a single non-animated modal with blocking backdrop and cancel action', () => {
    const onCancel = jest.fn();
    const onConfirm = jest.fn();
    const html = renderToStaticMarkup(
      React.createElement(ConfirmModal, {
        cancelLabel: 'No, volver',
        confirmLabel: 'Sí, continuar',
        message: 'Se moverá Pierna del martes a hoy.',
        onCancel,
        onConfirm,
        question: '¿Quieres cambiar la planificación?',
        title: 'Cambio de planificación',
        visible: true,
      }),
    );

    expect(mockModalProps).toHaveLength(1);
    expect(mockModalProps[0]?.animationType).toBe('none');
    expect(html).toContain('data-testid="confirm-modal-backdrop"');
    expect(html).toContain('data-testid="confirm-modal-sheet"');
    expect(html.match(/Cambio de planificación/g)).toHaveLength(1);
    expect(html.match(/Se moverá Pierna del martes a hoy\./g)).toHaveLength(1);
    expect(html.match(/No, volver/g)).toHaveLength(1);
    expect(html.match(/Sí, continuar/g)).toHaveLength(1);

    const cancelButton = mockPressables.find((item) =>
      renderToStaticMarkup(React.createElement(React.Fragment, null, item.children)).includes('No, volver'),
    );
    expect(cancelButton?.onPress).toBeDefined();
    cancelButton!.onPress!();
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onConfirm).not.toHaveBeenCalled();
  });
});
