export type RequestLogEvent = {
  durationMs: number;
  errorMessage?: string;
  errorName?: string;
  message?: string;
  method: string;
  module: string;
  prismaCode?: string;
  requestId: string;
  route: string;
  stack?: string;
  status: number;
};

export function writeRequestLog(event: RequestLogEvent): void {
  const line: Record<string, number | string> = {
    durationMs: event.durationMs,
    method: event.method,
    module: event.module,
    requestId: event.requestId,
    route: event.route,
    status: event.status,
  };
  if (event.message !== undefined) {
    line.message = event.message;
  }
  if (event.errorName !== undefined) {
    line.errorName = event.errorName;
  }
  if (event.errorMessage !== undefined) {
    line.errorMessage = event.errorMessage;
  }
  if (event.prismaCode !== undefined) {
    line.prismaCode = event.prismaCode;
  }
  if (event.stack !== undefined) {
    line.stack = event.stack;
  }
  process.stdout.write(`${JSON.stringify(line)}\n`);
}

export function publicLogMessage(message: unknown): string | undefined {
  return sanitizeLogText(message, 500);
}

export function sanitizeLogText(value: unknown, maxLength: number): string | undefined {
  const text = messageText(value);
  if (!text) {
    return undefined;
  }
  const scrubbed = text
    .replace(/bearer\s+\S+/gi, 'bearer [redacted]')
    .replace(/:\/\/[^@\s]+@/g, '://[redacted]@')
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[redacted-email]')
    .replace(/\b(password|secret|token|apiKey)\s*[:=]\s*\S+/gi, '$1=[redacted]');
  return scrubbed.length > maxLength ? `${scrubbed.slice(0, maxLength)}…` : scrubbed;
}

function messageText(message: unknown): string | undefined {
  if (typeof message === 'string' && message.trim()) {
    return message;
  }
  if (!Array.isArray(message)) {
    return undefined;
  }
  const text = message.filter((item) => typeof item === 'string').join('; ');
  return text.length > 0 ? text : undefined;
}
