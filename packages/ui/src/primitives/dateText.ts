const TYPED_DATE = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/;
const DIGITS_DATE = /^(\d{2})(\d{2})(\d{4})$/;

/** 'YYYY-MM-DD' -> 'dd/mm/aaaa'; cualquier otra cosa se muestra vacía. */
export function formatDateText(value: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  return match ? `${match[3]}/${match[2]}/${match[1]}` : '';
}

export function isCompleteDateText(text: string): boolean {
  return TYPED_DATE.test(text.trim()) || DIGITS_DATE.test(text.trim());
}

/** 'dd/mm/aaaa' (o ddmmaaaa) -> 'YYYY-MM-DD'; null si está incompleta, no existe o queda fuera de rango. */
export function parseDateText(text: string, min?: string, max?: string): null | string {
  const match = TYPED_DATE.exec(text.trim()) ?? DIGITS_DATE.exec(text.trim());
  if (!match) return null;
  const [day, month, year] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  if (year < 1000 || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  const iso = date.toISOString().slice(0, 10);
  if ((min && iso < min) || (max && iso > max)) return null;
  return iso;
}
