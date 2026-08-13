# 向心力演示 · 火车轨道（3D 低模）实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 构建一个单文件、离线可用的 3D 网页演示：低模蒸汽火车在圆形轨道上做匀速圆周运动，可调速度/半径/质量，实时显示向心力公式与受力箭头。

**Architecture:** 源码分文件（HTML/CSS/JS），用 PowerShell 脚本把 three.js（UMD 构建）与全部源码内联生成最终单文件 `向心力演示.html`。物理计算抽成纯函数模块（双端导出：浏览器 `window.Physics` / Node `module.exports`），用 Node 内置 `node --test` 做单元测试；渲染与交互用 Three.js + 原生 JS（自定义轨道视角，无额外依赖）。

**Tech Stack:** Three.js 0.159.0 UMD（下载失败回退 0.147.0）、原生 HTML/CSS/JS、Node ≥18 内置测试运行器（node:test）、PowerShell 5.1 打包脚本。无 npm 依赖。

## Global Constraints

- 交付物：单个 UTF-8 **无 BOM** 的 `向心力演示.html`（位于 `D:\Projects\3d\`），双击打开、完全离线可用（three.js 内嵌），拷贝单文件即可迁移。
- 界面语言 zh-CN；面板字号 ≥18px（投影可读）；标题「向心力演示 · 火车轨道」。
- 参数滑块：速度 v 30–360 km/h（step 5，默认 72）；轨道半径 r 50–1000 m（step 10，默认 200）；列车质量 m 50–2000 t（step 10，默认 100）。
- 内部一律 SI（m/s、m、kg、N、s）计算；界面显示 km/h、m、t、kN、m/s²、s。
- 公式：a = v²/r，F = mv²/r，T = 2πr/v；自动倍速使画面每圈约 8 秒（倍速钳位 0.01–10000）；倍速只影响动画、不影响物理数值。
- 颜色：向心力箭头 `0xe53935`；速度箭头 `0x1e88e5`；天空 `0xcfe4f7`；地面 `0x8fbc6a`。
- 每个任务结束都要 git commit（仓库已初始化于 `D:\Projects\3d`，user.email `teacher@local`）。
- 测试与验证只允许使用：Node 内置 `node --test`、浏览器手动检查、（可选）playwright-cli 技能。

---

### Task 1: 项目脚手架与构建管线

**Files:**
- Create: `D:\Projects\3d\.gitignore`
- Create: `D:\Projects\3d\src\index.html`
- Create: `D:\Projects\3d\src\style.css`
- Create: `D:\Projects\3d\src\js\physics.js`（占位）
- Create: `D:\Projects\3d\src\js\main.js`（占位，验证管线用）
- Create: `D:\Projects\3d\build.ps1`
- Download: `D:\Projects\3d\vendor\three.min.js`

**Interfaces:**
- Produces: 构建命令 `powershell -File build.ps1` → 生成 `向心力演示.html`；浏览器打开 `src/index.html` 可运行开发版（三个脚本相对引用：`../vendor/three.min.js`、`js/physics.js`、`js/main.js`）。

- [ ] **Step 1: 创建 .gitignore**

内容（写入 `D:\Projects\3d\.gitignore`）：

```
node_modules/
*.log
.DS_Store
```

- [ ] **Step 2: 下载 three.js UMD 构建到 vendor/**

运行：

```powershell
New-Item -ItemType Directory -Force -Path vendor | Out-Null
Invoke-WebRequest -Uri 'https://cdn.jsdelivr.net/npm/three@0.159.0/build/three.min.js' -OutFile 'vendor\three.min.js'
(Get-Item 'vendor\three.min.js').Length
```

Expected: 文件大小 > 500000 字节，且内容含字符串 `THREE`。若 404 或大小不对，改用回退版本：

```powershell
Invoke-WebRequest -Uri 'https://cdn.jsdelivr.net/npm/three@0.147.0/build/three.min.js' -OutFile 'vendor\three.min.js'
```

（若网络命令被沙箱拒绝：用 `sandbox_permissions: workspace-write` 重试同一条命令一次，附一句理由。）

- [ ] **Step 3: 创建 src/index.html**

完整内容：

```html
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>向心力演示 · 火车轨道</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <div id="scene"></div>
  <div id="panel">
    <h1>向心力演示 · 火车轨道</h1>

    <div class="control">
      <label for="speed">速度 v <span id="speedVal">72 km/h</span></label>
      <input type="range" id="speed" min="30" max="360" step="5" value="72">
    </div>
    <div class="control">
      <label for="radius">轨道半径 r <span id="radiusVal">200 m</span></label>
      <input type="range" id="radius" min="50" max="1000" step="10" value="200">
    </div>
    <div class="control">
      <label for="mass">列车质量 m <span id="massVal">100 t</span></label>
      <input type="range" id="mass" min="50" max="2000" step="10" value="100">
    </div>

    <div class="buttons">
      <button id="playBtn">暂停</button>
      <button id="resetBtn">重置</button>
      <label for="scaleSel">动画倍速
        <select id="scaleSel">
          <option value="auto" selected>自动</option>
          <option value="1">1×</option>
          <option value="5">5×</option>
          <option value="20">20×</option>
        </select>
      </label>
    </div>

    <div id="formulas">
      <p>向心加速度 a = v²/r = <span class="big" id="aVal">–</span></p>
      <p>向心力 F = mv²/r = <span class="big" id="fVal">–</span></p>
      <p>周期 T = 2πr/v = <span id="tVal">–</span></p>
      <p class="hint" id="scaleHint"></p>
    </div>
  </div>

  <script src="../vendor/three.min.js"></script>
  <script src="js/physics.js"></script>
  <script src="js/main.js"></script>
