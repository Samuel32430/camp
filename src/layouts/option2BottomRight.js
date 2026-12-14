import { VARONES_CLASSES, MUJERES_CLASSES, buildSectorSequence, packHorizontalRow } from './roster.js';

/**
 * OPCIÓN 2: Frente de Acceso Inferior Derecho (12.50 m — Base bloque 12.5 × 12.5 m).
 * - Portada 100% horizontal en X = +26.25 m, Z = +5.00 m, mirando hacia +Z.
 * - Patio de Formación amplio ocupando el bloque 12.5 × 12.5 m mirando a la portada.
 * - Sin puesto de Seguridad (solo Tópico, Logística y Comunicaciones).
 * - Orden estricto de entrada (+X) hacia el fondo (-X):
 *   Compañero -> Explorador -> Pionero -> Excursionista -> Guía (siempre al fondo izquierdo).
 */
export function getOption2Layout() {
  const varonesSeq = buildSectorSequence('varones', VARONES_CLASSES);
  const mujeresSeq = buildSectorSequence('mujeres', MUJERES_CLASSES);

  // Varones: las 15 carpas + 7 tendederos en fila Norte de +X hacia -X (Compañero al frente, Guía al fondo)
  const varonesFullNorth = packHorizontalRow(varonesSeq, {
    startX: 14.6,
    z: -5.75,
    rotY: 0,
    direction: -1,
    gap: 0.20,
    groupGap: 0.26
  });

  // Mujeres: Compañero, Explorador, Pionero y Excursionista (14 carpas + 6T) en fila Sur de +X hacia -X
  const mujeresSouthItems = mujeresSeq.filter(i => i.clase !== 'guia');
  const mujeresGuiaTents = mujeresSeq.filter(i => i.clase === 'guia' && i.kind === 'tent');
  const mujeresGuiaTend = mujeresSeq.filter(i => i.clase === 'guia' && i.kind === 'tendedero');

  const mujeresRowSouth = packHorizontalRow(mujeresSouthItems, {
    startX: 10.4,
    z: 5.75,
    rotY: Math.PI,
    direction: -1,
    gap: 0.20,
    groupGap: 0.26
  });

  // Guía Mujeres (3 carpas + 1 tendedero) SIEMPRE AL FONDO IZQUIERDO (X = -30.6, detrás de Excursionista)
  const guiaMujeresCarpas = [
    { id: mujeresGuiaTents[0].id, type: 'mujeres', clase: 'guia', pos: [-30.6, 0, 5.9], rotY: Math.PI / 2 },
    { id: mujeresGuiaTents[1].id, type: 'mujeres', clase: 'guia', pos: [-30.6, 0, 2.2], rotY: Math.PI / 2 },
    { id: mujeresGuiaTents[2].id, type: 'mujeres', clase: 'guia', pos: [-30.6, 0, -0.2], rotY: Math.PI / 2 }
  ];
  const guiaMujeresTend = [
    {
      id: mujeresGuiaTend[0].id,
      type: 'mujeres',
      clase: 'guia',
      claseNombre: mujeresGuiaTend[0].claseNombre,
      sharedCount: mujeresGuiaTend[0].sharedCount,
      pos: [-30.6, 0, 4.05],
      rotY: Math.PI / 2
    }
  ];

  // 7 Carpas de Directiva en eje central mirando hacia el acceso (+X)
  const directiva = [];
  for (let i = 0; i < 7; i++) {
    directiva.push({
      id: i + 1,
      type: 'directiva',
      clase: null,
      pos: [15.0 - i * 3.8, 0, 0.0],
      rotY: Math.PI / 2
    });
  }

  const carpas = [
    ...varonesFullNorth.placedTents,
    ...mujeresRowSouth.placedTents,
    ...guiaMujeresCarpas,
    ...directiva
  ];

  const tendederos = [
    ...varonesFullNorth.placedTendederos,
    ...mujeresRowSouth.placedTendederos,
    ...guiaMujeresTend
  ];

  return {
    id: 'opt2',
    shortLabel: 'Opción 2 · Inf-Der (12.5 m)',
    label: 'Opción 2 — Acceso Inferior Derecho 12.50 m (Bloque 12.5 × 12.5 m)',
    accessDesc: 'Portada horizontal en base inferior derecha (12.5 m); bloque completo para Formación amplia y clases hacia el fondo izquierdo.',
    portada: {
      pos: [26.25, 0, 5.0],
      rotY: 0
    },
    entrance: {
      edgeIndex: 2,
      centerRatio: 0.5,
      openingWidth: 12.0
    },
    formacion: {
      x: 26.25,
      z: -1.6,
      w: 11.4,
      d: 10.2
    },
    servicios: [
      { kind: 'comunicaciones', pos: [17.8, 0, 5.8], rotY: Math.PI, w: 3.2, d: 2.6 },
      { kind: 'topico', pos: [17.4, 0, -5.5], rotY: 0, w: 4.0, d: 3.4 },
      { kind: 'logistica', pos: [13.2, 0, 5.5], rotY: Math.PI, w: 4.4, d: 3.4 }
    ],
    paths: [
      { x: 26.25, z: 4.1, w: 11.4, d: 1.6 },
      { x: 18.0, z: -1.0, w: 4.5, d: 5.5 },
      { x: -7.0, z: -2.85, w: 46.0, d: 2.1 },
      { x: -8.5, z: 2.85, w: 41.0, d: 2.1 }
    ],
    zones: [
      { x: 26.25, z: -1.6, w: 11.6, d: 10.4, color: 0x10b981 },
      { x: -7.0, z: -5.75, w: 44.0, d: 3.3, color: 0x3b82f6 },
      { x: -9.2, z: 5.75, w: 39.8, d: 3.3, color: 0xec4899 },
      { x: -30.6, z: 2.85, w: 3.3, d: 8.4, color: 0xec4899 },
      { x: 3.6, z: 0.0, w: 26.5, d: 2.4, color: 0xf59e0b }
    ],
    avenueLights: [
      [14, 2.7, 0], [0, 2.7, -2.5], [-16, 2.7, -2.5],
      [0, 2.7, 2.5], [-16, 2.7, 2.5]
    ],
    carpas,
    tendederos,
    interiorAnchor: varonesFullNorth.placedTents[0],
    cameras: {
      iso: { pos: [36, 22, 28], target: [8, 0, 0] },
      top: { pos: [0, 56, 0.01], target: [0, 0, 0] },
      front: { pos: [26.25, 4.0, 17.0], target: [26.25, 1.8, 4.5] },
      formacion: { pos: [26.25, 2.5, -6.2], target: [26.25, 1.8, 5.2] },
      patio: { pos: [-12, 3.2, 0], target: [24, 1.4, 0] },
      inside: {
        pos: [varonesFullNorth.placedTents[0].pos[0], 0.72, varonesFullNorth.placedTents[0].pos[2] + 2.3],
        target: [varonesFullNorth.placedTents[0].pos[0], 0.72, varonesFullNorth.placedTents[0].pos[2]]
      }
    },
    dronePath: [
      [34, 4.2, 17],
      [26.25, 3.8, 13],
      [26.25, 5.0, 0],
      [14, 5.5, 0],
      [-6, 6.2, -1.5],
      [-28, 7.5, 0],
      [-12, 24.0, 25],
      [32, 18.0, 22]
    ]
  };
}
