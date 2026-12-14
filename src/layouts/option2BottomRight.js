import { VARONES_CLASSES, MUJERES_CLASSES, buildSectorSequence, packHorizontalRow } from './roster.js';

/**
 * OPCIÓN 2: Frente de Acceso Inferior Derecho (12.50 m — Base del bloque 12.5×12.5 m mirando abajo +Z).
 * - Portada en X = +26.25 m, Z = +5.00 m, mirando hacia +Z.
 * - Bloque 12.5×12.5 m como plaza de recepción/formación mirando hacia abajo (portada).
 * - Servicios flanqueando la transición al cuerpo principal de 52.50×15.00 m.
 * - 39 carpas + 14 tendederos distribuidos con corredores centrales de 3.0 m+.
 */
export function getOption2Layout() {
  const varonesSeq = buildSectorSequence('varones', VARONES_CLASSES);
  const mujeresSeq = buildSectorSequence('mujeres', MUJERES_CLASSES);

  // Varones: las 15 carpas + 7 tendederos en fila Norte continua (Z = -5.75, X ∈ [-31.4, +11.3])
  const varonesFullNorth = packHorizontalRow(varonesSeq, {
    startX: -31.4,
    z: -5.75,
    rotY: 0,
    direction: 1,
    gap: 0.22,
    groupGap: 0.34
  });

  // Mujeres: Compañero (2+1T), Explorador (2+1T), Pionero (6+2T) y Excursionista (4+2T) -> 14 carpas + 6T en fila Sur (Z = +5.75)
  // 14*2.0 + 6*1.15 + 19*0.22 = 39.08 m -> de X = -31.4 a X = +7.7!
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

  // Mujeres Guía (3+1T = 7.95 m) en zona Oeste-Centro (X ∈ [-31.0, -22.5], Z = 0.0)
  const mujeresRowGuia = packHorizontalRow(mujeresGuia, {
    startX: -31.0,
    z: 0.0,
    rotY: 0,
    direction: 1,
    gap: 0.25,
    groupGap: 0.3
  });

  // 7 Carpas de Directiva en eje central (Z = 0.0, X ∈ [-17.5, +9.0]) mirando hacia la plaza/acceso (+X)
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
    ...varonesFullNorth.placedTents,
    ...mujeresRowSouth.placedTents,
    ...mujeresRowGuia.placedTents,
    ...directiva
  ];

  const tendederos = [
    ...varonesFullNorth.placedTendederos,
    ...mujeresRowSouth.placedTendederos,
    ...mujeresRowGuia.placedTendederos
  ];

  return {
    id: 'opt2',
    shortLabel: 'Opción 2 · Inf-Der (12.5 m)',
    label: 'Opción 2 — Acceso Inferior Derecho 12.50 m (Bloque 12.5 × 12.5 m)',
    accessDesc: 'Portada en borde inferior del recorte (12.50 m) mirando abajo; bloque derecho para Formación y Servicios.',
    portada: {
      pos: [26.25, 0, 5.0],
      rotY: 0
    },
    entrance: {
      edgeIndex: 2, // Arista (+32.5, +5.0) -> (+20.0, +5.0)
      centerRatio: 0.5,
      openingWidth: 10.6
    },
    formacion: {
      x: 26.25,
      z: -3.6,
      w: 11.2,
      d: 6.6
    },
    servicios: [
      { kind: 'seguridad', pos: [21.5, 0, 1.4], rotY: Math.PI / 2, w: 2.8, d: 2.5 },
      { kind: 'comunicaciones', pos: [30.7, 0, 1.4], rotY: -Math.PI / 2, w: 3.2, d: 2.6 },
      { kind: 'topico', pos: [16.5, 0, -5.2], rotY: 0, w: 4.0, d: 3.4 },
      { kind: 'logistica', pos: [16.0, 0, 5.2], rotY: Math.PI, w: 4.4, d: 3.4 }
    ],
    paths: [
      { x: 26.25, z: 3.0, w: 5.2, d: 4.5 }, // Acceso portada
      { x: 16.0, z: 0, w: 6.5, d: 5.8 }, // Plaza transición servicios
      { x: -10.0, z: -2.8, w: 46.0, d: 2.1 }, // Corredor norte
      { x: -10.0, z: 2.8, w: 46.0, d: 2.1 } // Corredor sur
    ],
    zones: [
      { x: 26.2, z: -2.6, w: 10.8, d: 7.6, color: 0x10b981 }, // Formación
      { x: -10.0, z: -5.75, w: 44.0, d: 3.3, color: 0x3b82f6 }, // Varones
      { x: -11.5, z: 5.75, w: 40.5, d: 3.3, color: 0xec4899 }, // Mujeres sur
      { x: -27.0, z: 0.0, w: 8.5, d: 3.2, color: 0xec4899 }, // Mujeres Guía
      { x: -5.8, z: 0.0, w: 26.5, d: 2.4, color: 0xf59e0b } // Directiva
    ],
    avenueLights: [
      [12, 2.7, 0], [0, 2.7, -2.5], [-16, 2.7, -2.5],
      [0, 2.7, 2.5], [-16, 2.7, 2.5]
    ],
    carpas,
    tendederos,
    interiorAnchor: varonesFullNorth.placedTents[0],
    cameras: {
      iso: { pos: [36, 22, 28], target: [8, 0, 0] },
      top: { pos: [0, 56, 0.01], target: [0, 0, 0] },
      front: { pos: [26.25, 3.8, 16.5], target: [26.25, 1.8, 4.5] },
      formacion: { pos: [26.25, 2.3, -6.2], target: [26.25, 1.8, 5.2] },
      patio: { pos: [-12, 3.2, 0], target: [24, 1.4, 0] },
      inside: {
        pos: [varonesFullNorth.placedTents[0].pos[0], 0.72, varonesFullNorth.placedTents[0].pos[2] + 2.3],
        target: [varonesFullNorth.placedTents[0].pos[0], 0.72, varonesFullNorth.placedTents[0].pos[2]]
      }
    },
    dronePath: [
      [34, 4.0, 17],
      [26.25, 3.6, 13],
      [26.25, 4.8, 1],
      [14, 5.5, 0],
      [-6, 6.2, -1.5],
      [-28, 7.5, 0],
      [-12, 24.0, 25],
      [32, 18.0, 22]
    ]
  };
}
