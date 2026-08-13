/* 向心力演示 · 火车轨道：3D 场景与轨道（本文件随任务逐步扩展） */
(function () {
  'use strict';
  var P = window.Physics;

  /* ================= 状态与物理 ================= */
  var state = {
    speedKmh: 72,
    radiusM: 200,
    massT: 100,
    playing: true,
    scaleMode: 'auto', // 'auto' | '1' | '5' | '20'
    theta: Math.PI / 4,
  };

  function physics() {
    var vMs = P.kmhToMs(state.speedKmh);
    var rM = state.radiusM;
    var mKg = P.tToKg(state.massT);
    return {
      vMs: vMs, rM: rM, mKg: mKg,
      omega: P.omega(vMs, rM),
      accel: P.centripetalAccel(vMs, rM),
      force: P.centripetalForce(vMs, rM, mKg),
      period: P.period(vMs, rM),
    };
  }

  function effectiveScale() {
    if (state.scaleMode === 'auto') return P.autoTimeScale(physics().period);
    return Number(state.scaleMode);
  }

  /* ================= 渲染基础 ================= */
  var container = document.getElementById('scene');
  var renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  container.appendChild(renderer.domElement);

  var scene = new THREE.Scene();
  scene.background = new THREE.Color(0xcfe4f7);
  scene.fog = new THREE.Fog(0xcfe4f7, 2500, 9000);

  var camera = new THREE.PerspectiveCamera(50, 1, 5, 30000);
  var orbit = { yaw: -0.7, pitch: 0.6, dist: 700, target: new THREE.Vector3(0, 0, 0) };

  function applyCamera() {
    var cp = Math.cos(orbit.pitch), sp = Math.sin(orbit.pitch);
    camera.position.set(
      orbit.target.x + orbit.dist * cp * Math.cos(orbit.yaw),
      orbit.target.y + orbit.dist * sp,
      orbit.target.z + orbit.dist * cp * Math.sin(orbit.yaw)
    );
    camera.lookAt(orbit.target);
  }

  function fitCameraToRadius(rM) {
    orbit.dist = THREE.MathUtils.clamp(rM * 2.4 + 260, 420, 2600);
    applyCamera();
  }

  function onResize() {
    var w = container.clientWidth, h = container.clientHeight;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', onResize);
  onResize();

  /* 灯光与地面 */
  scene.add(new THREE.HemisphereLight(0xffffff, 0x9db77a, 1.15));
  var sun = new THREE.DirectionalLight(0xfff4e0, 2.0);
  sun.position.set(800, 1200, 400);
  scene.add(sun);

  var ground = new THREE.Mesh(
    new THREE.CircleGeometry(9000, 96),
    new THREE.MeshStandardMaterial({ color: 0x8fbc6a, flatShading: true })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.05;
  scene.add(ground);

  /* ================= 文字标签（Sprite） ================= */
  function makeLabel(text) {
    var canvas = document.createElement('canvas');
    canvas.width = 512; canvas.height = 160;
    var tex = new THREE.CanvasTexture(canvas);
    var mat = new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true });
    var sprite = new THREE.Sprite(mat);
    sprite.userData.text = null;
    setLabelText(sprite, text);
    return sprite;
  }

  function setLabelText(sprite, text) {
    if (sprite.userData.text === text) return;
    sprite.userData.text = text;
    var canvas = sprite.material.map.image;
    var ctx = canvas.getContext('2d');
    ctx.font = 'bold 72px "Microsoft YaHei", "PingFang SC", sans-serif';
    var pad = 48;
    var w = Math.max(64, Math.ceil(ctx.measureText(text).width) + pad * 2);
    canvas.width = w;
    canvas.height = 160;
    sprite.userData.aspect = 160 / w;
    ctx = canvas.getContext('2d'); // 重置画布尺寸后必须重新获取上下文
    ctx.font = 'bold 72px "Microsoft YaHei", "PingFang SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 14;
    ctx.strokeStyle = 'rgba(255,255,255,0.92)';
    ctx.strokeText(text, w / 2, canvas.height / 2);
    ctx.fillStyle = '#1f2937';
    ctx.fillText(text, w / 2, canvas.height / 2);
    sprite.material.map.needsUpdate = true;
  }

  function setLabelScale(sprite, worldWidth) {
    sprite.scale.set(worldWidth, worldWidth * sprite.userData.aspect, 1);
  }

  /* ================= 轨道 ================= */
  var trackGroup = new THREE.Group();
  scene.add(trackGroup);
  var RAIL_OFF = 0.72; // 半轨距（米，示意值）
  var SLEEPERS = 96;

  function disposeGroup(group) {
    group.traverse(function (o) {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        var ms = Array.isArray(o.material) ? o.material : [o.material];
        ms.forEach(function (m) { m.dispose(); });
      }
    });
    while (group.children.length) group.remove(group.children[0]);
  }

  var centerLabel = makeLabel('圆心 O');

  function buildTrack(radiusM) {
    disposeGroup(trackGroup);
    var railMat = new THREE.MeshStandardMaterial({ color: 0x9aa3ad, metalness: 0.75, roughness: 0.35, flatShading: true });
    var sleeperMat = new THREE.MeshStandardMaterial({ color: 0x6d4c33, flatShading: true });
    [radiusM - RAIL_OFF, radiusM + RAIL_OFF].forEach(function (rr) {
      var rail = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.16, 6, 192), railMat);
      rail.rotation.x = -Math.PI / 2;
      rail.position.y = 0.28;
      trackGroup.add(rail);
    });
    var sleepers = new THREE.InstancedMesh(new THREE.BoxGeometry(2.8, 0.14, 0.42), sleeperMat, SLEEPERS);
    var m4 = new THREE.Matrix4();
    var eul = new THREE.Euler(0, 0, 0, 'YXZ');
    var q = new THREE.Quaternion();
    for (var i = 0; i < SLEEPERS; i++) {
      var a = (i / SLEEPERS) * Math.PI * 2;
      eul.set(0, -a, 0);
      q.setFromEuler(eul);
      m4.compose(new THREE.Vector3(Math.cos(a) * radiusM, 0.1, Math.sin(a) * radiusM), q, new THREE.Vector3(1, 1, 1));
      sleepers.setMatrixAt(i, m4);
    }
    sleepers.instanceMatrix.needsUpdate = true;
    trackGroup.add(sleepers);

    var marker = new THREE.Mesh(
      new THREE.CylinderGeometry(2.2, 2.2, 0.4, 20),
      new THREE.MeshStandardMaterial({ color: 0xf5f5f5, flatShading: true })
    );
    marker.position.y = 0.2;
    trackGroup.add(marker);

    centerLabel.position.set(0, 6, 0);
    setLabelScale(centerLabel, 6 / centerLabel.userData.aspect);
    trackGroup.add(centerLabel);
  }

  /* ================= 火车 ================= */
  var trainGroup = new THREE.Group();
  var carriageGroup = new THREE.Group();
  scene.add(trainGroup);
  scene.add(carriageGroup);

  var RAIL_TOP = 0.44; // 钢轨顶面高度（米）
  var wheels = [];          // { spin: Group, radius: number }
  var carriageWheels = [];
  var CARRIAGE_ARC_OFFSET = 8.5; // 车厢中心与车头中心沿轨道的弧长（米）

  function buildTrain() {
    var dark = new THREE.MeshStandardMaterial({ color: 0x2b2826, roughness: 0.6, flatShading: true });
    var body = new THREE.MeshStandardMaterial({ color: 0x3a352f, roughness: 0.65, flatShading: true });
    var red = new THREE.MeshStandardMaterial({ color: 0x8c2f2f, roughness: 0.5, flatShading: true });
    var brass = new THREE.MeshStandardMaterial({ color: 0xc9a227, metalness: 0.8, roughness: 0.35, flatShading: true });
    var steel = new THREE.MeshStandardMaterial({ color: 0x555a60, metalness: 0.8, roughness: 0.4, flatShading: true });

    function makeWheelPair(parent, list, z, radius) {
      var spin = new THREE.Group();
      spin.position.set(0, radius, z);
      [-1.05, 1.05].forEach(function (x) {
        var wheel = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 0.3, 14), steel);
        wheel.rotation.z = Math.PI / 2;
        wheel.position.x = x;
        spin.add(wheel);
      });
      parent.add(spin);
      list.push({ spin: spin, radius: radius });
    }

    // 机车（车头朝 +Z）
    var superGroup = new THREE.Group();
    superGroup.position.y = RAIL_TOP;
    trainGroup.add(superGroup);

    var boiler = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 5.2, 12), dark);
    boiler.rotation.x = Math.PI / 2;
    boiler.position.set(0, 1.9, 1.2);
    superGroup.add(boiler);

    var front = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 0.35, 12), brass);
    front.rotation.x = Math.PI / 2;
    front.position.set(0, 1.9, 3.95);
    superGroup.add(front);

    var chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 1.35, 10), body);
    chimney.position.set(0, 3.05, 2.9);
    superGroup.add(chimney);

    var cab = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.5, 2.2), dark);
    cab.position.set(0, 2.4, -1.5);
    superGroup.add(cab);

    var roof = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.28, 2.5), red);
    roof.position.set(0, 3.8, -1.5);
    superGroup.add(roof);

    var chassis = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.5, 8.4), body);
    chassis.position.set(0, 0.85, 0.6);
    superGroup.add(chassis);

    makeWheelPair(superGroup, wheels, 2.4, 0.7);   // 前导轮
    makeWheelPair(superGroup, wheels, 0.4, 1.15);  // 驱动轮
    makeWheelPair(superGroup, wheels, -1.3, 1.15);

    // 车厢（车头后方，沿同一圆周）
    var cSuper = new THREE.Group();
    cSuper.position.y = RAIL_TOP;
    carriageGroup.add(cSuper);

    var cBody = new THREE.Mesh(new THREE.BoxGeometry(2.7, 2.3, 5.6), red);
    cBody.position.set(0, 2.5, 0);
    cSuper.add(cBody);
    var cRoof = new THREE.Mesh(new THREE.BoxGeometry(2.95, 0.3, 6.0), body);
    cRoof.position.set(0, 3.8, 0);
    cSuper.add(cRoof);
    var cChassis = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.5, 6.4), dark);
    cChassis.position.set(0, 0.9, 0);
    cSuper.add(cChassis);
    makeWheelPair(cSuper, carriageWheels, 2.0, 0.55);
    makeWheelPair(cSuper, carriageWheels, -2.0, 0.55);
  }

  function placeOnTrack(obj, theta, rM) {
    obj.position.set(Math.cos(theta) * rM, 0, Math.sin(theta) * rM);
    obj.rotation.y = -theta;
  }

  function rollWheels(list, arcMeters) {
    list.forEach(function (w) { w.spin.rotation.x -= arcMeters / w.radius; });
  }

  var lastTheta = state.theta;

  function updateSim(dt) {
    var p = physics();
    if (state.playing) {
      state.theta += p.omega * dt * effectiveScale();
    }
    var theta = state.theta;
    if (state.playing) {
      var arc = (theta - lastTheta) * p.rM;
      rollWheels(wheels, arc);
      rollWheels(carriageWheels, arc);
    }
    lastTheta = theta;
    placeOnTrack(trainGroup, theta, p.rM);
    placeOnTrack(carriageGroup, theta - CARRIAGE_ARC_OFFSET / p.rM, p.rM);
    return { p: p, theta: theta };
  }

  /* ================= 受力箭头 ================= */
  var ARROW_H = 2.2; // 箭头起点高度（车体中部）
  var LIMITS = {
    F_MIN: P.centripetalForce(P.kmhToMs(30), 1000, P.tToKg(50)),
    F_MAX: P.centripetalForce(P.kmhToMs(360), 50, P.tToKg(2000)),
    V_MIN: P.kmhToMs(30),
    V_MAX: P.kmhToMs(360),
  };

  var forceArrow = new THREE.ArrowHelper(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(), 20, 0xe53935, 4, 1.2);
  var velArrow = new THREE.ArrowHelper(new THREE.Vector3(0, 0, 1), new THREE.Vector3(), 20, 0x1e88e5, 4, 1.2);
  scene.add(forceArrow);
  scene.add(velArrow);

  var forceLabel = makeLabel('');
  var velLabel = makeLabel('');
  scene.add(forceLabel);
  scene.add(velLabel);

  var _vRad = new THREE.Vector3();
  var _vTan = new THREE.Vector3();
  var _vBase = new THREE.Vector3();
  var _vTmp = new THREE.Vector3();

  function maxArrowLen(rM) {
    return THREE.MathUtils.clamp(rM * 0.35, 15, 200);
  }

  function updateArrows(p, theta) {
    _vRad.set(Math.cos(theta), 0, Math.sin(theta));
    _vTan.set(-Math.sin(theta), 0, Math.cos(theta));
    _vBase.set(_vRad.x * p.rM, ARROW_H, _vRad.z * p.rM);
    var maxLen = maxArrowLen(p.rM);
    var labelW = Math.max(10, p.rM * 0.16);

    // 向心力：指向圆心（红色）
    forceArrow.position.copy(_vBase);
    forceArrow.setDirection(_vTmp.copy(_vRad).multiplyScalar(-1));
    var fLen = Math.max(P.arrowLength(p.force, LIMITS.F_MIN, LIMITS.F_MAX, maxLen), maxLen * 0.15);
    forceArrow.setLength(fLen, fLen * 0.32, fLen * 0.12);
    forceLabel.position.copy(_vTmp.copy(_vRad).multiplyScalar(-(fLen + 4))).add(_vBase);
    forceLabel.position.y = ARROW_H + 5;
    setLabelScale(forceLabel, labelW);
    setLabelText(forceLabel, '向心力 F = ' + P.formatForce(p.force));

    // 速度：沿切线（蓝色）
    velArrow.position.copy(_vBase);
    velArrow.setDirection(_vTan);
    var vLen = Math.max(P.arrowLength(p.vMs, LIMITS.V_MIN, LIMITS.V_MAX, maxLen), maxLen * 0.15);
    velArrow.setLength(vLen, vLen * 0.32, vLen * 0.12);
    velLabel.position.copy(_vTmp.copy(_vTan).multiplyScalar(vLen + 4)).add(_vBase);
    velLabel.position.y = ARROW_H + 5;
    setLabelScale(velLabel, labelW);
    setLabelText(velLabel, '速度 v = ' + P.formatSpeed(state.speedKmh));
  }

  /* ================= 视角控制（拖动旋转 / 滚轮缩放） ================= */
  var dragging = false;
  var lastX = 0, lastY = 0;
  renderer.domElement.addEventListener('pointerdown', function (e) {
    dragging = true;
    lastX = e.clientX; lastY = e.clientY;
    renderer.domElement.setPointerCapture(e.pointerId);
  });
  renderer.domElement.addEventListener('pointermove', function (e) {
    if (!dragging) return;
    orbit.yaw -= (e.clientX - lastX) * 0.005;
    orbit.pitch = THREE.MathUtils.clamp(orbit.pitch - (e.clientY - lastY) * 0.005, 0.12, 1.35);
    lastX = e.clientX; lastY = e.clientY;
    applyCamera();
  });
  renderer.domElement.addEventListener('pointerup', function () { dragging = false; });
  renderer.domElement.addEventListener('pointercancel', function () { dragging = false; });
  renderer.domElement.addEventListener('wheel', function (e) {
    e.preventDefault();
    orbit.dist = THREE.MathUtils.clamp(orbit.dist * Math.exp(e.deltaY * 0.001), 120, 6000);
    applyCamera();
  }, { passive: false });

  /* ================= 控制面板 ================= */
  var els = {
    speed: document.getElementById('speed'),
    radius: document.getElementById('radius'),
    mass: document.getElementById('mass'),
    speedVal: document.getElementById('speedVal'),
    radiusVal: document.getElementById('radiusVal'),
    massVal: document.getElementById('massVal'),
    playBtn: document.getElementById('playBtn'),
    resetBtn: document.getElementById('resetBtn'),
    scaleSel: document.getElementById('scaleSel'),
    aVal: document.getElementById('aVal'),
    fVal: document.getElementById('fVal'),
    tVal: document.getElementById('tVal'),
    scaleHint: document.getElementById('scaleHint'),
  };

  function syncSliders() {
    els.speed.value = state.speedKmh;
    els.radius.value = state.radiusM;
    els.mass.value = state.massT;
    els.scaleSel.value = state.scaleMode;
  }

  function refreshValueLabels() {
    els.speedVal.textContent = P.formatSpeed(state.speedKmh);
    els.radiusVal.textContent = P.formatRadius(state.radiusM);
    els.massVal.textContent = P.formatMass(state.massT);
  }

  function updatePanel(p) {
    els.aVal.textContent = P.formatAccel(p.accel);
    els.fVal.textContent = P.formatForce(p.force);
    els.tVal.textContent = P.formatPeriod(p.period);
    els.scaleHint.textContent = state.scaleMode === 'auto'
      ? '动画倍速：自动（每圈约 8 秒，当前 ×' + P.toSig(effectiveScale(), 3) + '）'
      : '动画倍速：×' + state.scaleMode;
  }

  function setSpeed(v) {
    state.speedKmh = v;
    refreshValueLabels();
  }

  function setRadius(v) {
    if (state.radiusM === v) return;
    state.radiusM = v;
    buildTrack(state.radiusM);
    fitCameraToRadius(state.radiusM);
    refreshValueLabels();
  }

  function setMass(v) {
    state.massT = v;
    refreshValueLabels();
  }

  els.speed.addEventListener('input', function () { setSpeed(Number(els.speed.value)); });
  els.radius.addEventListener('input', function () { setRadius(Number(els.radius.value)); });
  els.mass.addEventListener('input', function () { setMass(Number(els.mass.value)); });

  els.playBtn.addEventListener('click', function () {
    state.playing = !state.playing;
    els.playBtn.textContent = state.playing ? '暂停' : '播放';
  });

  els.resetBtn.addEventListener('click', function () {
    state.speedKmh = 72;
    state.radiusM = 200;
    state.massT = 100;
    state.playing = true;
    state.scaleMode = 'auto';
    state.theta = Math.PI / 4;
    lastTheta = state.theta;
    els.playBtn.textContent = '暂停';
    syncSliders();
    refreshValueLabels();
    buildTrack(state.radiusM);
    fitCameraToRadius(state.radiusM);
  });

  els.scaleSel.addEventListener('change', function () {
    state.scaleMode = els.scaleSel.value;
  });

  /* ================= 渲染循环 ================= */
  var last = performance.now();
  function animate(now) {
    requestAnimationFrame(animate);
    var dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    var sim = updateSim(dt);
    updateArrows(sim.p, sim.theta);
    updatePanel(sim.p);
    renderer.render(scene, camera);
  }

  /* ================= 启动 ================= */
  buildTrack(state.radiusM);
  fitCameraToRadius(state.radiusM);
  buildTrain();
  syncSliders();
  refreshValueLabels();
  requestAnimationFrame(animate);
})();
