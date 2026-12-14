import { VARONES_CLASSES, MUJERES_CLASSES, buildSectorSequence, packHorizontalRow } from './roster.js';

/**
 * OPCIÓN 1: Frente de Acceso Izquierdo (15.00 m — Raya Azul oficial del PDF).
 * - Portada 100% horizontal en X = -32.50 m, Z = 0, mirando hacia -X.
 * - Patio de Formación amplio (12.2 m de ancho) justo detrás de la portada (100-150 pers.).
 * - Sin puesto de Seguridad (solo Tópico, Logística y Comunicaciones).
 * - Orden estricto de entrada (-X) hacia el fondo (+X):
 *   Compañero -> Explorador -> Pionero -> Excursionista -> Guía (siempre al fondo).
 */
export function getOption1Layout() {
  const varonesSeq = buildSectorSequence('varones', VARONES_CLASSES);
  const mujeresSeq = buildSectorSequence('mujeres', MUJERES_CLASSES);

  // Varones: las 15 carpas + 7 tendederos en fila Norte (Z = -5.75) de -X hacia +X
  const varonesRow = packHorizontalRow(varonesSeq, {
    startX: -12.0,
    z: -5.75,
    rotY: 0,
    direction: 1,
    gap: 0.20,
    groupGap: 0.26
  });

  // Mujeres: Compañero (2+1T), Explorador (2+1T), Pionero (6+2T) y 2 Excursionista (2+1T) en fila Sur
  const mujeresExc = mujeresSeq.filter(i => i.clase === 'excursionista');
  const mujeresGuia = mujeresSeq.filter(i => i.clase === 'guia');
  const mujeresSouthItems = [
    ...mujeresSeq.filter(i => i.clase === 'compañero' || i.clase === 'explorador' || i.clase === 'pionero'),
    ...mujeresExc.slice(0, 3) // primeras 2 carpas + 1 tendedero de Excursionista
  ];
  const mujeresExcPair2 = mujeresExc.slice(3); // 2da pareja (2 carpas + 1 tendedero) de Excursionista

  const mujeresRowSouth = packHorizontalRow(mujeresSouthItems, {
    startX: -15.4,
    z: 5.75,
    rotY: Math.PI,
    direction: 1,
    gap: 0.20,
    groupGap: 0.26
  });

  // 2da pareja de Excursionista Mujeres justo antes de Guía (Z = -0.35, X ∈ [18.6, 24.1])
  const mujeresRowExc2 = packHorizontalRow(mujeresExcPair2, {
    startX: 18.6,
    z: -0.35,
    rotY: 0,
    direction: 1,
    gap: 0.20,
    groupGap: 0.24
  });

  // Guía Mujeres (3+1T) SIEMPRE AL FONDO DERECHO (Z = +3.25, X ∈ [24.5, 32.2])
  const mujeresRowGuia = packHorizontalRow(mujeresGuia, {
    startX: 24.5,
    z: 3.25,
    rotY: Math.PI,
    direction: 1,
    gap: 0.20,
    groupGap: 0.24
  });

  // 7 Carpas de Directiva en eje central desde la transición hacia el corredor
  const directivaXs = [-18.2, -14.4, -10.6, -6.8, -3.0, 0.8, 4.6];
  const directiva = directivaXs.map((dx, i) => ({
    id: i + 1,
    type: 'directiva',
    clase: null,
    pos: [dx, 0, 0.0],
    rotY: -Math.PI / 2
  }));

  const carpas = [
    ...varonesRow.placedTents,
    ...mujeresRowSouth.placedTents,
    ...mujeresRowExc2.placedTents,
    ...mujeresRowGuia.placedTents,
    ...directiva
  ];

  const tendederos = [
    ...varonesRow.placedTendederos,
    ...mujeresRowSouth.placedTendederos,
    ...mujeresRowExc2.placedTendederos,
    ...mujeresRowGuia.placedTendederos
  ];

  return {
    id: 'opt1',
    shortLabel: 'Opción 1 · Frente Izq. (15 m)',
    label: 'Opción 1 — Acceso Izquierdo 15.00 m (Raya Azul PDF)',
    accessDesc: 'Portada horizontal en frente izquierdo (15 m), Formación amplia de 12.2 m y clases en orden estricto hasta Guía al fondo.',
    portada: {
      pos: [-32.5, 0, 0],
      rotY: -Math.PI / 2
    },
    entrance: {
      edgeIndex: 5,
      centerRatio: 0.5,
      openingWidth: 12.2
    },
    formacion: {
      x: -26.2,
      z: 0,
      w: 10.2,
      d: 12.2
    },
    servicios: [
      { kind: 'topico', pos: [-18.4, 0, -5.5], rotY: 0, w: 4.0, d: 3.4 },
      { kind: 'comunicaciones', pos: [-14.4, 0, -5.9], rotY: 0, w: 3.2, d: 2.6 },
      { kind: 'logistica', pos: [-18.2, 0, 5.5], rotY: Math.PI, w: 4.4, d: 3.4 }
    ],
    paths: [
      { x: -31.8, z: 0, w: 1.6, d: 11.8 },
      { x: 10.0, z: -2.85, w: 42.0, d: 2.1 },
      { x: 1.5, z: 2.95, w: 34.0, d: 2.1 },
      { x: 25.0, z: -1.0, w: 13.0, d: 3.2 }
    ],
    zones: [
      { x: -26.2, z: 0, w: 10.4, d: 12.4, color: 0x10b981 },
      { x: 9.6, z: -5.75, w: 43.8, d: 3.3, color: 0x3b82f6 },
      { x: 1.5, z: 5.75, w: 34.2, d: 3.3, color: 0xec4899 },
      { x: 21.4, z: -0.35, w: 6.2, d: 3.2, color: 0xec4899 },
      { x: 28.4, z: 3.25, w: 8.2, d: 3.2, color: 0xec4899 },
      { x: -6.8, z: 0, w: 26.5, d: 2.4, color: 0xf59e0b }
    ],
    avenueLights: [
      [-10, 2.7, -2.5], [4, 2.7, -2.5], [18, 2.7, -2.5],
      [-10, 2.7, 2.5], [4, 2.7, 2.5], [18, 2.7, 2.5]
    ],
    carpas,
    tendederos,
    interiorAnchor: varonesRow.placedTents[0],
    cameras: {
      iso: { pos: [-45, 24, 28], target: [-6, 0, 0] },
      top: { pos: [0, 56, 0.01], target: [0, 0, 0] },
      front: { pos: [-45, 4.0, 0], target: [-31.5, 1.8, 0] },
      formacion: { pos: [-19.5, 2.6, 0], target: [-32.0, 1.8, 0] },
      patio: { pos: [14, 3.2, 0], target: [-22, 1.4, 0] },
      inside: {
        pos: [varonesRow.placedTents[0].pos[0], 0.72, varonesRow.placedTents[0].pos[2] + 2.3],
        target: [varonesRow.placedTents[0].pos[0], 0.72, varonesRow.placedTents[0].pos[2]]
      }
    },
    dronePath: [
      [-45, 4.0, 7],
      [-41, 3.6, 0],
      [-26, 4.8, 0],
      [-8, 6.0, -1.5],
      [14, 6.5, 0],
      [34, 10.5, 9],
      [8, 26.0, 28],
      [-36, 18.0, 20]
    ]
  };
}
