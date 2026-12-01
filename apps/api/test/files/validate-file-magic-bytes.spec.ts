import { BadRequestException } from '@nestjs/common';
import { validateFileMagicBytes } from '../../src/modules/files/domain/validate-file-magic-bytes';

const JPEG_BYTES = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
const PNG_BYTES = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
const WEBP_BYTES = Buffer.concat([Buffer.from('RIFF'), Buffer.from([0x24, 0, 0, 0]), Buffer.from('WEBP')]);
const PDF_BYTES = Buffer.from('%PDF-1.7\n');
const MP4_BYTES = Buffer.concat([Buffer.from([0, 0, 0, 0x18]), Buffer.from('ftypisom')]);
const WEBM_BYTES = Buffer.from([0x1a, 0x45, 0xdf, 0xa3, 0x9f]);
const OGG_BYTES = Buffer.from('OggS\x00\x02');
const WAV_BYTES = Buffer.concat([Buffer.from('RIFF'), Buffer.from([0x24, 0, 0, 0]), Buffer.from('WAVE')]);
const MP3_ID3_BYTES = Buffer.from('ID3\x03\x00');
const MP3_SYNC_BYTES = Buffer.from([0xff, 0xfb, 0x90, 0x00]);
const AAC_ADTS_BYTES = Buffer.from([0xff, 0xf1, 0x50, 0x80]);

describe('validateFileMagicBytes', () => {
  it.each([
    ['image/jpeg', JPEG_BYTES],
    ['image/jpg', JPEG_BYTES],
    ['image/png', PNG_BYTES],
    ['image/webp', WEBP_BYTES],
    ['application/pdf', PDF_BYTES],
    ['video/mp4', MP4_BYTES],
    ['audio/mp4', MP4_BYTES],
    ['video/quicktime', MP4_BYTES],
    ['video/webm', WEBM_BYTES],
    ['audio/webm', WEBM_BYTES],
    ['audio/ogg', OGG_BYTES],
    ['audio/wav', WAV_BYTES],
    ['audio/mpeg', MP3_ID3_BYTES],
    ['audio/mpeg', MP3_SYNC_BYTES],
    ['audio/aac', AAC_ADTS_BYTES],
  ])('accepts valid %s magic bytes', (mimeType, buffer) => {
    expect(() => validateFileMagicBytes(buffer, mimeType)).not.toThrow();
  });

  it('rejects empty or missing buffers', () => {
    expect(() => validateFileMagicBytes(undefined, 'image/png')).toThrow(BadRequestException);
    expect(() => validateFileMagicBytes(Buffer.alloc(0), 'image/png')).toThrow(BadRequestException);
  });

  it('rejects spoofed text or HTML payloads masquerading as images or PDFs', () => {
    const html = Buffer.from('<!doctype html><script>alert(1)</script>');
    expect(() => validateFileMagicBytes(html, 'image/png')).toThrow(BadRequestException);
    expect(() => validateFileMagicBytes(html, 'image/jpeg')).toThrow(BadRequestException);
    expect(() => validateFileMagicBytes(html, 'image/webp')).toThrow(BadRequestException);
    expect(() => validateFileMagicBytes(html, 'application/pdf')).toThrow(BadRequestException);
  });

  it('rejects mismatched MIME type and file signature', () => {
    expect(() => validateFileMagicBytes(JPEG_BYTES, 'image/png')).toThrow(BadRequestException);
    expect(() => validateFileMagicBytes(PNG_BYTES, 'image/jpeg')).toThrow(BadRequestException);
    expect(() => validateFileMagicBytes(WAV_BYTES, 'image/webp')).toThrow(BadRequestException);
    expect(() => validateFileMagicBytes(WEBP_BYTES, 'audio/wav')).toThrow(BadRequestException);
  });
});
