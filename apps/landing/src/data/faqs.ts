export type FaqItem = {
  question: string;
  answer: string;
};

export const faqs: readonly FaqItem[] = [
  {
    question: '¿Qué cuenta como cliente activo?',
    answer: 'Se cobra el máximo de clientes activos que tengas en el mes. Los archivados no cuentan.',
  },
  {
    question: '¿Mis clientes pagan algo?',
    answer: 'No. La app es gratuita para ellos; solo paga el entrenador.',
  },
  {
    question: '¿Hay app para iPhone?',
    answer:
      'En el iPhone se usa desde el navegador, con el correo que te da tu entrenador. No hay ficha en la App Store: esa es la forma de usarla, y puedes añadirla a la pantalla de inicio.',
  },
  {
    question: '¿Es seguro instalar el APK?',
    answer:
      'Descargas la app de TrainerPro, un APK firmado de unos 95 MB. No está en Google Play, así que Android pide permiso para instalar desde este origen.',
  },
  {
    question: '¿Dónde se guardan los datos?',
    answer: 'Las fotos y adjuntos de tus clientes son privados y solo se sirven con enlaces firmados que caducan.',
  },
];
