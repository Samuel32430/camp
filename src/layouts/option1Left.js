import { VARONES_CLASSES, MUJERES_CLASSES, buildSectorSequence, packHorizontalRow } from './roster.js';

/**
 * OPCIÓN 1: Frente de Acceso Izquierdo (15.00 m — Raya Azul oficial del PDF).
 * - Portada en X = -32.50 m, Z = 0, mirando hacia -X.
 * - Servicios amplios en el frente y Patio de Formación mirando a la portada (-X).
 * - 39 carpas (15 Varones + 17 Mujeres + 7 Directiva) y 14 tendederos a lo largo del lote.
 */
export function getOption1Layout() {
  const varonesSeq = buildSectorSequence('varones', VARONES_CLASSES);
  const mujeresSeq = buildSectorSequence('mujeres', MUJERES_CLASSES);

  // Varones: las 15 carpas + 7 tendederos en línea continua por el borde Norte (Z = -5.75)
  const varonesRow = packHorizontalRow(varonesSeq, {
    startX: -12.2,
    z: -5.75,
    rotY: 0, // Puerta mirando al corredor (+Z)
    direction: 1,
    gap: 0.22,
    groupGap: 0.34
  });

  // Mujeres: Compañero (2+1T), Explorador (2+1T) y Pionero (6+2T) en fila Sur principal (Z = +5.75)
  const mujeresMain = mujeresSeq.filter(i => i.clase === 'compañero' || i.clase === 'explorador' || i.clase === 'pionero');
  const mujeresExc = mujeresSeq.filter(i => i.clase === 'excursionista');
  const mujeresGuia = mujeresSeq.filter(i => i.clase === 'guia');

  const mujeresRowSouth = packHorizontalRow(mujeresMain, {
    startX: -12.2,
    z: 5.75,
    rotY: Math.PI, // Puerta mirando al corredor (-Z)
    direction: 1,
    gap: 0.24,
    groupGap: 0.40
  });

  // Mujeres Excursionista (4+2T) en el borde Sur-Derecho detrás del recorte (Z = +3.25, X ∈ [20.6, 32.0])
  const mujeresRowRecess = packHorizontalRow(mujeresExc, {
    startX: 20.5,
    z: 3.25,
    rotY: Math.PI,
    direction: 1,
    gap: 0.22,
    groupGap: 0.3
  });

  // Mujeres Guía (3+1T) en isla centro-sur (Z = +0.55, X ∈ [9.5, 18.0]) con pasillos > 2.4 m
  const mujeresRowGuia = packHorizontalRow(mujeresGuia, {
    startX: 10.2,
    z: 0.65,
    rotY: 0,
    direction: 1,
    gap: 0.25,
    groupGap: 0.3
  });

  // 7 Carpas de Directiva (3 en transición norte-oeste y 4 en eje central mirando hacia portada)
  const directiva = [
    { id: 1, type: 'directiva', clase: null, pos: [-18.5, 0, -5.75], rotY: 0 },
    { id: 2, type: 'directiva', clase: null, pos: [-16.1, 0, -5.75], rotY: 0 },
    { id: 3, type: 'directiva', clase: null, pos: [-18.5, 0,  5.75], rotY: Math.PI },
    { id: 4, type: 'directiva', clase: null, pos: [-16.1, 0,  5.75], rotY: Math.PI },
    { id: 5, type: 'directiva', clase: null, pos: [-8.5,  0,  0.0],  rotY: -Math.PI / 2 },
    { id: 6, type: 'directiva', clase: null, pos: [-4.5,  0,  0.0],  rotY: -Math.PI / 2 },
    { id: 7, type: 'directiva', clase: null, pos: [-0.5,  0,  0.0],  rotY: -Math.PI / 2 }
  ];

  const carpas = [
    ...varonesRow.placedTents,
    ...mujeresRowSouth.placedTents,
    ...mujeresRowRecess.placedTents,
    ...mujeresRowGuia.placedTents,
    ...directiva
  ];

  const tendederos = [
    ...varonesRow.placedTendederos,
    ...mujeresRowSouth.placedTendederos,
    ...mujeresRowRecess.placedTendederos,
    ...mujeresRowGuia.placedTendederos
  ];

  return {
    id: 'opt1',
    shortLabel: 'Opción 1 · Frente Izq. (15 m)',
    label: 'Opción 1 — Acceso Izquierdo 15.00 m (Raya Azul PDF)',
    accessDesc: 'Portada en borde izquierdo de 15.00 m; Formación y Servicios al frente mirando a la entrada.',
    portada: {
      pos: [-32.5, 0, 0],
      rotY: -Math.PI / 2
    },
    entrance: {
      edgeIndex: 5, // Arista izquierda (-32.5, +7.5) -> (-32.5, -7.5)
      centerRatio: 0.5,
      openingWidth: 10.6
    },
    formacion: {
      x: -21.8,
      z: 0,
      w: 14.4,
      d: 5.8
    },
    servicios: [
      { kind: 'seguridad', pos: [-27.6, 0, -5.6], rotY: 0, w: 2.8, d: 2.5 },
      { kind: 'comunicaciones', pos: [-27.6, 0, 5.6], rotY: Math.PI, w: 3.2, d: 2.6 },
      { kind: 'topico', pos: [-22.6, 0, -5.3], rotY: 0, w: 4.0, d: 3.4 },
      { kind: 'logistica', pos: [-22.6, 0, 5.3], rotY: Math.PI, w: 4.4, d: 3.4 }
    ],
    paths: [
      { x: -31.0, z: 0, w: 4.8, d: 6.0 }, // Acceso portada
      { x: 9.0, z: -2.85, w: 43.0, d: 2.1 }, // Corredor norte
      { x: 1.5, z: 2.95, w: 28.0, d: 2.1 }, // Corredor sur principal
      { x: 25.5, z: -0.5, w: 12.0, d: 3.2 } // Corredor extremo derecho
    ],
    zones: [
      { x: -23.0, z: 0, w: 16.0, d: 6.2, color: 0x10b981 }, // Formación
      { x: 10.0, z: -5.75, w: 44.0, d: 3.3, color: 0x3b82f6 }, // Varones
      { x: 1.5, z: 5.75, w: 28.5, d: 3.3, color: 0xec4899 }, // Mujeres principal
      { x: 26.2, z: 3.25, w: 11.8, d: 3.3, color: 0xec4899 }, // Mujeres recorte
      { x: 14.0, z: 0.65, w: 8.5, d: 3.2, color: 0xec4899 }, // Mujeres Guía
      { x: -4.5, z: 0, w: 12.0, d: 2.5, color: 0xf59e0b } // Directiva centro
    ],
    avenueLights: [
      [-10, 2.7, -2.5], [4, 2.7, -2.5], [18, 2.7, -2.5],
      [-10, 2.7, 2.5], [4, 2.7, 2.5], [18, 2.7, 2.5]
    ],
    carpas,
    tendederos,
    interiorAnchor: varonesRow.placedTents[0],
    cameras: {
      iso: { pos: [-44, 24, 28], target: [-6, 0, 0] },
      top: { pos: [0, 56, 0.01], target: [0, 0, 0] },
      front: { pos: [-44, 3.8, 0], target: [-30, 1.8, 0] },
      formacion: { pos: [-14.5, 2.3, 0], target: [-31.5, 1.8, 0] },
      patio: { pos: [14, 3.2, 0], target: [-20, 1.4, 0] },
      inside: {
        pos: [varonesRow.placedTents[0].pos[0], 0.72, varonesRow.placedTents[0].pos[2] + 2.3],
        target: [varonesRow.placedTents[0].pos[0], 0.72, varonesRow.placedTents[0].pos[2]]
      }
    },
    dronePath: [
      [-45, 3.8, 7],
      [-41, 3.4, 0],
      [-26, 4.5, 0],
      [-8, 6.0, -1.5],
      [14, 6.5, 0],
      [34, 10.5, 9],
      [8, 26.0, 28],
      [-36, 18.0, 20]
    ]
  };
}
