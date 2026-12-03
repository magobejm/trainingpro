// @vitest-environment jsdom
import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Text } from 'react-native';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Modal } from '@trainerpro/ui';
import { Drawer } from './Drawer';

afterEach(() => {
  cleanup();
});

describe('Drawer and Modal accessibility', () => {
  it('renders Drawer with dialog role, aria-modal, aria-label, and closes on backdrop press', () => {
    const onClose = vi.fn();
    render(
      <Drawer closeLabel={'Cerrar menú'} onClose={onClose} visible>
        <Text>{'Menú lateral'}</Text>
      </Drawer>,
    );

    const dialog = screen.getByRole('dialog', { name: 'Cerrar menú' });
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(dialog.getAttribute('aria-label')).toBe('Cerrar menú');
    expect(screen.getByText('Menú lateral')).toBeTruthy();

    const backdrop = screen.getByRole('button', { name: 'Cerrar menú' });
    fireEvent.click(backdrop);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('renders Modal with dialog role, aria-modal, aria-labelledby linked to title, and close button', () => {
    const onClose = vi.fn();
    render(
      <Modal closeLabel={'Cerrar ventana'} onClose={onClose} title={'Detalles del cliente'} visible>
        <Text>{'Contenido'}</Text>
      </Modal>,
    );

    const dialog = screen.getByRole('dialog', { name: 'Detalles del cliente' });
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    const labelledBy = dialog.getAttribute('aria-labelledby');
    expect(labelledBy).toBeTruthy();

    const heading = screen.getByText('Detalles del cliente');
    expect(heading.id).toBe(labelledBy);

    const closeButton = screen.getByRole('button', { name: 'Cerrar ventana' });
    fireEvent.click(closeButton);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
