import { CLASES_CONFIG } from '../models/carpa.js';

/**
 * Nómina oficial del Club Orión (DSA Campori 2027 · Edición Omega):
 * - 39 carpas totales (3.00 m × 2.00 m): 15 Varones + 17 Mujeres + 7 Directiva
 * - 14 tendederos-zapateros combinados: 7 Varones + 7 Mujeres (entre carpas de la misma clase)
 */

export const VARONES_CLASSES = [
  { clase: 'compañero', tents: 4, tendederos: 2 },
  { clase: 'explorador', tents: 2, tendederos: 1 },
  { clase: 'pionero', tents: 2, tendederos: 1 },
  { clase: 'excursionista', tents: 5, tendederos: 2 },
  { clase: 'guia', tents: 2, tendederos: 1 }
];

export const MUJERES_CLASSES = [
  { clase: 'compañero', tents: 2, tendederos: 1 },
  { clase: 'explorador', tents: 2, tendederos: 1 },
  { clase: 'pionero', tents: 6, tendederos: 2 },
  { clase: 'excursionista', tents: 4, tendederos: 2 },
  { clase: 'guia', tents: 3, tendederos: 1 }
];

export const DIRECTIVA_COUNT = 7;

/**
 * Construye una secuencia lineal intercalando carpas y tendederos compartidos
 * exactamente entre carpas de la misma clase.
 */
export function buildSectorSequence(type, classGroups) {
  let tentId = 1;
  let tendId = 1;
  const items = [];

  for (const grp of classGroups) {
    const claseNombre = CLASES_CONFIG[grp.clase]?.nombre || grp.clase;
    // Dividir las carpas de esta clase en subgrupos iguales según la cantidad de tendederos
    const tCount = grp.tents;
    const dCount = grp.tendederos;

    if (dCount === 1) {
      // Ej: 2 carpas -> [T, TD, T]; 3 carpas -> [T, T, TD, T]
      const splitIdx = Math.ceil(tCount / 2);
      for (let i = 0; i < tCount; i++) {
        items.push({ kind: 'tent', id: tentId++, type, clase: grp.clase, width: 2.0, depth: 3.0 });
        if (i + 1 === splitIdx) {
          items.push({
            kind: 'tendedero',
            id: tendId++,
            type,
            clase: grp.clase,
            claseNombre,
            sharedCount: tCount,
            width: 1.15,
            depth: 0.85
          });
        }
      }
    } else if (dCount === 2) {
      // Ej: 4 carpas -> [T, TD, T, T, TD, T]; 5 carpas -> [T, TD, T, T, TD, T, T]; 6 carpas -> [T, T, TD, T, T, TD, T, T]
      const halfTents = Math.floor(tCount / 2);
      const groups = [halfTents, tCount - halfTents];
      groups.forEach((subCount, gIdx) => {
        const splitIdx = Math.max(1, Math.floor(subCount / 2));
        for (let i = 0; i < subCount; i++) {
          items.push({ kind: 'tent', id: tentId++, type, clase: grp.clase, width: 2.0, depth: 3.0 });
          if (i + 1 === splitIdx) {
            items.push({
              kind: 'tendedero',
              id: tendId++,
              type,
              clase: grp.clase,
              claseNombre,
              sharedCount: subCount,
              width: 1.15,
              depth: 0.85
            });
          }
        }
      });
    }
  }

  return items;
}

/**
 * Empaqueta una lista de ítems (carpas y tendederos) en fila horizontal a lo largo de X.
 */
export function packHorizontalRow(items, { startX, z, rotY, direction = 1, gap = 0.22, groupGap = 0.36 }) {
  const placedTents = [];
  const placedTendederos = [];
  let cursor = startX;
  let prevClase = null;

  for (const item of items) {
    if (prevClase && prevClase !== item.clase) {
      cursor += direction * groupGap;
    }
    const halfW = item.width / 2;
    const cx = cursor + direction * halfW;

    if (item.kind === 'tent') {
      placedTents.push({
        id: item.id,
        type: item.type,
        clase: item.clase,
        pos: [Number(cx.toFixed(3)), 0, z],
        rotY
      });
    } else {
      placedTendederos.push({
        id: item.id,
        type: item.type,
        clase: item.clase,
        claseNombre: item.claseNombre,
        sharedCount: item.sharedCount,
        pos: [Number(cx.toFixed(3)), 0, z],
        rotY
      });
    }

    cursor += direction * (item.width + gap);
    prevClase = item.clase;
  }

  return { placedTents, placedTendederos, endX: cursor };
}
