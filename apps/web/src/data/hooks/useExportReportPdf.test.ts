// @vitest-environment jsdom
import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { REVOKE_DELAY_MS, useExportReportPdfMutation } from './useExportReportPdf';

const mocks = vi.hoisted(() => ({
  getBlob: vi.fn(),
}));

vi.mock('./use-api-auth', () => ({
  useAuth: () => ({ accessToken: 'tok', activeRole: 'coach', userId: 'u1' }),
}));

vi.mock('../api-client', () => ({
  createApiClient: () => ({
    getBlob: mocks.getBlob,
  }),
}));

function TestExporter(): React.JSX.Element {
  const mutation = useExportReportPdfMutation();
  return React.createElement(
    'button',
    {
      onClick: () => mutation.mutate({ clientId: 'c1', from: '2026-04-01', to: '2026-04-07' }),
      type: 'button',
    },
    'export',
  );
}

describe('useExportReportPdfMutation', () => {
  const origCreate = Object.getOwnPropertyDescriptor(URL, 'createObjectURL');
  const origRevoke = Object.getOwnPropertyDescriptor(URL, 'revokeObjectURL');

  beforeEach(() => {
    mocks.getBlob.mockResolvedValue({
      blob: new Blob(['%PDF-1.4'], { type: 'application/pdf' }),
      contentDisposition: 'attachment; filename="client-report.pdf"',
    });
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    if (origCreate) Object.defineProperty(URL, 'createObjectURL', origCreate);
    if (origRevoke) Object.defineProperty(URL, 'revokeObjectURL', origRevoke);
    vi.restoreAllMocks();
  });

  it('defers URL.revokeObjectURL until REVOKE_DELAY_MS has elapsed', async () => {
    const createMock = vi.fn(() => 'blob:pdf-report');
    const revokeMock = vi.fn();
    Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: createMock, writable: true });
    Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: revokeMock, writable: true });
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);

    const client = new QueryClient();
    render(React.createElement(QueryClientProvider, { client }, React.createElement(TestExporter)));

    vi.useFakeTimers();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'export' }));
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(createMock).toHaveBeenCalledTimes(1);
    expect(revokeMock).not.toHaveBeenCalled();

    vi.advanceTimersByTime(REVOKE_DELAY_MS - 1);
    expect(revokeMock).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    expect(revokeMock).toHaveBeenCalledWith('blob:pdf-report');
  });
});
