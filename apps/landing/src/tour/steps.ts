export type TourStep = {
  title: string;
  text: string;
  /** Nombre del archivo en /tour (sin extensión). Son capturas reales con datos demo ficticios. */
  image: string;
  alt: string;
  /** Ruta que se muestra en la barra de direcciones del navegador (solo web). */
  route: string;
};

export const webSteps: TourStep[] = [
  {
    title: 'Todos tus clientes de un vistazo',
    text: 'Objetivo, peso y plan de cada cliente en una sola pantalla, con acceso directo a su ficha.',
    image: 'web-1-clientes',
    alt: 'Lista de clientes del entrenador con su objetivo, peso y plan asignado',
    route: 'clientes',
  },
  {
    title: 'La evolución de cada cliente',
    text: 'Veces hecho, máximo peso y la curva del 1RM estimado de cada ejercicio, para decidir la siguiente carga.',
    image: 'web-2-ficha',
    alt: 'Progreso de un cliente en sentadilla con la gráfica del 1RM estimado',
    route: 'clientes/progreso',
  },
  {
    title: 'Planifica la semana de cada cliente',
    text: 'Pesas, cardio y descansos por día. El cliente lo recibe en su móvil en cuanto lo publicas.',
    image: 'web-3-planificador',
    alt: 'Planificador con la rutina semanal de un cliente',
    route: 'planificador',
  },
  {
    title: 'Tu biblioteca de ejercicios',
    text: 'Busca por nombre o grupo muscular, con imagen y vídeo, y añade tus propios ejercicios.',
    image: 'web-4-ejercicios',
    alt: 'Biblioteca de ejercicios con buscador e imágenes',
    route: 'ejercicios',
  },
  {
    title: 'Calendario de todos tus clientes',
    text: 'Entrenos, tests físicos y llamadas del mes en un único calendario.',
    image: 'web-5-calendario',
    alt: 'Calendario del entrenador con las sesiones de sus clientes',
    route: 'calendario',
  },
  {
    title: 'Reportes semanales de cada cliente',
    text: 'Ánimo, energía, sueño y adherencia declarada de cada semana, con sus comentarios.',
    image: 'web-6-reporte',
    alt: 'Reportes semanales de un cliente con ánimo, energía, sueño y adherencia',
    route: 'clientes/reportes',
  },
];

export const appSteps: TourStep[] = [
  {
    title: 'Check-in al abrir la app',
    text: 'Sueño, motivación y recuperación en unos toques, para que sepas cómo llega a entrenar.',
    image: 'app-1-checkin',
    alt: 'Check-in diario de la app con sueño, motivación y recuperación',
    route: '',
  },
  {
    title: 'Su día, de un vistazo',
    text: 'Lo que toca hoy, su rutina, su nutrición, su progreso y su ánimo, a un toque.',
    image: 'app-2-hoy',
    alt: 'Pantalla de inicio de la app del cliente con la rutina del día',
    route: '',
  },
  {
    title: 'Serie a serie',
    text: 'Objetivo y última marca de cada serie, descanso automático y acceso a vídeo e indicaciones.',
    image: 'app-3-sesion',
    alt: 'Ejercicio en curso con las series, el objetivo y el descanso',
    route: '',
  },
  {
    title: 'Cardio con zonas de pulso',
    text: 'Series y bloques con la zona de frecuencia cardiaca que has marcado.',
    image: 'app-4-cardio',
    alt: 'Sesión de cardio con la zona de frecuencia cardiaca objetivo',
    route: '',
  },
  {
    title: 'Su progreso, ejercicio a ejercicio',
    text: 'Marcas, volumen y 1RM estimado en gráficas claras que motivan a seguir.',
    image: 'app-5-progreso',
    alt: 'Progreso del cliente en un ejercicio con la gráfica del 1RM',
    route: '',
  },
  {
    title: 'Chat con su entrenador',
    text: 'Dudas y comentarios de la sesión, sin mezclarlo con WhatsApp.',
    image: 'app-6-chat',
    alt: 'Chat entre el cliente y su entrenador',
    route: '',
  },
];
