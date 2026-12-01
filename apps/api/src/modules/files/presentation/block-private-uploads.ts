import path from 'node:path';
import type { NextFunction, Request, Response } from 'express';

const BLOCKED_ROOT_SEGMENTS = new Set(['clients', 'chat', 'coaches']);
const MAX_DECODE_ITERATIONS = 3;

export function blockPrivateUploadPaths(request: Request, response: Response, next: NextFunction): void {
  const decoded = decodeUploadPath(request.path || '/');
  if (decoded === null) {
    response.status(404).end();
    return;
  }
  const slashNormalized = decoded.replace(/\\/g, '/');
  if (hasTraversalSegment(slashNormalized)) {
    response.status(404).end();
    return;
  }
  const posixNormalized = path.posix.normalize(slashNormalized);
  if (hasTraversalSegment(posixNormalized)) {
    response.status(404).end();
    return;
  }
  const relative = posixNormalized.replace(/^\/+/, '');
  const firstSegment = (relative.split('/')[0] ?? '').toLowerCase();
  if (BLOCKED_ROOT_SEGMENTS.has(firstSegment)) {
    response.status(404).end();
    return;
  }
  next();
}

function decodeUploadPath(rawPath: string): string | null {
  let current = rawPath;
  if (current.includes('\0')) {
    return null;
  }
  for (let i = 0; i < MAX_DECODE_ITERATIONS; i += 1) {
    let decoded: string;
    try {
      decoded = decodeURIComponent(current);
    } catch {
      return null;
    }
    if (decoded.includes('\0')) {
      return null;
    }
    if (decoded === current) {
      return decoded;
    }
    current = decoded;
  }
  return current;
}

function hasTraversalSegment(pathValue: string): boolean {
  return pathValue.split('/').includes('..');
}
