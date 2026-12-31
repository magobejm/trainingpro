/** Textos traducidos que necesita DateTimeField de tipo fecha. */
export function dateFieldLabels(t: (key: string) => string): { pickerLabel: string; placeholder: string } {
  return { pickerLabel: t('common.openDatePicker'), placeholder: t('common.datePlaceholder') };
}
