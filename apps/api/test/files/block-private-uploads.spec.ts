import type { NextFunction, Request, Response } from 'express';
import { blockPrivateUploadPaths } from '../../src/modules/files/presentation/block-private-uploads';

describe('blockPrivateUploadPaths', () => {
  it.each([
    '/clients/avatars/a.jpg',
    '/clients',
    '/clients/',
    '/Clients/avatars/a.jpg',
    '/%63lients/avatars/a.jpg',
    '/%2563lients/avatars/a.jpg',
    '/chat/thread-1/a.jpg',
    '/Chat/thread-1/a.jpg',
    '/coaches/coach-1/a.jpg',
    '/Coaches/coach-1/a.jpg',
    '/coaches',
    '/%ZZ/a.jpg',
    '/public/../clients/a.jpg',
    '/public/%2e%2e/clients/a.jpg',
    '/clients\\avatars\\a.jpg',
    '/library/a.jpg\0.png',
    '/library/a.jpg%00.png',
  ])('blocks %s with 404', (uploadPath) => {
    const next = jest.fn();
    const blocked = createResponse();
    blockPrivateUploadPaths(request(uploadPath), blocked.response, next);
    expect(blocked.status).toHaveBeenCalledWith(404);
    expect(next).not.toHaveBeenCalled();
  });

  it.each(['/library/images/coach/a.jpg', '/library/images/coach/a..b.jpg', '/'])(
    'lets public upload path %s through',
    (uploadPath) => {
      const allowed = jest.fn();
      blockPrivateUploadPaths(request(uploadPath), createResponse().response, allowed as NextFunction);
      expect(allowed).toHaveBeenCalled();
    },
  );
});

function request(path: string): Request {
  return { path } as Request;
}

function createResponse(): { response: Response; status: jest.Mock } {
  const status = jest.fn().mockReturnThis();
  const end = jest.fn();
  return { response: { end, status } as unknown as Response, status };
}
