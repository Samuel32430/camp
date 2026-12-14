import * as THREE from 'three';
import { getOption1Layout } from './option1Left.js';
import { getOption2Layout } from './option2BottomRight.js';
import { getOption3Layout } from './option3Right.js';
import { createPortada } from '../models/portada.js';
import { createCercoPerimetral } from '../models/cercoPerimetral.js';
import { createCarpa } from '../models/carpa.js';
import { createTendederoZapatero } from '../models/tendederoZapatero.js';
import {
  createTopico,
  createSeguridad,
  createLogistica,
  createComunicaciones
} from '../models/serviciosFrontis.js';

const LAYOUT_FACTORIES = {
  opt1: getOption1Layout,
  opt2: getOption2Layout,
  opt3: getOption3Layout
};

/**
 * Orquestador de los 3 escenarios de distribución sobre el lote oficial de 943.75 m².
 * Permite alternar en caliente entre Opción 1, Opción 2 y Opción 3 reconstruyendo
 * Portada, Cerco perimetral, 39 Carpas, 14 Tendederos, 4 Servicios, Formación y Cotas.
 */
export function createLayoutManager({
  scene,
  terrainController,
  cotasController,
  lucesController,
  interiorController
}) {
  const dynamicRoot = new THREE.Group();
  dynamicRoot.name = 'DynamicScenarioRoot';
  scene.add(dynamicRoot);

  let activeId = 'opt1';
  let activeConfig = null;
  let activeBanderasGroup = null;
  let banderasVisible = true;
  const listeners = [];

  function clearDynamicRoot() {
    while (dynamicRoot.children.length > 0) {
      const child = dynamicRoot.children[0];
      dynamicRoot.remove(child);
    }
    activeBanderasGroup = null;
  }

  function setScenario(id) {
    const factory = LAYOUT_FACTORIES[id] || LAYOUT_FACTORIES.opt1;
    activeId = LAYOUT_FACTORIES[id] ? id : 'opt1';
    activeConfig = factory();

    clearDynamicRoot();

    // 1. Actualizar senderos, Patio de Formación y Zonas en el terreno
    terrainController.updateTerrainLayout(activeConfig);

    // 2. Portada Pionera (ubicada y rotada hacia el frente de la opción activa)
    const { portadaGroup, banderasGroup } = createPortada();
    portadaGroup.position.set(
      activeConfig.portada.pos[0],
      activeConfig.portada.pos[1],
      activeConfig.portada.pos[2]
    );
    portadaGroup.rotation.y = activeConfig.portada.rotY;
    dynamicRoot.add(portadaGroup);

    activeBanderasGroup = banderasGroup;
    if (activeBanderasGroup) {
      activeBanderasGroup.visible = banderasVisible;
    }

    // 3. Cerco perimetral completo (160 m, trípodes c/ ~8 m con rafia azul y verde)
    const cercoGroup = createCercoPerimetral(activeConfig.entrance);
    dynamicRoot.add(cercoGroup);

    // 4. Servicios amplios (Seguridad, Tópico/Salud, Logística, Comunicaciones)
    const serviciosGroup = new THREE.Group();
    serviciosGroup.name = 'ServiciosGroup';
    const serviceBuilders = {
      topico: createTopico,
      seguridad: createSeguridad,
      logistica: createLogistica,
      comunicaciones: createComunicaciones
    };
    activeConfig.servicios.forEach(s => {
      const builder = serviceBuilders[s.kind];
      if (builder) serviciosGroup.add(builder(s.pos, s.rotY));
    });
    dynamicRoot.add(serviciosGroup);

    // 5. 39 Carpas (3.00 m × 2.00 m)
    const carpasGroup = new THREE.Group();
    carpasGroup.name = 'CarpasGroup';
    activeConfig.carpas.forEach(cfg => {
      carpasGroup.add(createCarpa({
        id: cfg.id,
        type: cfg.type,
        clase: cfg.clase,
        position: cfg.pos,
        rotationY: cfg.rotY
      }));
    });
    dynamicRoot.add(carpasGroup);

    // 6. 14 Tendederos-Zapateros compartidos entre carpas de la misma clase
    const tendederosGroup = new THREE.Group();
    tendederosGroup.name = 'TendederosGroup';
    activeConfig.tendederos.forEach(td => {
      tendederosGroup.add(createTendederoZapatero({
        id: td.id,
        type: td.type,
        claseNombre: td.claseNombre,
        sharedCount: td.sharedCount,
        position: td.pos,
        rotationY: td.rotY
      }));
    });
    dynamicRoot.add(tendederosGroup);

    // 7. Reubicar interior detallado dentro de la Carpa #1 Varones del escenario activo
    if (interiorController && activeConfig.interiorAnchor) {
      interiorController.setInteriorTransform(
        activeConfig.interiorAnchor.pos,
        activeConfig.interiorAnchor.rotY
      );
    }

    // 8. Actualizar luces nocturnas independientes y cotas técnicas
    lucesController?.updateLucesNocturnas(activeConfig);
    cotasController?.updateCotasLayout(activeConfig);

    listeners.forEach(cb => cb(activeConfig));
    return activeConfig;
  }

  function setBanderasVisible(visible) {
    banderasVisible = visible;
    if (activeBanderasGroup) {
      activeBanderasGroup.visible = visible;
    }
  }

  function getActiveLayout() {
    return activeConfig;
  }

  function getActiveId() {
    return activeId;
  }

  function onChange(cb) {
    listeners.push(cb);
  }

  return {
    setScenario,
    setBanderasVisible,
    getActiveLayout,
    getActiveId,
    onChange
  };
}