</body>
</html>
```

- [ ] **Step 4: 创建 src/style.css**

完整内容：

```css
* { margin: 0; padding: 0; box-sizing: border-box; }
html, body { width: 100%; height: 100%; overflow: hidden; font-family: "Microsoft YaHei", "PingFang SC", sans-serif; }

#scene { position: fixed; inset: 0; }

#panel {
  position: fixed; left: 20px; top: 20px; width: 340px;
  background: rgba(255, 255, 255, 0.92);
  border-radius: 14px; padding: 18px 22px;
  box-shadow: 0 6px 24px rgba(0, 0, 0, 0.18);
  z-index: 10; user-select: none;
}
#panel h1 { font-size: 26px; margin-bottom: 10px; color: #2b3a4a; }

.control { margin: 12px 0; }
.control label {
  display: flex; justify-content: space-between;
  font-size: 20px; font-weight: bold; color: #333;
}
.control label span { color: #c62828; }
.control input[type=range] {
  width: 100%; height: 8px; margin-top: 6px;
  accent-color: #c62828; cursor: pointer;
}

.buttons { display: flex; gap: 10px; margin: 14px 0; align-items: center; flex-wrap: wrap; }
.buttons button {
  font-size: 20px; padding: 8px 18px; border: none; border-radius: 8px;
  cursor: pointer; background: #2f6fb3; color: #fff;
}
.buttons button#playBtn { background: #2e8b57; }
.buttons label { font-size: 18px; color: #333; }
.buttons select { font-size: 18px; padding: 6px 8px; }

#formulas {
  background: #f4f7fa; border-radius: 10px; padding: 12px 14px;
  font-size: 19px; line-height: 1.9; color: #222;
}
#formulas .big { font-size: 24px; font-weight: bold; color: #c62828; }
#formulas .hint { font-size: 18px; color: #777; margin-top: 6px; }
```

- [ ] **Step 5: 创建占位 src/js/physics.js**

完整内容：

```js
/* 占位：Task 2 将实现完整物理模块 */
window.Physics = {};
```

- [ ] **Step 6: 创建占位 src/js/main.js**

完整内容：

```js
/* 占位：验证打包管线（后续任务替换为本体） */
var container = document.getElementById('scene');
var renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
container.appendChild(renderer.domElement);

var scene = new THREE.Scene();
scene.background = new THREE.Color(0xcfe4f7);

var camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 1, 10000);
camera.position.set(0, 60, 120);
camera.lookAt(0, 0, 0);

