import * as THREE from 'three';

/**
 * Cotas técnicas dinámicas y etiquetas flotantes para el polígono oficial
 * de 943.75 m² (65.00 × 15.00 m con recorte de 12.50 × 2.50 m) y acceso de 12.00 m.
 */
export function createCotas(scene) {
  const cotasGroup = new THREE.Group();
  cotasGroup.name = 'CotasGroup';

  const lineMat = new THREE.LineBasicMaterial({ color: 0x38bdf8 });
  const accessMat = new THREE.LineBasicMaterial({ color: 0x22c55e });
  let rotulosVisible = true;

  function createTextSprite(text, subtext = '', color = '#38bdf8') {
    const canvas = document.createElement('canvas');
    canvas.width = 560;
    canvas.height = 160;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = 'rgba(11, 15, 23, 0.90)';
    ctx.strokeStyle = color;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(8, 8, 544, 144, 24);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 40px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(text, 280, 72);

    if (subtext) {
      ctx.fillStyle = color;
      ctx.font = '600 26px "JetBrains Mono", monospace';
      ctx.fillText(subtext, 280, 118);
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.minFilter = THREE.LinearFilter;
    const spriteMat = new THREE.SpriteMaterial({ map: texture, transparent: true });
    const sprite = new THREE.Sprite(spriteMat);
    sprite.scale.set(4.8, 1.35, 1);
    sprite.visible = rotulosVisible;
    return sprite;
  }

  function drawDimensionLine(start, end, label, sublabel = '', color = '#38bdf8', mat = lineMat) {
    const dGroup = new THREE.Group();
    dGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([start, end]), mat));

    const dir = new THREE.Vector3().subVectors(end, start).normalize();
    const perp = new THREE.Vector3(-dir.z, 0, dir.x).multiplyScalar(0.5);

    dGroup.add(new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3().addVectors(start, perp),
        new THREE.Vector3().subVectors(start, perp)
      ]),
      mat
    ));

    dGroup.add(new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3().addVectors(end, perp),
        new THREE.Vector3().subVectors(end, perp)
      ]),
      mat
    ));

    const mid = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);
    const sprite = createTextSprite(label, sublabel, color);
    sprite.position.copy(mid);
    sprite.position.y += 1.2;
    dGroup.add(sprite);
    return dGroup;
  }

  function clearCotas() {
    while (cotasGroup.children.length > 0) {
      const child = cotasGroup.children[0];
      cotasGroup.remove(child);
      child.traverse(obj => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material && obj.material !== lineMat && obj.material !== accessMat) {
          if (obj.material.map) obj.material.map.dispose();
          obj.material.dispose();
        }
      });
    }
  }

  function updateCotasLayout(layoutConfig) {
    clearCotas();

    // 1. Largo Superior Total: 65.00 m
    cotasGroup.add(drawDimensionLine(
      new THREE.Vector3(-32.5, 0.25, -8.8),
      new THREE.Vector3( 32.5, 0.25, -8.8),
      'LARGO TOTAL: 65.00 m',
      '26 módulos × 2.50 m'
    ));

    // 2. Ancho Izquierdo: 15.00 m
    cotasGroup.add(drawDimensionLine(
      new THREE.Vector3(-34.2, 0.25, -7.5),
      new THREE.Vector3(-34.2, 0.25,  7.5),
      'ANCHO IZQ: 15.00 m',
      '6 módulos × 2.50 m'
    ));

    // 3. Largo Inferior Principal: 52.50 m
    cotasGroup.add(drawDimensionLine(
      new THREE.Vector3(-32.5, 0.25, 8.8),
      new THREE.Vector3( 20.0, 0.25, 8.8),
      'TRAMO INF: 52.50 m',
      'Área Oficial: 943.75 m² · 151 Pers.'
    ));

    // 4. Ancho Derecho: 12.50 m
    cotasGroup.add(drawDimensionLine(
      new THREE.Vector3(34.2, 0.25, -7.5),
      new THREE.Vector3(34.2, 0.25,  5.0),
      'ANCHO DER: 12.50 m',
      '5 módulos × 2.50 m'
    ));

    // 5. Recorte esquina inferior derecha (12.50 m × 2.50 m)
    cotasGroup.add(drawDimensionLine(
      new THREE.Vector3(20.0, 0.25, 6.25),
      new THREE.Vector3(32.5, 0.25, 6.25),
      'RECORTE: 12.50 × 2.50 m',
      '-31.25 m² (-5 módulos)',
      '#f59e0b',
      lineMat
    ));

    // 6. Línea de Acceso Oficial de 12.00 m según el escenario activo
    if (layoutConfig?.id === 'opt1') {
      cotasGroup.add(drawDimensionLine(
        new THREE.Vector3(-33.1, 0.35, -6.0),
        new THREE.Vector3(-33.1, 0.35,  6.0),
        'ACCESO OFICIAL: 12.00 m',
        'Opción 1 · Raya Azul PDF',
        '#22c55e',
        accessMat
      ));
    } else if (layoutConfig?.id === 'opt2') {
      cotasGroup.add(drawDimensionLine(
        new THREE.Vector3(20.25, 0.35, 5.45),
        new THREE.Vector3(32.25, 0.35, 5.45),
        'ACCESO OFICIAL: 12.00 m',
        'Opción 2 · Base Bloque 12.5×12.5',
        '#22c55e',
        accessMat
      ));
    } else if (layoutConfig?.id === 'opt3') {
      cotasGroup.add(drawDimensionLine(
        new THREE.Vector3(33.1, 0.35, -7.25),
        new THREE.Vector3(33.1, 0.35,  4.75),
        'ACCESO OFICIAL: 12.00 m',
        'Opción 3 · Costado Derecho',
        '#22c55e',
        accessMat
      ));
    }

    // 7. Rótulo de Patio de Formación
    if (layoutConfig?.formacion) {
      const f = layoutConfig.formacion;
      const patioLabel = createTextSprite(
        'PATIO DE FORMACIÓN',
        `${f.w.toFixed(1)} m × ${f.d.toFixed(1)} m · Mirando a Portada`,
        '#10b981'
      );
      patioLabel.position.set(f.x, 1.8, f.z);
      cotasGroup.add(patioLabel);
    }

    // 8. Rótulo de Carpa estándar 3.00 × 2.00 m
    if (layoutConfig?.carpas?.length) {
      const sample = layoutConfig.carpas[0];
      const tentLabel = createTextSprite(
        'CARPA: 3.00 × 2.00 m',
        '39 Carpas · 14 Tendederos compartidos',
        '#f59e0b'
      );
      tentLabel.position.set(sample.pos[0] + 1.5, 2.35, sample.pos[2]);
      cotasGroup.add(tentLabel);
    }
  }

  function setRotulosVisible(visible) {
    rotulosVisible = visible;
    cotasGroup.traverse(child => {
      if (child.isSprite) child.visible = visible;
    });
  }

  scene.add(cotasGroup);
  return { cotasGroup, updateCotasLayout, setRotulosVisible };
}
