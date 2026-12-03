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
    answer: 'De momento no hay app en la App Store: se usa desde el navegador del iPhone.',
  },
  {
    question: '¿Es seguro instalar el APK?',
    answer: 'Es la misma app que usan los entrenadores; Android pide permiso porque no viene de Google Play.',
  },
  {
    question: '¿Dónde se guardan los datos?',
    answer: 'Las fotos y adjuntos de tus clientes son privados y solo se sirven con enlaces firmados que caducan.',
  },
];
