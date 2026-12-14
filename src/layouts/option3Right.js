import { VARONES_CLASSES, MUJERES_CLASSES, buildSectorSequence, packHorizontalRow } from './roster.js';

/**
 * OPCIÓN 3: Frente de Acceso Derecho (12.50 m — Costado derecho mirando hacia +X / Rigel / Dirección UPN).
 * - Portada en X = +32.50 m, Z = -1.25 m, mirando hacia +X.
 * - Servicios amplios cerca de la portada y Patio de Formación mirando hacia la derecha (+X).
 * - 39 carpas + 14 tendederos desplegados hacia el lado izquierdo con pasillos holgados.
 */
export function getOption3Layout() {
  const varonesSeq = buildSectorSequence('varones', VARONES_CLASSES);
  const mujeresSeq = buildSectorSequence('mujeres', MUJERES_CLASSES);

  // Varones: todas las 15 carpas + 7 tendederos en fila Norte (Z = -5.75, X ∈ [-31.4, +11.3])
  const varonesRowNorth = packHorizontalRow(varonesSeq, {
    startX: -31.4,
    z: -5.75,
    rotY: 0,
    direction: 1,
    gap: 0.22,
    groupGap: 0.34
  });

  // Mujeres: 14 carpas + 6 tendederos en fila Sur (Z = +5.75, X ∈ [-31.4, +7.7])
  const mujeresSouthItems = mujeresSeq.filter(i => i.clase !== 'guia');
  const mujeresGuia = mujeresSeq.filter(i => i.clase === 'guia');

  const mujeresRowSouth = packHorizontalRow(mujeresSouthItems, {
    startX: -31.4,
    z: 5.75,
    rotY: Math.PI,
    direction: 1,
    gap: 0.22,
    groupGap: 0.34
  });

  // Mujeres Guía (3+1T) en zona Oeste-Centro (X ∈ [-31.0, -22.5], Z = 0.0)
  const mujeresRowGuia = packHorizontalRow(mujeresGuia, {
    startX: -31.0,
    z: 0.0,
    rotY: 0,
    direction: 1,
    gap: 0.25,
    groupGap: 0.3
  });

  // 7 Carpas de Directiva en eje central mirando hacia la portada (+X)
  const directiva = [];
  for (let i = 0; i < 7; i++) {
    directiva.push({
      id: i + 1,
      type: 'directiva',
      clase: null,
      pos: [-17.2 + i * 3.8, 0, 0.0],
      rotY: Math.PI / 2
    });
  }

  const carpas = [
    ...varonesRowNorth.placedTents,
    ...mujeresRowSouth.placedTents,
    ...mujeresRowGuia.placedTents,
    ...directiva
  ];

  const tendederos = [
    ...varonesRowNorth.placedTendederos,
    ...mujeresRowSouth.placedTendederos,
    ...mujeresRowGuia.placedTendederos
  ];

  return {
    id: 'opt3',
    shortLabel: 'Opción 3 · Frente Der. (12.5 m)',
    label: 'Opción 3 — Acceso Derecho 12.50 m (Costado Opuesto)',
    accessDesc: 'Portada en borde derecho de 12.50 m; Formación y Servicios en la cabecera derecha mirando al acceso.',
    portada: {
      pos: [32.5, 0, -1.25],
      rotY: Math.PI / 2
    },
    entrance: {
      edgeIndex: 1, // Arista derecha (+32.5, -7.5) -> (+32.5, +5.0)
      centerRatio: 0.5,
      openingWidth: 10.6
    },
    formacion: {
      x: 22.8,
      z: -1.25,
      w: 12.6,
      d: 5.2
    },
    servicios: [
      { kind: 'seguridad', pos: [27.5, 0, -5.8], rotY: 0, w: 2.8, d: 2.5 },
      { kind: 'comunicaciones', pos: [27.5, 0, 3.3], rotY: Math.PI, w: 3.2, d: 2.6 },
      { kind: 'topico', pos: [16.5, 0, -5.3], rotY: 0, w: 4.0, d: 3.4 },
      { kind: 'logistica', pos: [16.0, 0, 5.2], rotY: Math.PI, w: 4.4, d: 3.4 }
    ],
    paths: [
      { x: 30.8, z: -1.25, w: 4.4, d: 5.8 }, // Acceso portada
      { x: 14.0, z: -1.25, w: 6.5, d: 5.4 }, // Conector
      { x: -10.0, z: -2.8, w: 46.0, d: 2.1 },
      { x: -10.0, z: 2.8, w: 46.0, d: 2.1 }
    ],
    zones: [
      { x: 22.8, z: -1.25, w: 13.0, d: 5.4, color: 0x10b981 }, // Formación
      { x: -10.0, z: -5.75, w: 44.0, d: 3.3, color: 0x3b82f6 }, // Varones
      { x: -11.5, z: 5.75, w: 40.5, d: 3.3, color: 0xec4899 }, // Mujeres sur
      { x: -27.0, z: 0.0, w: 8.5, d: 3.2, color: 0xec4899 }, // Mujeres Guía
      { x: -5.8, z: 0.0, w: 26.5, d: 2.4, color: 0xf59e0b } // Directiva
    ],
    avenueLights: [
      [12, 2.7, -1.25], [0, 2.7, -2.5], [-16, 2.7, -2.5],
      [0, 2.7, 2.5], [-16, 2.7, 2.5]
    ],
    carpas,
    tendederos,
    interiorAnchor: varonesRowNorth.placedTents[0],
    cameras: {
      iso: { pos: [44, 24, 26], target: [8, 0, 0] },
      top: { pos: [0, 56, 0.01], target: [0, 0, 0] },
      front: { pos: [44, 3.8, -1.25], target: [30, 1.8, -1.25] },
      formacion: { pos: [16.5, 2.3, -1.25], target: [31.5, 1.8, -1.25] },
      patio: { pos: [-12, 3.2, 0], target: [22, 1.4, -1.25] },
      inside: {
        pos: [varonesRowNorth.placedTents[0].pos[0], 0.72, varonesRowNorth.placedTents[0].pos[2] + 2.3],
        target: [varonesRowNorth.placedTents[0].pos[0], 0.72, varonesRowNorth.placedTents[0].pos[2]]
      }
    },
    dronePath: [
      [45, 3.8, 6],
      [41, 3.4, -1.25],
      [25, 4.5, -1.25],
      [10, 5.5, 0],
      [-8, 6.2, -1.5],
      [-28, 7.5, 0],
      [-10, 24.0, 26],
      [34, 18.0, 20]
    ]
  };
}