var ground = new THREE.Mesh(
  new THREE.CircleGeometry(500, 48),
  new THREE.MeshBasicMaterial({ color: 0x8fbc6a })
);
ground.rotation.x = -Math.PI / 2;
scene.add(ground);

function animate() {
  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}
animate();
```

- [ ] **Step 7: 创建 build.ps1**

完整内容：

```powershell
# build.ps1 — 将源码与 three.js 库内联，生成单文件离线演示
$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot

$html    = Get-Content -Raw -Encoding UTF8 (Join-Path $root 'src\index.html')
$css     = Get-Content -Raw -Encoding UTF8 (Join-Path $root 'src\style.css')
$physics = Get-Content -Raw -Encoding UTF8 (Join-Path $root 'src\js\physics.js')
$main    = Get-Content -Raw -Encoding UTF8 (Join-Path $root 'src\js\main.js')
$three   = Get-Content -Raw -Encoding UTF8 (Join-Path $root 'vendor\three.min.js')

$html = $html.Replace('<link rel="stylesheet" href="style.css">', "<style>`n$css`n</style>")
$html = $html.Replace('<script src="../vendor/three.min.js"></script>', "<script>`n$three`n</script>")
$html = $html.Replace('<script src="js/physics.js"></script>', "<script>`n$physics`n</script>")
$html = $html.Replace('<script src="js/main.js"></script>', "<script>`n$main`n</script>")

if ($html.Contains('<script src') -or $html.Contains('<link rel')) {
  throw '内联替换失败：产物仍包含外部引用标签'
}

$out = Join-Path $root '向心力演示.html'
[System.IO.File]::WriteAllText($out, $html, (New-Object System.Text.UTF8Encoding($false)))
Write-Host "构建完成: $out ($([math]::Round((Get-Item $out).Length/1KB)) KB)"
```

- [ ] **Step 8: 运行构建并验证**

Run: `powershell -File build.ps1`（在 `D:\Projects\3d`）
Expected: 输出「构建完成 … KB」，且大小 ≈ 630 KB。

再验证单文件无外部引用：

```powershell
Select-String -Path '向心力演示.html' -Pattern '<script src|<link rel' -Quiet
```

Expected: 无匹配（返回 False，不输出任何行）。

- [ ] **Step 9: 浏览器验证**

用浏览器打开 `D:\Projects\3d\向心力演示.html`，应看到：淡蓝天空 + 绿色圆形草地，控制台无报错（F12 无红色错误）。拖动窗口大小不崩溃即可（占位版无交互）。

- [ ] **Step 10: Commit**

```powershell
git add .gitignore vendor src build.ps1 向心力演示.html
git commit -m "chore: 项目脚手架、three.js 依赖与单文件打包管线"
```

---

### Task 2: 物理计算核心模块（TDD）

**Files:**
- Modify: `D:\Projects\3d\src\js\physics.js`（占位 → 完整实现）
- Create: `D:\Projects\3d\test\physics.test.js`

**Interfaces:**
- Consumes: 无。
- Produces（浏览器 `window.Physics` / Node `module.exports` 同一对象，以下为完整 API，后续任务只使用这些名字）：
  - `kmhToMs(kmh) -> number`
  - `msToKmh(ms) -> number`
  - `tToKg(t) -> number`
  - `omega(vMs, rM) -> number`
  - `centripetalAccel(vMs, rM) -> number`（m/s²）
  - `centripetalForce(vMs, rM, mKg) -> number`（N）
  - `period(vMs, rM) -> number`（s）
  - `autoTimeScale(realPeriodS) -> number`（目标每圈 8 秒，钳位 0.01–10000）
  - `arrowLength(value, minValue, maxValue, maxLen) -> number`（平方根缩放，钳位 [0, maxLen]）
  - `toSig(x, n) -> string`（n 位有效数字，去尾零）
  - `formatSpeed(kmh) -> string`（如 `'72 km/h'`）
  - `formatRadius(m) -> string`
  - `formatMass(t) -> string`
  - `formatForce(N) -> string`（如 `'200 kN'`、`'3.47 kN'`、`'400,000 kN'`）
  - `formatAccel(mps2) -> string`（如 `'2.00 m/s² (0.2 g)'`）
  - `formatPeriod(s) -> string`
  - `G -> 9.8`

- [ ] **Step 0: 确认 Node 版本**

Run: `node --version`
Expected: ≥ v18（node:test 可用）。若机器没有 Node，向用户说明并暂停。

- [ ] **Step 1: 写失败测试 test/physics.test.js**

完整内容：

```js
const test = require('node:test');
const assert = require('node:assert/strict');
const Physics = require('../src/js/physics.js');

