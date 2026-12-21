import { todayISO, parseISO, toISODate } from './utils';

const daysBefore = (n) => {
  const d = parseISO(todayISO());
  d.setDate(d.getDate() - n);
  return toISODate(d);
};

/** Dos entradas de ejemplo para ver el diseño desde el primer momento. */
export function seedEntries() {
  const now = new Date().toISOString();
  return [
    {
      id: 'ejemplo-sueno',
      type: 'dream',
      title: 'El río entre los olivos',
      date: daysBefore(1),
      description:
        'Caminaba por un campo de olivos al amanecer. Escuchaba agua corriendo, pero no la veía. Al seguir el sonido encontré un río muy claro y una voz suave me dijo: «No temas cruzar, el agua no te cubrirá». Crucé descalza y del otro lado había una mesa servida bajo un árbol florecido.',
      interpretation:
        'Siento que el Señor me invita a confiar en una decisión que me da miedo. El río habla de su provisión en medio del cambio (Isaías 43:2).',
      tags: ['Paz', 'Dirección', 'Promesa'],
      favorite: true,
      sample: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'ejemplo-versiculo',
      type: 'verse',
      reference: 'Salmos 23:1-2',
      text:
        'Jehová es mi pastor; nada me faltará. En lugares de delicados pastos me hará descansar; junto a aguas de reposo me pastoreará.',
      reflection:
        'Él me guía a descansar antes de que yo sepa que lo necesito. Mi parte es seguirle.',
      status: 'learning',
      tags: ['Paz'],
      date: todayISO(),
      favorite: false,
      reviewCount: 0,
      sample: true,
      createdAt: now,
      updatedAt: now,
    },
  ];
}
