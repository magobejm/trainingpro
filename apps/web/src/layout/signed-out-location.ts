/** Tras cerrar sesión, la barra tiene que quedar en /login, sin el cliente del chat. */
export function signedOutRedirect(pathname: string, search: string): '/login' | null {
  if (pathname === '/login' && search === '') return null;
  return '/login';
}