function approx(actual, expected, tol) {
  assert.ok(Math.abs(actual - expected) < tol,
    `期望 ${expected}±${tol}，实际 ${actual}`);
}

test('单位换算', () => {
  assert.equal(Physics.kmhToMs(72), 20);
  assert.equal(Physics.msToKmh(20), 72);
  assert.equal(Physics.tToKg(100), 100000);
});

test('向心加速度、向心力、周期、角速度', () => {
  assert.equal(Physics.centripetalAccel(20, 200), 2);
  assert.equal(Physics.centripetalAccel(100, 50), 200);
  assert.equal(Physics.centripetalForce(20, 200, 100000), 200000);
  assert.equal(Physics.centripetalForce(100, 50, 2000000), 4e8);
  approx(Physics.period(20, 200), 62.83185, 1e-4);
  assert.equal(Physics.omega(20, 200), 0.1);
});

test('自动倍速：目标每圈 8 秒', () => {
  approx(Physics.autoTimeScale(62.83185), 7.85398, 1e-3);
  approx(Physics.autoTimeScale(754), 94.25, 1e-3);
  approx(Physics.autoTimeScale(3.1416), 0.3927, 1e-3);
  assert.equal(Physics.autoTimeScale(1e6), 10000); // 上界钳位
  assert.equal(Physics.autoTimeScale(0.001), 0.01); // 下界钳位
});

test('箭头长度：平方根缩放 + 截断', () => {
  // F=200kN 时（范围 3472.222..4e8 N，最大长 40 m）≈ 0.887 m
  approx(Physics.arrowLength(200000, 3472.222, 4e8, 40), 0.8866, 0.005);
  assert.equal(Physics.arrowLength(0, 100, 200, 10), 0);   // 低于下限 → 0
  assert.equal(Physics.arrowLength(500, 100, 200, 10), 10); // 高于上限 → maxLen
});

