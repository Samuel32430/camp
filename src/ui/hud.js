import * as THREE from 'three';

/**
 * Gestiona la interfaz de usuario (HUD), cambio dinámico entre los 3 escenarios,
 * animaciones suaves de cámara, toggles de capas e inspector técnico.
 */
export function setupHUD({
  camera,
  controls,
  layoutManager,
  cotasController,
  zonesGroup,
  environmentController,
  lightsController,
  postProcessing,
  requestShadowUpdate,
  cinematicController
}) {
  const cameraAnim = {
    active: false,
    startPos: new THREE.Vector3(),
    endPos: new THREE.Vector3(),
    startTarget: new THREE.Vector3(),
    endTarget: new THREE.Vector3(),
    startTime: 0,
    duration: 1100
  };

  function getPresets() {
    const layout = layoutManager?.getActiveLayout();
    const cams = layout?.cameras;
    if (!cams) return {};
    return {
      iso: { pos: new THREE.Vector3(...cams.iso.pos), target: new THREE.Vector3(...cams.iso.target) },
      top: { pos: new THREE.Vector3(...cams.top.pos), target: new THREE.Vector3(...cams.top.target) },
      front: { pos: new THREE.Vector3(...cams.front.pos), target: new THREE.Vector3(...cams.front.target) },
      formacion: { pos: new THREE.Vector3(...cams.formacion.pos), target: new THREE.Vector3(...cams.formacion.target) },
      patio: { pos: new THREE.Vector3(...cams.patio.pos), target: new THREE.Vector3(...cams.patio.target) },
      inside: { pos: new THREE.Vector3(...cams.inside.pos), target: new THREE.Vector3(...cams.inside.target) }
    };
  }

  function transitionTo(presetKey) {
    const p = getPresets()[presetKey];
    if (!p) return;

    cameraAnim.startPos.copy(camera.position);
    cameraAnim.endPos.copy(p.pos);
    cameraAnim.startTarget.copy(controls.target);
    cameraAnim.endTarget.copy(p.target);
    cameraAnim.startTime = performance.now();
    cameraAnim.active = true;

    document.querySelectorAll('.btn-view').forEach(b => b.classList.remove('active'));
    const btn = document.getElementById(`view-${presetKey}`);
    if (btn) btn.classList.add('active');

    const insideBar = document.getElementById('inside-mode-bar');
    if (presetKey === 'inside') {
      insideBar?.classList.remove('hidden');
    } else {
      insideBar?.classList.add('hidden');
    }

    if (window.innerWidth <= 768) {
      toggleSidebar(false);
    }
  }

  function updateCameraAnimation(now) {
    if (!cameraAnim.active) return;

    const elapsed = now - cameraAnim.startTime;
    const progress = Math.min(1.0, elapsed / cameraAnim.duration);
    const t = progress * progress * (3 - 2 * progress);

    camera.position.lerpVectors(cameraAnim.startPos, cameraAnim.endPos, t);
    controls.target.lerpVectors(cameraAnim.startTarget, cameraAnim.endTarget, t);
    controls.update();

    if (progress >= 1.0) {
      cameraAnim.active = false;
    }
  }

  // Selector de las 3 Opciones de Distribución
  const headerActiveOption = document.getElementById('header-active-option');
  document.querySelectorAll('.btn-scenario').forEach(btn => {
    btn.addEventListener('click', () => {
      const scenarioId = btn.dataset.scenario;
      if (!scenarioId || scenarioId === layoutManager.getActiveId()) return;

      document.querySelectorAll('.btn-scenario').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      const cfg = layoutManager.setScenario(scenarioId);
      if (headerActiveOption && cfg?.shortLabel) {
        headerActiveOption.textContent = cfg.shortLabel;
      }
      transitionTo('iso');
    });
  });

  // Conectar botones de cámara
  document.getElementById('view-iso')?.addEventListener('click', () => transitionTo('iso'));
  document.getElementById('view-top')?.addEventListener('click', () => transitionTo('top'));
  document.getElementById('view-front')?.addEventListener('click', () => transitionTo('front'));
  document.getElementById('view-formacion')?.addEventListener('click', () => transitionTo('formacion'));
  document.getElementById('view-patio')?.addEventListener('click', () => transitionTo('patio'));
  document.getElementById('view-inside')?.addEventListener('click', () => transitionTo('inside'));
  document.getElementById('btn-exit-inside')?.addEventListener('click', () => transitionTo('iso'));

  // Auto-rotación
  controls.autoRotate = false;
  controls.autoRotateSpeed = 3.2;

  const btnAutoRotate = document.getElementById('btn-autorotate');
  function toggleAutoRotate(forceState) {
    const newState = forceState !== undefined ? forceState : !controls.autoRotate;
    controls.autoRotate = newState;
    btnAutoRotate?.classList.toggle('active', newState);
  }

  btnAutoRotate?.addEventListener('click', () => toggleAutoRotate());

  controls.addEventListener('start', () => {
    cameraAnim.active = false;
    if (controls.autoRotate) {
      toggleAutoRotate(false);
    }
  });

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space' && e.target.tagName !== 'INPUT' && e.target.tagName !== 'TEXTAREA') {
      e.preventDefault();
      toggleAutoRotate();
    }
  });

  // Pantalla completa
  const btnFullscreen = document.getElementById('btn-fullscreen');
  function updateFullscreenBtn() {
    const isFs = !!document.fullscreenElement;
    if (btnFullscreen) {
      btnFullscreen.innerHTML = isFs
        ? '<span class="fs-icon">✕</span><span class="fs-text"> Salir</span>'
        : '<span class="fs-icon">⛶</span><span class="fs-text"> Pantalla Completa</span>';
      btnFullscreen.classList.toggle('active', isFs);
    }
  }

  btnFullscreen?.addEventListener('click', () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  });
  document.addEventListener('fullscreenchange', updateFullscreenBtn);

  // Colapso del panel lateral
  const sidebar = document.getElementById('hud-sidebar');
  const btnToggleSidebar = document.getElementById('btn-toggle-sidebar');
  const btnOpenSidebar = document.getElementById('btn-open-sidebar');
  const sidebarBackdrop = document.getElementById('sidebar-backdrop');

  function toggleSidebar(show) {
    if (show) {
      sidebar?.classList.remove('collapsed');
      btnOpenSidebar?.classList.add('hidden');
      if (window.innerWidth <= 768) {
        sidebarBackdrop?.classList.remove('hidden');
      }
    } else {
      sidebar?.classList.add('collapsed');
      btnOpenSidebar?.classList.remove('hidden');
      sidebarBackdrop?.classList.add('hidden');
    }
  }

  btnToggleSidebar?.addEventListener('click', () => toggleSidebar(false));
  btnOpenSidebar?.addEventListener('click', () => toggleSidebar(true));
  sidebarBackdrop?.addEventListener('click', () => toggleSidebar(false));

  if (window.innerWidth <= 768) {
    toggleSidebar(false);
  }

  window.addEventListener('keydown', (e) => {
    if (e.key === 'h' || e.key === 'H') {
      const isCollapsed = sidebar?.classList.contains('collapsed');
      toggleSidebar(isCollapsed);
    }
  });

  // Toggles de Capas y Entorno (sin toldo)
  document.getElementById('toggle-vegetacion')?.addEventListener('change', (e) => {
    environmentController?.setVegetationVisible(e.target.checked);
    requestShadowUpdate?.();
  });

  document.getElementById('toggle-cotas')?.addEventListener('change', (e) => {
    if (cotasController?.cotasGroup) {
      cotasController.cotasGroup.visible = e.target.checked;
    }
  });

  document.getElementById('toggle-zonas')?.addEventListener('change', (e) => {
    if (zonesGroup) {
      zonesGroup.visible = e.target.checked;
    }
  });

  document.getElementById('toggle-rotulos')?.addEventListener('change', (e) => {
    cotasController?.setRotulosVisible(e.target.checked);
  });

  document.getElementById('toggle-banderas')?.addEventListener('change', (e) => {
    layoutManager?.setBanderasVisible(e.target.checked);
  });

  // Selector de Tiempo (Día / Atardecer / Noche)
  const timeBtns = {
    day: document.getElementById('btn-time-day'),
    sunset: document.getElementById('btn-time-sunset'),
    night: document.getElementById('btn-time-night')
  };

  Object.entries(timeBtns).forEach(([mode, btn]) => {
    btn?.addEventListener('click', () => {
      Object.values(timeBtns).forEach(b => b?.classList.remove('active'));
      btn.classList.add('active');
      lightsController.setTimeMode(mode);
    });
  });

  // Inspector por clic
  const card = document.getElementById('inspector-card');
  const cardClose = document.getElementById('card-close');
  const cardTitle = document.getElementById('card-title');
  const cardCat = document.getElementById('card-category');
  const cardSpecs = document.getElementById('card-specs');

  cardClose?.addEventListener('click', () => card?.classList.add('hidden'));

  function showInspector(data) {
    if (!data || !card) return;
    cardTitle.textContent = data.title || 'Elemento';
    cardCat.textContent = data.category || 'Zona';

    cardSpecs.innerHTML = '';
    if (data.specs && Array.isArray(data.specs)) {
      data.specs.forEach(s => {
        const box = document.createElement('div');
        box.className = 'spec-box';
        box.innerHTML = `
          <span class="spec-label">${s.label}</span>
          <span class="spec-value">${s.val}</span>
        `;
        cardSpecs.appendChild(box);
      });
    }
    card.classList.remove('hidden');
  }

  // Modal Unificado
  const modalBackdrop = document.getElementById('info-modal-backdrop');
  const btnCloseModal = document.getElementById('btn-close-modal');

  function openModalTab(tabId) {
    if (!modalBackdrop) return;
    modalBackdrop.classList.remove('hidden');

    document.querySelectorAll('.modal-tab-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === tabId);
    });
    document.querySelectorAll('.modal-tab-content').forEach(content => {
      content.classList.toggle('active', content.id === tabId);
    });
  }

  function closeModal() {
    modalBackdrop?.classList.add('hidden');
  }

  document.getElementById('btn-open-planificacion')?.addEventListener('click', () => openModalTab('tab-planificacion'));
  document.getElementById('btn-open-materiales')?.addEventListener('click', () => openModalTab('tab-materiales'));
  document.getElementById('btn-open-distribucion')?.addEventListener('click', () => openModalTab('tab-distribucion'));
  btnCloseModal?.addEventListener('click', closeModal);

  modalBackdrop?.addEventListener('click', (e) => {
    if (e.target === modalBackdrop) closeModal();
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
  });

  document.querySelectorAll('.modal-tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      if (btn.dataset.tab) openModalTab(btn.dataset.tab);
    });
  });

  // Video y Vuelo Dron
  const btnDrone = document.getElementById('btn-drone-flight');
  const btnCapture = document.getElementById('btn-capture-png');
  const btnRecord = document.getElementById('btn-record-webm');

  btnDrone?.addEventListener('click', () => {
    cameraAnim.active = false;
    cinematicController?.toggleDrone();
  });
  btnCapture?.addEventListener('click', () => cinematicController?.captureCleanPNG());
  btnRecord?.addEventListener('click', () => {
    cameraAnim.active = false;
    cinematicController?.startVideoRecording();
  });

  cinematicController?.onStateChange((state) => {
    if (btnDrone) {
      btnDrone.classList.toggle('active', state === 'drone');
      btnDrone.textContent = state === 'drone' ? 'Detener Vuelo Dron' : 'Vuelo Dron';
    }
    if (btnRecord) {
      btnRecord.classList.toggle('active', state === 'recording');
      btnRecord.textContent = state === 'recording' ? 'Grabando (14s)...' : 'Grabar Video';
    }
  });

  // Calidad Visual: Rápido / Alto
  const btnQualityFast = document.getElementById('btn-quality-fast');
  const btnQualityHigh = document.getElementById('btn-quality-high');
  function applyQualityMode(mode) {
    btnQualityFast?.classList.toggle('active', mode === 'fast');
    btnQualityHigh?.classList.toggle('active', mode === 'high');
    postProcessing?.setQualityMode(mode);
    lightsController?.setShadowQuality(mode);
    requestShadowUpdate?.();
  }
  btnQualityFast?.addEventListener('click', () => applyQualityMode('fast'));
  btnQualityHigh?.addEventListener('click', () => applyQualityMode('high'));

  return { updateCameraAnimation, transitionTo, showInspector, openModalTab, closeModal };
}
