import { BadRequestException } from '@nestjs/common';

const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const QUICKTIME_ATOMS = new Set(['ftyp', 'moov', 'mdat', 'free', 'wide', 'skip']);

const MIME_ALIASES: Record<string, string> = {
  'audio/mp3': 'audio/mpeg',
  'audio/wave': 'audio/wav',
  'audio/x-m4a': 'audio/mp4',
  'audio/x-wav': 'audio/wav',
  'image/jpg': 'image/jpeg',
  'image/pjpeg': 'image/jpeg',
};

const MAGIC_VALIDATORS: Record<string, (buf: Buffer) => boolean> = {
  'application/pdf': isPdf,
  'audio/aac': isAac,
  'audio/mp4': isMp4Ftyp,
  'audio/mpeg': isMp3,
  'audio/ogg': isOgg,
  'audio/wav': isWav,
  'audio/webm': isWebm,
  'image/jpeg': isJpeg,
  'image/png': isPng,
  'image/webp': isWebp,
  'video/mp4': isMp4Ftyp,
  'video/ogg': isOgg,
  'video/quicktime': isQuicktime,
  'video/webm': isWebm,
};

/**
 * Validates that a file buffer's magic bytes match its declared MIME type.
 * Throws BadRequestException on empty, unsupported, or spoofed payloads.
 */
export function validateFileMagicBytes(buffer: Buffer | undefined, mimeType: string, message?: string): void {
  if (!buffer || buffer.length === 0) {
    throw new BadRequestException(message ?? 'Invalid or empty file');
  }
  const normalized = normalizeMime(mimeType);
  const validator = MAGIC_VALIDATORS[normalized];
  if (!validator || !validator(buffer)) {
    throw new BadRequestException(message ?? 'File content does not match declared file type');
  }
}

function normalizeMime(rawMime: string): string {
  const base = rawMime.split(';')[0]?.trim().toLowerCase() ?? '';
  return MIME_ALIASES[base] ?? base;
}

function isJpeg(buf: Buffer): boolean {
  return buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
}

function isPng(buf: Buffer): boolean {
  return buf.length >= PNG_MAGIC.length && buf.subarray(0, PNG_MAGIC.length).equals(PNG_MAGIC);
}

function isWebp(buf: Buffer): boolean {
  return (
    buf.length >= 12 && buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP'
  );
}

function isPdf(buf: Buffer): boolean {
  return buf.length >= 5 && buf.subarray(0, 5).toString('ascii') === '%PDF-';
}

function isMp4Ftyp(buf: Buffer): boolean {
  return buf.length >= 8 && buf.subarray(4, 8).toString('ascii') === 'ftyp';
}

function isQuicktime(buf: Buffer): boolean {
  return buf.length >= 8 && QUICKTIME_ATOMS.has(buf.subarray(4, 8).toString('ascii'));
}

function isWebm(buf: Buffer): boolean {
  return buf.length >= 4 && buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3;
}

function isOgg(buf: Buffer): boolean {
  return buf.length >= 4 && buf.subarray(0, 4).toString('ascii') === 'OggS';
}

function isWav(buf: Buffer): boolean {
  return (
    buf.length >= 12 && buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WAVE'
  );
}

function isMp3(buf: Buffer): boolean {
  const hasId3 = buf.length >= 3 && buf.subarray(0, 3).toString('ascii') === 'ID3';
  const hasSync = buf.length >= 2 && buf[0] === 0xff && ((buf[1] ?? 0) & 0xe0) === 0xe0;
  return hasId3 || hasSync;
}

function isAac(buf: Buffer): boolean {
  const hasAdts = buf.length >= 2 && buf[0] === 0xff && ((buf[1] ?? 0) & 0xf6) === 0xf0;
  const hasAdif = buf.length >= 4 && buf.subarray(0, 4).toString('ascii') === 'ADIF';
  return hasAdts || hasAdif || isMp4Ftyp(buf);
}
