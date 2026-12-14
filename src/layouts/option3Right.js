import { VARONES_CLASSES, MUJERES_CLASSES, buildSectorSequence, packHorizontalRow } from './roster.js';

/**
 * OPCIÓN 3: Frente de Acceso Derecho (12.50 m — Costado derecho mirando hacia +X / Rigel / UPN).
 * - Portada 100% horizontal en X = +32.50 m, Z = -1.25 m, mirando hacia +X.
 * - Patio de Formación amplio (11.4 m de ancho) justo detrás de la portada mirando hacia +X.
 * - Sin puesto de Seguridad (solo Tópico, Logística y Comunicaciones).
 * - Orden estricto de entrada (+X) hacia el fondo (-X):
 *   Compañero -> Explorador -> Pionero -> Excursionista -> Guía (siempre al fondo izquierdo).
 */
export function getOption3Layout() {
  const varonesSeq = buildSectorSequence('varones', VARONES_CLASSES);
  const mujeresSeq = buildSectorSequence('mujeres', MUJERES_CLASSES);

  const varonesRowNorth = packHorizontalRow(varonesSeq, {
    startX: 14.6,
    z: -5.75,
    rotY: 0,
    direction: -1,
    gap: 0.20,
    groupGap: 0.26
  });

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
    ...varonesRowNorth.placedTents,
    ...mujeresRowSouth.placedTents,
    ...guiaMujeresCarpas,
    ...directiva
  ];

  const tendederos = [
    ...varonesRowNorth.placedTendederos,
    ...mujeresRowSouth.placedTendederos,
    ...guiaMujeresTend
  ];

  return {
    id: 'opt3',
    shortLabel: 'Opción 3 · Frente Der. (12.5 m)',
    label: 'Opción 3 — Acceso Derecho 12.50 m (Costado Opuesto)',
    accessDesc: 'Portada horizontal en borde derecho (12.5 m), Formación amplia de 11.4 m y clases ordenadas hacia el fondo izquierdo.',
    portada: {
      pos: [32.5, 0, -1.25],
      rotY: Math.PI / 2
    },
    entrance: {
      edgeIndex: 1,
      centerRatio: 0.5,
      openingWidth: 12.0
    },
    formacion: {
      x: 25.8,
      z: -1.25,
      w: 10.6,
      d: 11.4
    },
    servicios: [
      { kind: 'comunicaciones', pos: [17.8, 0, 5.8], rotY: Math.PI, w: 3.2, d: 2.6 },
      { kind: 'topico', pos: [17.4, 0, -5.5], rotY: 0, w: 4.0, d: 3.4 },
      { kind: 'logistica', pos: [13.2, 0, 5.5], rotY: Math.PI, w: 4.4, d: 3.4 }
    ],
    paths: [
      { x: 31.7, z: -1.25, w: 1.6, d: 11.2 },
      { x: 18.0, z: -1.0, w: 4.5, d: 5.5 },
      { x: -7.0, z: -2.85, w: 46.0, d: 2.1 },
      { x: -8.5, z: 2.85, w: 41.0, d: 2.1 }
    ],
    zones: [
      { x: 25.8, z: -1.25, w: 10.8, d: 11.6, color: 0x10b981 },
      { x: -7.0, z: -5.75, w: 44.0, d: 3.3, color: 0x3b82f6 },
      { x: -9.2, z: 5.75, w: 39.8, d: 3.3, color: 0xec4899 },
      { x: -30.6, z: 2.85, w: 3.3, d: 8.4, color: 0xec4899 },
      { x: 3.6, z: 0.0, w: 26.5, d: 2.4, color: 0xf59e0b }
    ],
    avenueLights: [
      [14, 2.7, -1.25], [0, 2.7, -2.5], [-16, 2.7, -2.5],
      [0, 2.7, 2.5], [-16, 2.7, 2.5]
    ],
    carpas,
    tendederos,
    interiorAnchor: varonesRowNorth.placedTents[0],
    cameras: {
      iso: { pos: [45, 24, 26], target: [8, 0, 0] },
      top: { pos: [0, 56, 0.01], target: [0, 0, 0] },
      front: { pos: [45, 4.0, -1.25], target: [31.5, 1.8, -1.25] },
      formacion: { pos: [19.8, 2.6, -1.25], target: [32.0, 1.8, -1.25] },
      patio: { pos: [-12, 3.2, 0], target: [22, 1.4, -1.25] },
      inside: {
        pos: [varonesRowNorth.placedTents[0].pos[0], 0.72, varonesRowNorth.placedTents[0].pos[2] + 2.3],
        target: [varonesRowNorth.placedTents[0].pos[0], 0.72, varonesRowNorth.placedTents[0].pos[2]]
      }
    },
    dronePath: [
      [45, 4.0, 6],
      [41, 3.6, -1.25],
      [25, 4.8, -1.25],
      [10, 5.5, 0],
      [-8, 6.2, -1.5],
      [-28, 7.5, 0],
      [-10, 24.0, 26],
      [34, 18.0, 20]
    ]
  };
}
