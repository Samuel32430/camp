import * as THREE from 'three';

/**
 * Controlador de Cámara Cinemática para generar material visual del Campori:
 * - Vuelo automático tipo Dron (CatmullRomCurve3) adaptado a la opción activa.
 * - Captura limpia PNG HD (oculta el HUD durante el frame) lista para Kling AI.
 * - Grabación de clip WebM del vuelo completo lista para InVideo.
 */
export function createCinematicCamera({ camera, controls, renderer, layoutManager, renderFrame }) {
  let droneActive = false;
  let recordingActive = false;
  let droneStartTime = 0;
  const DRONE_DURATION_MS = 14000;
  let activeCurve = null;
  let targetCurve = null;
  let mediaRecorder = null;
  let recordedChunks = [];
  let onStateChangeCb = null;

  function buildCurvesForLayout(layout) {
    const pts = (layout?.dronePath || [
      [-42, 4, 8],
      [-26, 4.5, 0],
      [0, 6.5, 0],
      [25, 9, 10],
      [0, 24, 24]
    ]).map(p => new THREE.Vector3(p[0], p[1], p[2]));

    activeCurve = new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.5);

    const f = layout?.formacion || { x: 0, z: 0 };
    const portadaPos = layout?.portada?.pos || [0, 0, 0];
    const targetPts = [
      new THREE.Vector3(portadaPos[0], 1.8, portadaPos[2]),
      new THREE.Vector3(f.x, 1.4, f.z),
      new THREE.Vector3(0, 1.2, 0),
      new THREE.Vector3(f.x * 0.5, 1.0, 0),
      new THREE.Vector3(0, 1.5, 0)
    ];
    targetCurve = new THREE.CatmullRomCurve3(targetPts, true, 'catmullrom', 0.5);
  }

  function startDrone(singlePass = false) {
    const layout = layoutManager.getActiveLayout();
    buildCurvesForLayout(layout);
    droneActive = true;
    droneStartTime = performance.now();
    controls.autoRotate = false;
    notifyState(singlePass ? 'recording' : 'drone');
  }

  function stopDrone() {
    if (!droneActive && !recordingActive) return;
    droneActive = false;
    if (recordingActive && mediaRecorder && mediaRecorder.state === 'recording') {
      mediaRecorder.stop();
    }
    recordingActive = false;
    document.body.classList.remove('hud-capture-hidden');
    notifyState('idle');
  }

  function toggleDrone() {
    if (droneActive) {
      stopDrone();
    } else {
      startDrone(false);
    }
  }

  function captureCleanPNG() {
    const layout = layoutManager.getActiveLayout();
    const optId = layout?.id || 'opt1';

    document.body.classList.add('hud-capture-hidden');
    renderFrame();

    try {
      const dataUrl = renderer.domElement.toDataURL('image/png');
      const link = document.createElement('a');
      const stamp = new Date().toISOString().slice(11, 19).replace(/:/g, '');
      link.download = `orion-campori-2027-${optId}-${stamp}.png`;
      link.href = dataUrl;
      link.click();
    } finally {
      document.body.classList.remove('hud-capture-hidden');
    }
  }

  function startVideoRecording() {
    if (recordingActive) {
      stopDrone();
      return;
    }

    const canvas = renderer.domElement;
    if (!canvas.captureStream || typeof MediaRecorder === 'undefined') {
      alert('Tu navegador no soporta grabación directa WebM. Usa Captura PNG HD para animar con Kling AI.');
      return;
    }

    const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
      ? 'video/webm;codecs=vp9'
      : 'video/webm';

    const stream = canvas.captureStream(30);
    recordedChunks = [];
    mediaRecorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 6_000_000 });

    const layout = layoutManager.getActiveLayout();
    const optId = layout?.id || 'opt1';

    mediaRecorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) recordedChunks.push(e.data);
    };

    mediaRecorder.onstop = () => {
      document.body.classList.remove('hud-capture-hidden');
      if (recordedChunks.length > 0) {
        const blob = new Blob(recordedChunks, { type: mimeType });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `orion-dron-${optId}.webm`;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 5000);
      }
      recordingActive = false;
      droneActive = false;
      notifyState('idle');
    };

    document.body.classList.add('hud-capture-hidden');
    recordingActive = true;
    mediaRecorder.start(250);
    startDrone(true);
  }

  function update(nowMs) {
    if (!droneActive || !activeCurve || !targetCurve) return;

    const elapsed = nowMs - droneStartTime;
    if (recordingActive && elapsed >= DRONE_DURATION_MS) {
      stopDrone();
      return;
    }

    const t = (elapsed % DRONE_DURATION_MS) / DRONE_DURATION_MS;
    const pos = activeCurve.getPointAt(t);
    const look = targetCurve.getPointAt(t);

    camera.position.copy(pos);
    controls.target.copy(look);
    controls.update();
  }

  function notifyState(state) {
    if (onStateChangeCb) onStateChangeCb(state);
  }

  function onStateChange(cb) {
    onStateChangeCb = cb;
  }

  controls.addEventListener('start', () => {
    if (droneActive && !recordingActive) {
      stopDrone();
    }
  });

  return {
    toggleDrone,
    stopDrone,
    captureCleanPNG,
    startVideoRecording,
    update,
    onStateChange
  };
}
