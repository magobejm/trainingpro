/** Título del formulario de agenda: alta o edición, nunca las dos a la vez. */
export function calendarEditorTitleKey(editingExisting: boolean): 'coachWorkspace.editEvent' | 'coachWorkspace.newEvent' {
  return editingExisting ? 'coachWorkspace.editEvent' : 'coachWorkspace.newEvent';
}
