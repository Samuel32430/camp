import { getOption1Layout } from '../src/layouts/option1Left.js';
import { getOption2Layout } from '../src/layouts/option2BottomRight.js';
import { getOption3Layout } from '../src/layouts/option3Right.js';

/**
 * Verificación matemática estricta de las 3 distribuciones:
 * - 39 carpas (15 Varones, 17 Mujeres, 7 Directiva), 14 tendederos (7V + 7M) y 3 servicios (sin Seguridad).
 * - 100% dentro del polígono de 943.75 m².
 * - CERO solapamientos (SAT 2D).
 * - Orden estricto de clases desde la portada hacia el fondo:
 *   Compañero -> Explorador -> Pionero -> Excursionista -> Guía.
 */

const CLASS_ORDER = ['compañero', 'explorador', 'pionero', 'excursionista', 'guia'];

function isInsideLot(x, z, margin = 0) {
  if (x < -32.5 + margin || x > 32.5 - margin) return false;
  if (z < -7.5 + margin || z > 7.5 - margin) return false;
  if (x > 20.0 - margin && z > 5.0 - margin) return false;
  return true;
}

function getOBB(cx, cz, w, d, rotY) {
  const cos = Math.cos(rotY);
  const sin = Math.sin(rotY);
  const hw = w / 2;
  const hd = d / 2;
  const local = [
    [-hw, -hd],
    [ hw, -hd],
    [ hw,  hd],
    [-hw,  hd]
  ];
  const corners = local.map(([lx, lz]) => ({
    x: cx + lx * cos + lz * sin,
    z: cz - lx * sin + lz * cos
  }));
  const axes = [
    { x: cos, z: -sin },
    { x: sin, z: cos }
  ];
  return { corners, axes };
}

function project(corners, axis) {
  let min = Infinity;
  let max = -Infinity;
  for (const c of corners) {
    const p = c.x * axis.x + c.z * axis.z;
    if (p < min) min = p;
    if (p > max) max = p;
  }
  return { min, max };
}

function obbOverlaps(a, b, eps = 0.01) {
  const axes = [...a.axes, ...b.axes];
  for (const axis of axes) {
    const pa = project(a.corners, axis);
    const pb = project(b.corners, axis);
    if (pa.max <= pb.min + eps || pb.max <= pa.min + eps) {
      return false;
    }
  }
  return true;
}

function verifyLayout(layout) {
  const errors = [];
  const varones = layout.carpas.filter(c => c.type === 'varones');
  const mujeres = layout.carpas.filter(c => c.type === 'mujeres');
  const directiva = layout.carpas.filter(c => c.type === 'directiva');
  const tendV = layout.tendederos.filter(t => t.type === 'varones');
  const tendM = layout.tendederos.filter(t => t.type === 'mujeres');

  if (layout.carpas.length !== 39) errors.push(`Total carpas=${layout.carpas.length} (esperado 39)`);
  if (varones.length !== 15) errors.push(`Varones=${varones.length} (esperado 15)`);
  if (mujeres.length !== 17) errors.push(`Mujeres=${mujeres.length} (esperado 17)`);
  if (directiva.length !== 7) errors.push(`Directiva=${directiva.length} (esperado 7)`);
  if (tendV.length !== 7) errors.push(`Tendederos Varones=${tendV.length} (esperado 7)`);
  if (tendM.length !== 7) errors.push(`Tendederos Mujeres=${tendM.length} (esperado 7)`);

  if (layout.servicios.length !== 3) errors.push(`Servicios=${layout.servicios.length} (esperado 3)`);
  if (layout.servicios.some(s => s.kind === 'seguridad')) {
    errors.push('Seguridad aún presente (debe estar eliminada)');
  }

  // Verificar orden estricto de clases desde la portada hacia el fondo
  // Opción 1 entra por -X (progreso = +x); Opción 2 y 3 entran por +X (progreso = -x)
  const dir = layout.id === 'opt1' ? 1 : -1;
  for (const [sectorLabel, list] of [['Varones', varones], ['Mujeres', mujeres]]) {
    for (let k = 0; k < CLASS_ORDER.length - 1; k++) {
      const cA = CLASS_ORDER[k];
      const cB = CLASS_ORDER[k + 1];
      const maxA = Math.max(...list.filter(c => c.clase === cA).map(c => c.pos[0] * dir));
      const minB = Math.min(...list.filter(c => c.clase === cB).map(c => c.pos[0] * dir));
      if (maxA > minB + 0.01) {
        errors.push(`ORDEN CLASES (${sectorLabel}): ${cA} (${maxA.toFixed(2)}) debe ir antes que ${cB} (${minB.toFixed(2)})`);
      }
    }
  }

  const boxes = [];
  layout.carpas.forEach(c => {
    boxes.push({
      label: `Carpa_${c.type}_${c.id}`,
      obb: getOBB(c.pos[0], c.pos[2], 2.0, 3.0, c.rotY)
    });
  });
  layout.tendederos.forEach(t => {
    boxes.push({
      label: `Tendedero_${t.type}_${t.id}`,
      obb: getOBB(t.pos[0], t.pos[2], 1.15, 0.85, t.rotY)
    });
  });
  layout.servicios.forEach(s => {
    boxes.push({
      label: `Servicio_${s.kind}`,
      obb: getOBB(s.pos[0], s.pos[2], s.w, s.d, s.rotY)
    });
  });

  for (const b of boxes) {
    for (const c of b.obb.corners) {
      if (!isInsideLot(c.x, c.z, 0.08)) {
        errors.push(`FUERA DE LOTE: ${b.label} esquina (${c.x.toFixed(2)}, ${c.z.toFixed(2)})`);
      }
    }
  }

  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      if (obbOverlaps(boxes[i].obb, boxes[j].obb)) {
        errors.push(`SOLAPAMIENTO: ${boxes[i].label} <-> ${boxes[j].label}`);
      }
    }
  }

  return errors;
}

const layouts = [getOption1Layout(), getOption2Layout(), getOption3Layout()];
let allOk = true;

for (const l of layouts) {
  const errs = verifyLayout(l);
  if (errs.length === 0) {
    console.log(`[PASS] ${l.label} -> 39 carpas, 14 tendederos, 3 servicios (sin seguridad), orden estricto Compañero->Guía, 0 solapamientos`);
  } else {
    allOk = false;
    console.error(`[FAIL] ${l.label}:`);
    errs.forEach(e => console.error(`  - ${e}`));
  }
}

if (!allOk) process.exit(1);
