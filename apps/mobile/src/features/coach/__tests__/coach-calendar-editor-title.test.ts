import { coachWorkspaceLocale } from '../../../i18n/coach-workspace.locale';
import { calendarEditorTitleKey } from '../coach-calendar-editor-title';

describe('calendar create and edit labels', () => {
  it('names the main action and the empty form Crear evento', () => {
    const es = coachWorkspaceLocale('es');
    expect(es['coachWorkspace.newEvent']).toBe('Crear evento');
    expect(calendarEditorTitleKey(false)).toBe('coachWorkspace.newEvent');
  });

  it('names the existing event form Editar evento', () => {
    const es = coachWorkspaceLocale('es');
    expect(es['coachWorkspace.editEvent']).toBe('Editar evento');
    expect(calendarEditorTitleKey(true)).toBe('coachWorkspace.editEvent');
  });
});
