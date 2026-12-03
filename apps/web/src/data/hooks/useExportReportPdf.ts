import { useMutation } from '@tanstack/react-query';
import { createApiClient } from '../api-client';
import { useAuth } from './use-api-auth';

type ExportReportPdfInput = {
  clientId: string;
  from: string;
  to: string;
};

export function useExportReportPdfMutation() {
  const auth = useAuth();
  return useMutation({
    mutationFn: (input: ExportReportPdfInput) => downloadReportPdf(auth, input),
  });
}

async function downloadReportPdf(auth: ReturnType<typeof useAuth>, input: ExportReportPdfInput): Promise<void> {
  if (!auth) {
    throw new Error('Missing authenticated context');
  }
  const result = await createApiClient(auth).getBlob('/reports/export/pdf', {
    clientId: input.clientId,
    from: input.from,
    to: input.to,
  });
  const fileName = resolveFileName(result.contentDisposition);
  triggerDownload(result.blob, fileName);
}

function resolveFileName(contentDisposition: null | string): string {
  if (!contentDisposition) {
    return 'weekly-report.pdf';
  }
  const match = /filename="?([^";]+)"?/.exec(contentDisposition);
  return match?.[1] ?? 'weekly-report.pdf';
}

export const REVOKE_DELAY_MS = 10_000;

function triggerDownload(blob: Blob, fileName: string): void {
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(objectUrl), REVOKE_DELAY_MS);
}
