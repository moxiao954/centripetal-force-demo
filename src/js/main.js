/* 向心力演示 · 火车轨道：3D 场景与轨道（本文件随任务逐步扩展） */
(function () {
  'use strict';
  var P = window.Physics;

  /* ================= 状态与物理 ================= */
  var state = {
    speedKmh: 30,
    radiusM: 40,
    massT: 150,
    bankDeg: 10,
    playing: true,
    scaleMode: '5', // '1' | '2' | '5' | '20'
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
    orbit.dist = THREE.MathUtils.clamp(rM * 2.2 + 60, 100, 800);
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
  var CARRIAGE_ARC_OFFSET = 21; // 车厢中心与车头中心沿轨道的弧长（米）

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
    superGroup.scale.set(2.5, 2.5, 2.5); // 火车等比例放大 2.5 倍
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
    cSuper.scale.set(2.5, 2.5, 2.5); // 车厢等比例放大 2.5 倍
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

  /* ================= 受力分析浮页（火车截面示意图） ================= */
  var diagramCanvas = document.getElementById('forceDiagram');
  var dctx = diagramCanvas.getContext('2d');

  function drawArrow2D(x0, y0, dx, dy, color, head, lw) {
    var len = Math.hypot(dx, dy);
    if (len < 1) return;
    var ux = dx / len, uy = dy / len;
    var x1 = x0 + dx, y1 = y0 + dy;
    dctx.strokeStyle = color;
    dctx.fillStyle = color;
    dctx.lineWidth = lw;
    dctx.beginPath();
    dctx.moveTo(x0, y0);
    dctx.lineTo(x1, y1);
    dctx.stroke();
    dctx.beginPath();
    dctx.moveTo(x1 + ux * head, y1 + uy * head);
    dctx.lineTo(x1 - uy * head * 0.45, y1 + ux * head * 0.45);
    dctx.lineTo(x1 + uy * head * 0.45, y1 - ux * head * 0.45);
    dctx.closePath();
    dctx.fill();
  }

  function drawForceDiagram(p, theta) {
    var w = diagramCanvas.width, h = diagramCanvas.height;
    var bank = state.bankDeg * Math.PI / 180;
    var px = w / 2, py = h * 0.64;

    dctx.clearRect(0, 0, w, h);

    // 地面
    dctx.strokeStyle = '#8fbc6a';
    dctx.lineWidth = 6;
    dctx.beginPath();
    dctx.moveTo(px - 125, py + 40);
    dctx.lineTo(px + 125, py + 40);
    dctx.stroke();

    // 旋转坐标系：轨面为局部 x 轴，右端为弯道外侧并抬高 bank
    dctx.save();
    dctx.translate(px, py);
    dctx.rotate(-bank);

    dctx.strokeStyle = '#7c8894';
    dctx.lineWidth = 4;
    dctx.beginPath();
    dctx.moveTo(-95, 0);
    dctx.lineTo(95, 0);
    dctx.stroke();
    dctx.strokeStyle = '#a5906e';
    dctx.lineWidth = 3;
    dctx.beginPath();
    dctx.moveTo(-85, 6);
    dctx.lineTo(85, 6);
    dctx.stroke();

    var bw = 36, bh = 46;
    dctx.fillStyle = '#3a352f';
    dctx.fillRect(-bw / 2, -bh - 8, bw, bh);
    dctx.fillStyle = '#8c2f2f';
    dctx.fillRect(-bw / 2 + 3, -bh - 2, bw - 6, 6);
    dctx.fillStyle = '#1f1d1b';
    dctx.beginPath();
    dctx.arc(-bw / 2 + 7, -6, 6, 0, Math.PI * 2);
    dctx.arc(bw / 2 - 7, -6, 6, 0, Math.PI * 2);
    dctx.fill();

    var lx = 0, ly = -8 - bh / 2;
    var cmx = px + lx * Math.cos(-bank) - ly * Math.sin(-bank);
    var cmy = py + lx * Math.sin(-bank) + ly * Math.cos(-bank);

    dctx.restore();

    // 倾角指示弧
    dctx.strokeStyle = '#999999';
    dctx.lineWidth = 2;
    dctx.beginPath();
    dctx.arc(px, py, 30, -bank, 0);
    dctx.stroke();
    dctx.font = 'bold 18px "Microsoft YaHei", "PingFang SC", sans-serif';
    dctx.fillStyle = '#666666';
    dctx.fillText('α', px + 24, py - (bank > 0.1 ? 8 : 4));

    // 力箭头：按真实物理量比例，以 G 为基准
    var gl = 36 + 22 * (p.mKg / 500000);             // 重力 ∝ m
    var nl = gl / Math.cos(bank);                    // 支持力 = mg/cosα
    var ratio = p.force / (p.mKg * P.G);             // F/(mg) = v²/(gr)
    var comp = gl * Math.min(Math.tan(bank) * 4, 3.5); // N 水平分量（×4 示意放大）
    var fl = gl * Math.min(ratio * 4, 3.5);            // 向心力（×4 示意放大）

    drawArrow2D(cmx, cmy, 0, gl, '#555555', 9, 4);                            // G 竖直向下
    drawArrow2D(cmx, cmy, -Math.sin(bank) * nl, -Math.cos(bank) * nl, '#2e8b57', 9, 4); // N 垂直轨面
    // N 的水平分量（绿色虚线）
    dctx.save();
    dctx.strokeStyle = '#2e8b57';
    dctx.lineWidth = 2;
    dctx.setLineDash([5, 4]);
    dctx.beginPath();
    dctx.moveTo(cmx, cmy);
    dctx.lineTo(cmx - comp, cmy);
    dctx.stroke();
    dctx.restore();
    drawArrow2D(cmx, cmy, -fl, 0, '#e53935', 9, 4);                           // F 水平指向内侧
    // 差额段（橙色）：|F − N 水平分量|
    if (Math.abs(fl - comp) > 2) {
      var ds = cmx - Math.min(fl, comp);
      var de = cmx - Math.max(fl, comp);
      drawArrow2D(ds, cmy, de - ds, 0, '#e65100', 7, 3);
    }

    // 标注
    dctx.fillStyle = '#555555';
    dctx.fillText('G', cmx + 6, cmy + gl * 0.85);
    dctx.fillStyle = '#2e8b57';
    dctx.fillText('N', cmx - Math.sin(bank) * (nl + 10), cmy - Math.cos(bank) * (nl + 10) + 6);
    dctx.fillStyle = '#e53935';
    dctx.fillText('F', cmx - fl - 22, cmy + 6);

    // 平衡状态
    var tanA = Math.tan(bank);
    var status, scolor;
    if (ratio > tanA * 1.2) { status = '倾角不足，需轮缘侧向力'; scolor = '#e65100'; }
    else if (ratio < tanA * 0.8) { status = '倾角过大'; scolor = '#e65100'; }
    else { status = '倾角合适（有余量）'; scolor = '#2e8b57'; }
    dctx.fillStyle = scolor;
    dctx.textAlign = 'left';
    dctx.fillText(status, 12, 24);
    dctx.textAlign = 'start';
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
    orbit.dist = THREE.MathUtils.clamp(orbit.dist * Math.exp(e.deltaY * 0.001), 60, 2000);
    applyCamera();
  }, { passive: false });

  /* ================= 控制面板 ================= */
  var els = {
    speed: document.getElementById('speed'),
    radius: document.getElementById('radius'),
    mass: document.getElementById('mass'),
    bank: document.getElementById('bank'),
    bankVal: document.getElementById('bankVal'),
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
    idealBankVal: document.getElementById('idealBankVal'),
    balancedVVal: document.getElementById('balancedVVal'),
  };

  function syncSliders() {
    els.speed.value = state.speedKmh;
    els.radius.value = state.radiusM;
    els.mass.value = state.massT;
    els.bank.value = state.bankDeg;
    els.scaleSel.value = state.scaleMode;
  }

  function refreshValueLabels() {
    els.speedVal.textContent = P.formatSpeed(state.speedKmh);
    els.radiusVal.textContent = P.formatRadius(state.radiusM);
    els.massVal.textContent = P.formatMass(state.massT);
    els.bankVal.textContent = state.bankDeg + '°';
  }

  function updatePanel(p) {
    els.aVal.textContent = P.formatAccel(p.accel);
    els.fVal.textContent = P.formatForce(p.force);
    els.tVal.textContent = P.formatPeriod(p.period);
    els.idealBankVal.textContent = P.formatAngleDeg(P.idealBankAngle(p.vMs, p.rM)) + '（当前 α = ' + state.bankDeg + '°）';
    els.balancedVVal.textContent = P.formatSpeed(P.msToKmh(P.balancedSpeed(p.rM, state.bankDeg * Math.PI / 180)));
    els.scaleHint.textContent = '动画倍速：×' + state.scaleMode;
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
  els.bank.addEventListener('input', function () {
    state.bankDeg = Number(els.bank.value);
    refreshValueLabels();
  });

  els.playBtn.addEventListener('click', function () {
    state.playing = !state.playing;
    els.playBtn.textContent = state.playing ? '暂停' : '播放';
  });

  els.resetBtn.addEventListener('click', function () {
    state.speedKmh = 30;
    state.radiusM = 40;
    state.massT = 150;
    state.bankDeg = 10;
    state.playing = true;
    state.scaleMode = '5';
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
    drawForceDiagram(sim.p, sim.theta);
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
