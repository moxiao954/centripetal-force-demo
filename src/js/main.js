/* 向心力演示 · 火车轨道：3D 场景与轨道（本文件随任务逐步扩展） */
(function () {
  'use strict';
  var P = window.Physics;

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
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.font = 'bold 72px "Microsoft YaHei", "PingFang SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 14;
    ctx.strokeStyle = 'rgba(255,255,255,0.92)';
    ctx.strokeText(text, canvas.width / 2, canvas.height / 2);
    ctx.fillStyle = '#1f2937';
    ctx.fillText(text, canvas.width / 2, canvas.height / 2);
    sprite.material.map.needsUpdate = true;
  }

  function setLabelScale(sprite, worldWidth) {
    sprite.scale.set(worldWidth, worldWidth * 160 / 512, 1);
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
    setLabelScale(centerLabel, 26);
    trackGroup.add(centerLabel);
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

  /* ================= 渲染循环 ================= */
  var last = performance.now();
  function animate(now) {
    requestAnimationFrame(animate);
    var dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    renderer.render(scene, camera);
  }

  /* ================= 启动 ================= */
  buildTrack(200);
  fitCameraToRadius(200);
  requestAnimationFrame(animate);
})();
