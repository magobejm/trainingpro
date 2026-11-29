import type { ShellRoute } from '../../layout/usePersistentShellRoute';
import { normalizeSearch } from '../../utils/normalize-search';

export type HelpLocale = 'es' | 'en';
export type HelpCopy = { title: string; summary: string; needs: string; steps: string[]; result: string; keywords: string };
export type HelpTopic = { id: string; routes: ShellRoute[]; copy: Record<HelpLocale, HelpCopy>; terms?: string[] };

export const helpTopics: HelpTopic[] = [
  {
    id: 'clients',
    routes: ['coach.clients', 'coach.progress'],
    copy: {
      es: {
        title: 'Dar de alta un cliente',
        summary: 'Prepara su ficha antes de asignarle un plan.',
        needs: 'Los datos del cliente y una plaza disponible en tu organización.',
        steps: [
          'Abre Clientes y utiliza la acción de alta.',
          'Completa los datos y guarda la ficha. Revisa objetivos y datos de salud antes de planificar.',
          'Abre su ficha para consultar el progreso, la planificación y el chat.',
        ],
        result: 'El cliente aparece en tu lista y puedes preparar su entrenamiento.',
        keywords: 'alta invitar deportista ficha perfil contacto',
      },
      en: {
        title: 'Add a client',
        summary: 'Prepare their profile before assigning a plan.',
        needs: 'Client details and an available place in your organization.',
        steps: [
          'Open Clients and choose the add action.',
          'Complete and save the profile. Review goals and health information before planning.',
          'Open the profile to access progress, planning and chat.',
        ],
        result: 'The client appears in your list, ready for training planning.',
        keywords: 'add invite athlete profile contact',
      },
    },
  },
  {
    id: 'routines',
    routes: ['coach.routine.planner', 'coach.warmup.planner'],
    terms: ['rir', 'rpe'],
    copy: {
      es: {
        title: 'Crear una rutina',
        summary: 'Construye una plantilla que puedas reutilizar.',
        needs: 'Los ejercicios y la distribución de días que quieres preparar.',
        steps: [
          'Abre el planificador de rutinas y prepara los días de entrenamiento.',
          'Añade ejercicios y revisa series, repeticiones, cargas y descansos.',
          'Consulta la vista previa disponible y guarda la plantilla.',
          'Para que un cliente la reciba, continúa con la guía de asignación.',
        ],
        result: 'La plantilla queda guardada en tu biblioteca. La asignación se realiza desde el flujo del cliente.',
        keywords: 'crear guardar plantilla series repeticiones carga descanso RIR RPE pesas calentamiento',
      },
      en: {
        title: 'Create a routine',
        summary: 'Build a reusable template.',
        needs: 'The exercises and training days you want to prepare.',
        steps: [
          'Open the routine planner and prepare the training days.',
          'Add exercises and review sets, reps, loads and rest periods.',
          'Check the available preview and save the template.',
          'Continue with the assignment guide to deliver it to a client.',
        ],
        result: 'The template is saved in your library. Assignment happens in the client workflow.',
        keywords: 'create save template sets reps load rest RIR RPE strength warmup',
      },
    },
  },
  {
    id: 'assignment',
    routes: ['coach.library.routines', 'coach.library.warmups'],
    copy: {
      es: {
        title: 'Asignar y sustituir una rutina',
        summary: 'Entrega una plantilla a un cliente y comprueba su planificación.',
        needs: 'Un cliente creado y una plantilla guardada.',
        steps: [
          'Desde la ficha del cliente, abre su planificación o la selección de rutinas.',
          'Selecciona la plantilla y revisa el cliente, los días y el contenido antes de confirmar.',
          'Si ya tiene una rutina, revisa el resumen de sustitución y su efecto en los entrenamientos futuros.',
          'Comprueba la rutina asignada y el calendario del cliente después de guardar.',
        ],
        result:
          'El cliente dispone de la rutina asignada. La revisión previa permite comprobar qué planificación futura se sustituye.',
        keywords: 'asignar sustituir publicar entregar cliente plantilla planificación cambios',
      },
      en: {
        title: 'Assign or replace a routine',
        summary: 'Deliver a template to a client and verify their schedule.',
        needs: 'An existing client and a saved template.',
        steps: [
          'Open planning or routine selection from the client profile.',
          'Select a template and review the client, days and content before confirming.',
          'For an existing routine, review the replacement summary and its effect on future workouts.',
          'Check the assigned routine and client calendar after saving.',
        ],
        result: 'The client has the assigned routine. The preview explains which future planning is replaced.',
        keywords: 'assign replace publish deliver client template planning changes',
      },
    },
  },
  {
    id: 'calendar',
    routes: ['coach.calendar'],
    copy: {
      es: {
        title: 'Planificar en el calendario',
        summary: 'Comprueba las sesiones previstas y su distribución.',
        needs: 'Un cliente con su rutina preparada.',
        steps: [
          'Abre Calendario y selecciona el cliente o la vista de todos.',
          'Consulta las sesiones del periodo y abre el día que quieras revisar.',
          'Usa las acciones de planificación disponibles y comprueba las fechas antes de guardar.',
        ],
        result: 'Las sesiones previstas quedan visibles en el calendario para su seguimiento.',
        keywords: 'agenda calendario fecha sesión día semana mes planificar',
      },
      en: {
        title: 'Plan in the calendar',
        summary: 'Check scheduled workouts and their distribution.',
        needs: 'A client with a prepared routine.',
        steps: [
          'Open Calendar and select a client or the all-clients view.',
          'Review the workouts in the period and open the relevant day.',
          'Use the available planning actions and check the dates before saving.',
        ],
        result: 'Scheduled workouts are visible in the calendar for review.',
        keywords: 'agenda calendar date session day week month schedule',
      },
    },
  },
  {
    id: 'today',
    routes: ['coach.home'],
    copy: {
      es: {
        title: 'Revisar pendientes desde Hoy',
        summary: 'Atiende a los clientes y deja anotado cuándo volver a revisarlos.',
        needs: 'Clientes con actividad o seguimientos pendientes.',
        steps: [
          'Revisa las categorías de Hoy y abre el cliente, mensaje o incidencia que quieras atender.',
          'Responde o realiza el ajuste desde su pantalla correspondiente.',
          'En la ficha, utiliza Volver a revisar para guardar una fecha y una nota.',
          'Al llegar la fecha, el seguimiento aparece en Hoy. Complétalo cuando hayas realizado la revisión.',
        ],
        result: 'Puedes retomar revisiones y atender los avisos con su contexto.',
        keywords: 'hoy pendientes seguimiento revisar avisos incidencias mensajes adherencia ánimo',
      },
      en: {
        title: 'Review pending work from Today',
        summary: 'Attend to clients and schedule when to review them again.',
        needs: 'Clients with activity or pending follow-ups.',
        steps: [
          'Review Today categories and open the relevant client, message or incident.',
          'Reply or make the adjustment in its screen.',
          'Use Review again in the client profile to save a date and note.',
          'The follow-up appears in Today when due. Complete it after the review.',
        ],
        result: 'You can resume reviews and handle alerts with their context.',
        keywords: 'today pending followup review alerts incidents messages adherence mood',
      },
    },
  },
  {
    id: 'library',
    routes: ['coach.library.unified'],
    copy: {
      es: {
        title: 'Usar la biblioteca de ejercicios',
        summary: 'Localiza ejercicios y prepara indicaciones para tus clientes.',
        needs: 'El ejercicio o tipo de actividad que quieras utilizar.',
        steps: [
          'Abre Biblioteca y selecciona la categoría adecuada.',
          'Busca por nombre y combina los filtros disponibles.',
          'Consulta el detalle, el vídeo y las indicaciones antes de elegir el ejercicio.',
          'Usa las acciones de creación o copia para preparar elementos propios cuando lo necesites.',
        ],
        result: 'Los ejercicios seleccionados pueden utilizarse en tus rutinas.',
        keywords: 'biblioteca ejercicios buscar filtro vídeo imagen copiar crear movilidad cardio',
      },
      en: {
        title: 'Use the exercise library',
        summary: 'Find exercises and prepare instructions for your clients.',
        needs: 'The exercise or activity type you want to use.',
        steps: [
          'Open Library and choose the appropriate category.',
          'Search by name and combine available filters.',
          'Review details, video and instructions before choosing an exercise.',
          'Use create or copy actions to prepare your own items when needed.',
        ],
        result: 'Selected exercises can be used in your routines.',
        keywords: 'library exercises search filter video image copy create mobility cardio',
      },
    },
  },
  {
    id: 'nutrition',
    routes: ['coach.nutrition', 'coach.library.foods'],
    copy: {
      es: {
        title: 'Preparar un plan de nutrición',
        summary: 'Organiza el plan alimentario del cliente.',
        needs: 'La ficha del cliente y sus objetivos y consideraciones alimentarias.',
        steps: [
          'Abre Nutrición y selecciona el cliente al que vas a atender.',
          'Prepara el plan con los alimentos, cantidades y comidas que correspondan.',
          'Revisa las consideraciones y utiliza la vista previa del cliente antes de guardar.',
          'Consulta el plan y su adherencia en las revisiones posteriores.',
        ],
        result: 'El cliente dispone de un plan alimentario que puedes revisar con sus registros.',
        keywords: 'nutrición alimentación dieta comidas alimento cantidades adherencia',
      },
      en: {
        title: 'Prepare a nutrition plan',
        summary: 'Organize the client’s meal plan.',
        needs: 'The client profile, goals and dietary considerations.',
        steps: [
          'Open Nutrition and select the client.',
          'Prepare the plan with the appropriate foods, quantities and meals.',
          'Review considerations and use the client preview before saving.',
          'Review the plan and adherence during later follow-ups.',
        ],
        result: 'The client has a meal plan you can review alongside their logs.',
        keywords: 'nutrition food diet meals quantities adherence',
      },
    },
  },
];

export function helpLocale(language: string): HelpLocale {
  return language.startsWith('es') ? 'es' : 'en';
}
export function findHelpTopic(id: string | null): HelpTopic | undefined {
  return helpTopics.find((topic) => topic.id === id);
}
export function helpTopicForRoute(route: ShellRoute): HelpTopic | undefined {
  return helpTopics.find((topic) => topic.routes.includes(route));
}
export function searchHelpTopics(query: string, locale: HelpLocale): HelpTopic[] {
  const words = query.split(/\s+/).map(normalizeSearch).filter(Boolean);
  return helpTopics.filter((topic) => {
    const copy = topic.copy[locale];
    const text = normalizeSearch(
      [copy.title, copy.summary, copy.needs, ...copy.steps, copy.result, copy.keywords].join(' '),
    );
    return words.every((word) => text.includes(word));
  });
}
