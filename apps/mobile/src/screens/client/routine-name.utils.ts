/** Convierte nombres internos como `rutina_1` en un texto legible («Rutina 1»). */
export function humanizeRoutineName(name: string): string {
  const spaced = name.replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!spaced) return name;
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}