test('数字格式化', () => {
  assert.equal(Physics.toSig(72, 3), '72');
  assert.equal(Physics.toSig(2, 3), '2');
  assert.equal(Physics.toSig(3.4722, 3), '3.47');
  assert.equal(Physics.toSig(62.83185, 3), '62.8');
  assert.equal(Physics.formatSpeed(72), '72 km/h');
  assert.equal(Physics.formatRadius(200), '200 m');
  assert.equal(Physics.formatMass(100), '100 t');
  assert.equal(Physics.formatForce(200000), '200 kN');
  assert.equal(Physics.formatForce(3472.2), '3.47 kN');
  assert.equal(Physics.formatForce(4e8), '400,000 kN');
  assert.equal(Physics.formatAccel(2), '2.00 m/s² (0.2 g)');
  assert.equal(Physics.formatAccel(200), '200.00 m/s² (20.4 g)');
  assert.equal(Physics.formatPeriod(62.83185), '62.8 s');
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `node --test test/physics.test.js`
Expected: FAIL（`Cannot find module '../src/js/physics.js'` 或断言错误——占位模块无这些函数）。

- [ ] **Step 3: 实现 src/js/physics.js（整体替换占位）**

完整内容：

```js
/* 向心力演示：物理计算核心（纯函数，无 DOM/渲染依赖）
 * 浏览器: window.Physics；Node: module.exports（供 node --test 使用）
 * 内部统一使用 SI 单位：m/s、m、kg、N、s */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.Physics = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var G = 9.8; // 重力加速度（显示用）

  /* ---------- 单位换算 ---------- */
  function kmhToMs(kmh) { return kmh / 3.6; }
  function msToKmh(ms) { return ms * 3.6; }
  function tToKg(t) { return t * 1000; }

  /* ---------- 匀速圆周运动 ---------- */
  function omega(vMs, rM) { return vMs / rM; } // rad/s
  function centripetalAccel(vMs, rM) { return (vMs * vMs) / rM; } // m/s²
  function centripetalForce(vMs, rM, mKg) { return (mKg * vMs * vMs) / rM; } // N
  function period(vMs, rM) { return (2 * Math.PI * rM) / vMs; } // s

  /* ---------- 动画倍速 ----------
   * 真实周期约 3s ~ 12min，自动倍速使画面每圈约 8 秒 */
  var AUTO_TARGET_LAP = 8;
  var SCALE_MIN = 0.01;
  var SCALE_MAX = 10000;
  function autoTimeScale(realPeriodS) {
    var s = realPeriodS / AUTO_TARGET_LAP;
    return Math.min(SCALE_MAX, Math.max(SCALE_MIN, s));
  }

  /* ---------- 箭头视觉长度 ----------
   * 按数值平方根缩放，避免极端参数下箭头过长/过短 */
  function arrowLength(value, minValue, maxValue, maxLen) {
    var v = Math.min(maxValue, Math.max(minValue, value));
    var n = (v - minValue) / (maxValue - minValue);
    return Math.sqrt(n) * maxLen;
  }

  /* ---------- 数字格式化 ---------- */
  function toSig(x, n) {
    if (!isFinite(x)) return String(x);
    if (x === 0) return '0';
    var neg = x < 0;
    var ax = Math.abs(x);
    var exp = Math.floor(Math.log10(ax));
    var factor = Math.pow(10, exp - (n - 1));
    var rounded = Math.round(ax / factor) * factor;
    var decimals = Math.max(0, -(exp - (n - 1)));
    var s = rounded.toFixed(decimals);
    s = s.replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');
    return (neg ? '-' : '') + s;
  }

  function groupDigits(s) {
    var parts = s.split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return parts.join('.');
  }

  function formatSpeed(kmh) { return toSig(kmh, 3) + ' km/h'; }
  function formatRadius(m) { return toSig(m, 3) + ' m'; }
  function formatMass(t) { return toSig(t, 3) + ' t'; }

  function formatForce(N) {
    if (Math.abs(N) < 1000) return toSig(N, 3) + ' N';
    return groupDigits(toSig(N / 1000, 3)) + ' kN';
  }

  function formatAccel(mps2) {
    return mps2.toFixed(2) + ' m/s² (' + (mps2 / G).toFixed(1) + ' g)';
  }

  function formatPeriod(s) { return toSig(s, 3) + ' s'; }

  return {
    G: G,
    kmhToMs: kmhToMs, msToKmh: msToKmh, tToKg: tToKg,
    omega: omega,
    centripetalAccel: centripetalAccel,
    centripetalForce: centripetalForce,
    period: period,
    autoTimeScale: autoTimeScale,
    arrowLength: arrowLength,
    toSig: toSig,
    formatSpeed: formatSpeed, formatRadius: formatRadius, formatMass: formatMass,
    formatForce: formatForce, formatAccel: formatAccel, formatPeriod: formatPeriod,
  };
}));
```

- [ ] **Step 4: 运行测试确认通过**

Run: `node --test test/physics.test.js`
Expected: 全部 PASS（tests 5, pass 5）。

- [ ] **Step 5: Commit**

```powershell
git add src/js/physics.js test/physics.test.js
git commit -m "feat: 物理计算核心模块（含 node:test 单元测试）"
```

---

### Task 3: 3D 场景与圆形轨道

**Files:**
- Modify: `D:\Projects\3d\src\js\main.js`（整体替换占位）

**Interfaces:**
- Consumes: `window.Physics`（Task 2）、全局 `THREE`（vendor/three.min.js）。
- Produces（后续任务引用，名字不得更改）：
  - 全局变量：`renderer`、`scene`、`camera`、`orbit`（`{yaw, pitch, dist, target: THREE.Vector3}`）
  - 函数：`applyCamera()`、`fitCameraToRadius(rM)`、`onResize()`、`makeLabel(text) -> THREE.Sprite`、`setLabelText(sprite, text)`、`setLabelScale(sprite, worldWidth)`、`disposeGroup(group)`、`buildTrack(radiusM)`
  - 常量：`RAIL_OFF = 0.72`、`SLEEPERS = 96`；全局 `trackGroup`、`centerLabel`

- [ ] **Step 1: 用以下完整内容替换 src/js/main.js**

```js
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
```

- [ ] **Step 2: 浏览器验证（打开 src/index.html）**

检查清单（全部满足才算通过）：
1. 淡蓝天空、绿色草地；
2. 圆形轨道：内/外两条钢轨 + 等间距枕木（96 根）+ 圆心白色圆盘；
3. 圆心上方有「圆心 O」文字标签；
4. 鼠标拖动可旋转视角，滚轮可缩放（缩放钳位 120–6000）；
5. 拖动窗口大小，画面自适应不拉伸；
6. F12 控制台无错误。

- [ ] **Step 3: Commit**

```powershell
git add src/js/main.js
git commit -m "feat: 3D 场景、圆形轨道、文字标签与轨道视角控制"
```

---

### Task 4: 低模蒸汽火车与圆周运动

**Files:**
- Modify: `D:\Projects\3d\src\js\main.js`（三处精确插入/替换，见下）

**Interfaces:**
- Consumes: Task 3 的 `buildTrack`、`fitCameraToRadius`、全局 `scene`；`window.Physics`。
- Produces（后续任务引用）：
  - 全局 `state`：`{ speedKmh, radiusM, massT, playing, scaleMode, theta }`（`scaleMode: 'auto'|'1'|'5'|'20'`）
  - 函数：`physics() -> {vMs, rM, mKg, omega, accel, force, period}`、`effectiveScale() -> number`、`buildTrain()`、`placeOnTrack(obj, theta, rM)`、`rollWheels(list, arcMeters)`、`updateSim(dt) -> {p, theta}`
  - 全局：`trainGroup`、`carriageGroup`、`wheels`、`carriageWheels`、`CARRIAGE_ARC_OFFSET = 8.5`、`lastTheta`

先读取 `src/js/main.js` 再依次应用以下三处修改（锚点字符串均唯一）。

- [ ] **Step 1: 编辑 A —— 插入状态与物理段**

把：

```
  'use strict';
  var P = window.Physics;

  /* ================= 渲染基础 ================= */
```

替换为：

```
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
```

- [ ] **Step 2: 编辑 B —— 在「视角控制」注释前插入火车段**

把：

```
  /* ================= 视角控制（拖动旋转 / 滚轮缩放） ================= */
```

替换为：

```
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

  /* ================= 视角控制（拖动旋转 / 滚轮缩放） ================= */
```

- [ ] **Step 3: 编辑 C —— 渲染循环接入运动，启动时建火车**

把：

```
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
```

替换为：

```
  /* ================= 渲染循环 ================= */
  var last = performance.now();
  function animate(now) {
    requestAnimationFrame(animate);
    var dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    updateSim(dt);
    renderer.render(scene, camera);
  }

  /* ================= 启动 ================= */
  buildTrack(state.radiusM);
  fitCameraToRadius(state.radiusM);
  buildTrain();
  requestAnimationFrame(animate);
```

- [ ] **Step 4: 浏览器验证（打开 src/index.html）**

检查清单：
1. 蒸汽机车（锅炉+驾驶室+烟囱+铜色前盖）+ 车厢沿轨道顺时针匀速行驶；
2. 车头始终朝运动方向（切线方向）；
3. 车轮随运动滚动，暂停与否由 `state.playing` 控制（默认 true）；
4. 默认参数（72 km/h、200 m）自动倍速下每圈约 8 秒；
5. 车厢跟在车头后同一圆周上，任意位置两者保持约 8.5 m 弧距；
6. 放大视角检查：车轮底部落在钢轨顶面（高度 0.44），车身不悬空不陷入地面；
7. 控制台无错误。

- [ ] **Step 5: Commit**

```powershell
git add src/js/main.js
git commit -m "feat: 低模蒸汽火车、车厢与匀速圆周运动"
```

---

### Task 5: 向心力与速度箭头（含文字标签）

**Files:**
- Modify: `D:\Projects\3d\src\js\main.js`（两处精确插入/替换）

**Interfaces:**
- Consumes: Task 3 的 `makeLabel/setLabelText/setLabelScale`；Task 4 的 `state`、`updateSim`；`P.arrowLength`、`P.formatForce`、`P.formatSpeed`。
- Produces: `updateArrows(p, theta)`、`LIMITS`（`{F_MIN, F_MAX, V_MIN, V_MAX}`）、`ARROW_H = 2.2`。

- [ ] **Step 1: 编辑 A —— 在「视角控制」注释前插入箭头段**

把：

```
  /* ================= 视角控制（拖动旋转 / 滚轮缩放） ================= */
```

替换为：

```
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
```

- [ ] **Step 2: 编辑 B —— 渲染循环调用 updateArrows**

把：

```
    updateSim(dt);
    renderer.render(scene, camera);
```

替换为：

```
    var sim = updateSim(dt);
    updateArrows(sim.p, sim.theta);
    renderer.render(scene, camera);
```

- [ ] **Step 3: 浏览器验证（打开 src/index.html）**

检查清单：
1. 红色箭头从火车指向圆心、蓝色箭头沿切线指向前进方向，随火车一起移动；
2. 两个箭头旁文字标签：「向心力 F = 200 kN」「速度 v = 72 km/h」（默认参数）；
3. 箭头起点在车体中部高度（约 2.2 m），不穿入地面；
4. 火车转到轨道任意位置，红色箭头始终指向圆心 O，蓝色箭头始终沿切线；
5. 控制台无错误。

- [ ] **Step 4: Commit**

```powershell
git add src/js/main.js
git commit -m "feat: 向心力/速度箭头与实时标签"
```

---

### Task 6: 控制面板与状态联动

**Files:**
- Modify: `D:\Projects\3d\src\js\main.js`（三处精确插入/替换）

**Interfaces:**
- Consumes: Task 3/4/5 全部产物；`P.formatAccel/formatForce/formatPeriod/formatSpeed/formatRadius/formatMass/toSig`。
- Produces: `updatePanel(p)`、`syncSliders()`、`refreshValueLabels()`、`setSpeed(v)`、`setRadius(v)`、`setMass(v)`。

- [ ] **Step 1: 编辑 A —— 在「渲染循环」注释前插入面板段**

把：

```
  /* ================= 渲染循环 ================= */
  var last = performance.now();
```

替换为：

```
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
```

- [ ] **Step 2: 编辑 B —— 渲染循环调用 updatePanel**

把：

```
    var sim = updateSim(dt);
    updateArrows(sim.p, sim.theta);
    renderer.render(scene, camera);
```

替换为：

```
    var sim = updateSim(dt);
    updateArrows(sim.p, sim.theta);
    updatePanel(sim.p);
    renderer.render(scene, camera);
```

- [ ] **Step 3: 编辑 C —— 启动时同步滑块**

把：

```
  /* ================= 启动 ================= */
  buildTrack(state.radiusM);
  fitCameraToRadius(state.radiusM);
  buildTrain();
  requestAnimationFrame(animate);
```

替换为：

```
  /* ================= 启动 ================= */
  buildTrack(state.radiusM);
  fitCameraToRadius(state.radiusM);
  buildTrain();
  syncSliders();
  refreshValueLabels();
  requestAnimationFrame(animate);
```

- [ ] **Step 4: 浏览器验证（打开 src/index.html）**

检查清单（参数组合数值用下面表格核对）：
1. 面板显示三个滑块当前值（72 km/h、200 m、100 t）、公式卡显示 a=2.00 m/s² (0.2 g)、F=200 kN、T=62.8 s；
2. 拖动速度滑块：数值标签与箭头长度即时变化；
3. 拖动半径滑块：轨道重建、相机自动适配、公式卡更新；
4. 拖动质量滑块：只有 F 变化，a/T 不变；
5. 播放/暂停按钮：暂停时火车与车轮停住、箭头保留；按钮文字在「播放/暂停」间切换；
6. 重置按钮：参数恢复默认（72/200/100）、轨道重建、火车回到初始角度并继续运动；
7. 动画倍速下拉：1× 时默认参数约 62.8 s/圈；自动时提示行显示当前倍速（约 ×7.85）；
8. 组合校验表：

| v (km/h) | r (m) | m (t) | a 面板 | F 面板 | T 面板 |
|---|---|---|---|---|---|
| 30 | 1000 | 50 | 0.07 m/s² (0.0 g) | 3.47 kN | 754 s |
| 360 | 50 | 2000 | 200.00 m/s² (20.4 g) | 400,000 kN | 3.14 s |

9. 控制台无错误。

- [ ] **Step 5: Commit**

```powershell
git add src/js/main.js
git commit -m "feat: 控制面板、滑块联动与实时公式显示"
```

---

### Task 7: 打包交付与全面验收

**Files:**
- Regenerate: `D:\Projects\3d\向心力演示.html`（运行 build.ps1）
- Modify: `D:\Projects\3d\src\js\main.js`（仅当验收发现数值/视觉问题时的微调，无问题则不改）

**Interfaces:**
- Consumes: 全部前序任务产物。

- [ ] **Step 1: 重新构建最终单文件**

Run: `powershell -File build.ps1`（在 `D:\Projects\3d`）
Expected: 「构建完成」且无报错。

- [ ] **Step 2: 单文件自包含检查**

```powershell
Select-String -Path '向心力演示.html' -Pattern '<script src|<link rel' -Quiet
```

Expected: 无匹配。

- [ ] **Step 3: 离线打开检查（playwright-cli 技能，若可用）**

加载 `playwright-cli` 技能后：用 `context.setOffline(true)` 打开 `file:///D:/Projects/3d/向心力演示.html`，断言：页面标题为「向心力演示 · 火车轨道」、`#panel` 可见、canvas 存在、无页面 JS 错误。若 playwright 不可用，改为手动：断开网络后双击文件，验证渲染正常。

- [ ] **Step 4: 数值抽查（断网 + 浏览器手动，与 Task 6 校验表一致）**

默认值：a=2.00 m/s² (0.2 g)、F=200 kN、T=62.8 s；边界组合同 Task 6 表格。

- [ ] **Step 5: 视觉效果终检**

1. 火车、车厢、箭头、标签、圆心标记全部正常；
2. 投影大屏模拟（窗口最大化）下面板文字清晰、布局不重叠；
3. 快速拖动滑块无卡顿、无内存暴涨（任务管理器观察 ≥1 分钟）；
4. 半径 50 与 1000 两极端下轨道完整可见、相机自适应正常。

- [ ] **Step 6: 最终 Commit**

```powershell
git add -A
git commit -m "chore: 打包最终单文件交付物"
```

---

## Self-Review 记录（写作时已完成）

- Spec 覆盖：规格第 2 节（结构/交付）→ Task 1、7；第 3 节（场景/火车/箭头/视角）→ Task 3、4、5；第 4 节（面板/滑块/公式卡/倍速）→ Task 6 + Task 1 HTML；第 5 节（物理逻辑）→ Task 2、4；第 6 节（边界容错）→ Task 2 钳位与 Task 6 校验表；第 7 节（验证）→ Task 7。无缺口。
- 占位符扫描：无 TBD/TODO。
- 类型一致性：`updateSim` 返回 `{p, theta}` 在 Task 4/5/6 一致；`Physics` API 名在 Task 2 定义、Task 4/5/6 引用一致；`makeLabel/setLabelText/setLabelScale` 在 Task 3 定义、Task 5 引用一致。
