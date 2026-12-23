/** Formats a bar value with a Spanish decimal comma when the number is not an integer. */
export function formatBarsChartValue(value: number): string {
  return new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 }).format(value);
}
