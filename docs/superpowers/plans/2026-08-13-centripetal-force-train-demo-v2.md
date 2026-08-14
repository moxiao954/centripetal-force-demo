# 向心力演示 V2（浮页受力分析 + 视觉比例调整）实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 按 V2 修订调整演示：半径范围缩至 20–150 m、火车放大 1.5 倍、移除 3D 箭头，新增右侧「受力分析」浮页（2D 俯视受力示意图实时旋转）。

**Architecture:** 复用现有单文件打包管线；浮页用固定定位 HTML + 2D Canvas 每帧重绘（与 3D 场景共享同一 theta/physics 数据）；3D 场景删除箭头相关代码。物理模块 physics.js 不改。

**Tech Stack:** 同 V1（Three.js 0.159 UMD、原生 JS、PowerShell 打包、node:test）。

## Global Constraints

- 交付物：单个 UTF-8 **无 BOM** 的 `向心力演示.html`（D:\Projects\3d\），双击离线可用；构建命令 `powershell -File build.ps1`（含失败即报错断言）。
- 界面语言 zh-CN；面板与浮页字号 ≥18px（投影可读）。
- 参数滑块：速度 v 30–360 km/h（step 5，默认 72）；**轨道半径 r 20–150 m（step 5，默认 60）**；质量 m 50–2000 t（step 10，默认 100）。
- 颜色：向心力红 `#e53935`；速度蓝 `#1e88e5`；天空 `0xcfe4f7`；地面 `0x8fbc6a`。
- 内部 SI 计算；公式 a=v²/r、F=mv²/r、T=2πr/v；自动倍速每圈约 8 秒；倍速不影响物理数值。
- 项目约定（AGENTS.md）：课堂辅助展示用途，功能正确即可，小细节不纠结、不停下询问。
- 每个任务结束 git commit（只提交本任务相关文件）。分支：feature/v2-visual（由控制器创建）。

---

### Task 1: 浮页标记与样式、半径滑块参数

**Files:**
- Modify: `D:\Projects\3d\src\index.html`
- Modify: `D:\Projects\3d\src\style.css`

**Interfaces:**
- Produces: 浮页 DOM `#forcePanel` 与画布 `<canvas id="forceDiagram" width="280" height="280">`（Task B 的 `document.getElementById('forceDiagram')` 依赖此 id）；半径滑块新属性（min=20 max=150 step=5 value=60）。

- [ ] **Step 1: 修改 index.html 的半径滑块**

把：

```html
      <label for="radius">轨道半径 r <span id="radiusVal">200 m</span></label>
      <input type="range" id="radius" min="50" max="1000" step="10" value="200">
```

替换为：

```html
      <label for="radius">轨道半径 r <span id="radiusVal">60 m</span></label>
      <input type="range" id="radius" min="20" max="150" step="5" value="60">
```

- [ ] **Step 2: 在 index.html 的脚本引用前插入浮页**

把：

```html
  <script src="../vendor/three.min.js"></script>
```

替换为：

```html
  <div id="forcePanel">
    <h2>受力分析</h2>
    <canvas id="forceDiagram" width="280" height="280"></canvas>
    <p class="legend"><span class="dot f">F</span> 向心力（指向圆心）</p>
    <p class="legend"><span class="dot v">v</span> 速度（沿切线）</p>
  </div>

  <script src="../vendor/three.min.js"></script>
```

- [ ] **Step 3: 在 style.css 末尾追加浮页样式**

在文件末尾追加：

```css
#forcePanel {
  position: fixed; right: 20px; top: 20px; width: 320px;
  background: rgba(255, 255, 255, 0.92);
  border-radius: 14px; padding: 16px 20px;
  box-shadow: 0 6px 24px rgba(0, 0, 0, 0.18);
  z-index: 10; text-align: center; user-select: none;
}
#forcePanel h2 { font-size: 22px; color: #2b3a4a; margin-bottom: 8px; }
#forceDiagram { width: 280px; height: 280px; }
#forcePanel .legend { font-size: 18px; color: #333; text-align: left; margin-top: 4px; }
#forcePanel .legend .dot { font-weight: bold; margin-right: 6px; }
#forcePanel .legend .dot.f { color: #e53935; }
#forcePanel .legend .dot.v { color: #1e88e5; }
```

- [ ] **Step 4: 静态验证**

```powershell
Select-String -Path 'src\index.html' -Pattern 'id="forceDiagram"|min="20"|value="60"' | Measure-Object | Select-Object -ExpandProperty Count
```

Expected: ≥ 3；且 `Select-String -Path 'src\index.html' -Pattern 'max="1000"' -Quiet` → False。

- [ ] **Step 5: Commit**

```powershell
git add src/index.html src/style.css
git commit -m "feat: 受力分析浮页与半径滑块参数(20-150m)"
```

---

### Task 2: 场景与浮页逻辑（main.js 8 处精确修改）

**Files:**
- Modify: `D:\Projects\3d\src\js\main.js`

**Interfaces:**
- Consumes: Task 1 的 `#forceDiagram` canvas；`window.Physics`。
- Produces: `drawForceDiagram(p, theta)`、`drawArrow2D(x0, y0, dx, dy, color, head, lw)`；删除 `updateArrows`/`LIMITS`/`ARROW_H`/`maxArrowLen`/`forceArrow`/`velArrow`/`forceLabel`/`velLabel` 及 3D 箭头渲染。

操作方式：先 read 全文，逐个确认锚点唯一，再按顺序应用 8 处编辑。锚点逐字符匹配（含缩进与注释）。

- [ ] **Step 1: 编辑 1 —— 默认半径**

把 `  var state = {` 块中的：

```
    radiusM: 200,
```

替换为：

```
    radiusM: 60,
```

（确认旧字符串唯一：state 初始化处。）

- [ ] **Step 2: 编辑 2 —— 机车放大 1.5 倍**

把：

```
    var superGroup = new THREE.Group();
    superGroup.position.y = RAIL_TOP;
    trainGroup.add(superGroup);
```

替换为：

```
    var superGroup = new THREE.Group();
    superGroup.position.y = RAIL_TOP;
    superGroup.scale.set(1.5, 1, 1.5); // 火车放大 1.5 倍（y 不变，保持贴轨）
    trainGroup.add(superGroup);
```

- [ ] **Step 3: 编辑 3 —— 车厢放大 1.5 倍**

把：

```
    var cSuper = new THREE.Group();
    cSuper.position.y = RAIL_TOP;
    carriageGroup.add(cSuper);
```

替换为：

```
    var cSuper = new THREE.Group();
    cSuper.position.y = RAIL_TOP;
    cSuper.scale.set(1.5, 1, 1.5); // 车厢放大 1.5 倍
    carriageGroup.add(cSuper);
```

- [ ] **Step 4: 编辑 4 —— 车厢弧距**

把：

```
  var CARRIAGE_ARC_OFFSET = 8.5; // 车厢中心与车头中心沿轨道的弧长（米）
```

替换为：

```
  var CARRIAGE_ARC_OFFSET = 13; // 车厢中心与车头中心沿轨道的弧长（米）
```

- [ ] **Step 5: 编辑 5 —— 相机自适应**

把：

```
    orbit.dist = THREE.MathUtils.clamp(rM * 2.4 + 260, 420, 2600);
```

替换为：

```
    orbit.dist = THREE.MathUtils.clamp(rM * 2.2 + 60, 100, 800);
```

- [ ] **Step 6: 编辑 6 —— 滚轮缩放钳位**

把：

```
    orbit.dist = THREE.MathUtils.clamp(orbit.dist * Math.exp(e.deltaY * 0.001), 120, 6000);
```

替换为：

```
    orbit.dist = THREE.MathUtils.clamp(orbit.dist * Math.exp(e.deltaY * 0.001), 60, 2000);
```

- [ ] **Step 7: 编辑 7 —— 用浮页受力图代码替换整个「受力箭头」段**

把从 `  /* ================= 受力箭头 ================= */` 起、到 `  /* ================= 视角控制（拖动旋转 / 滚轮缩放） ================= */` 之前（不含后者）的整段，替换为：

```js
  /* ================= 受力分析浮页（2D 俯视示意图） ================= */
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
    var cx = w / 2, cy = h / 2;
    var R = Math.min(w, h) * 0.36;
    var tx = cx + Math.cos(theta) * R;
    var ty = cy + Math.sin(theta) * R;

    dctx.clearRect(0, 0, w, h);

    // 轨道圆
    dctx.beginPath();
    dctx.arc(cx, cy, R, 0, Math.PI * 2);
    dctx.strokeStyle = '#7c8894';
    dctx.lineWidth = 3;
    dctx.stroke();
    // 圆心
    dctx.beginPath();
    dctx.arc(cx, cy, 3, 0, Math.PI * 2);
    dctx.fillStyle = '#555555';
    dctx.fill();

    // 火车（矩形，长轴沿切线）
    dctx.save();
    dctx.translate(tx, ty);
    dctx.rotate(Math.atan2(Math.cos(theta), -Math.sin(theta)));
    dctx.fillStyle = '#3a352f';
    dctx.fillRect(-15, -7, 30, 14);
    dctx.restore();

    // 向心力：从火车指向圆心（红色）
    drawArrow2D(tx, ty, (cx - tx) * 0.7, (cy - ty) * 0.7, '#e53935', 9, 4);
    // 速度：沿切线（蓝色）
    drawArrow2D(tx, ty, -Math.sin(theta) * 44, Math.cos(theta) * 44, '#1e88e5', 9, 4);

    // 标注
    dctx.font = 'bold 18px "Microsoft YaHei", "PingFang SC", sans-serif';
    dctx.fillStyle = '#e53935';
    dctx.fillText('F', cx + (tx - cx) * 0.35 - 6, cy + (ty - cy) * 0.35 - 8);
    dctx.fillStyle = '#1e88e5';
    dctx.fillText('v', tx - Math.sin(theta) * 54, ty + Math.cos(theta) * 54 - 8);
  }
```

被替换的旧段（锚点，必须与当前文件一致；从「受力箭头」注释到 updateArrows 函数结束）：

```js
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
```

若实际文件中该段与上述锚点不完全一致（例如换行差异），停止并报告 BLOCKED，不得自行裁剪。

- [ ] **Step 8: 编辑 8 —— 渲染循环调用浮页图、重置默认半径**

把：

```
    var sim = updateSim(dt);
    updateArrows(sim.p, sim.theta);
    updatePanel(sim.p);
    renderer.render(scene, camera);
```

替换为：

```
    var sim = updateSim(dt);
    drawForceDiagram(sim.p, sim.theta);
    updatePanel(sim.p);
    renderer.render(scene, camera);
```

再把 reset 回调中的：

```
    state.radiusM = 200;
```

替换为：

```
    state.radiusM = 60;
```

- [ ] **Step 9: 静态验证**

```powershell
node --check src/js/main.js
Select-String -Path 'src\js\main.js' -Pattern 'forceArrow|velArrow|updateArrows|ARROW_H|LIMITS|maxArrowLen' -Quiet
```

Expected: `node --check` 退出码 0；第二个命令 → False（无残留引用）。另外 `Select-String -Path 'src\js\main.js' -Pattern 'drawForceDiagram' -Quiet` → True。

- [ ] **Step 10: Commit**

```powershell
git add src/js/main.js
git commit -m "feat: 半径20-150m、火车放大1.5倍、受力分析移至右侧浮页"
```

---

### Task 3: 打包与验收

**Files:**
- Regenerate: `D:\Projects\3d\向心力演示.html`

- [ ] **Step 1: 重建并检查**

```powershell
powershell -File build.ps1
Select-String -Path '向心力演示.html' -Pattern '<script src|<link rel' -Quiet
Select-String -Path '向心力演示.html' -Pattern 'id="forceDiagram"|min="20"|drawForceDiagram' -Quiet
```

Expected: 构建完成无报错；第一条 → False；第二条 → True。首字节应为 `3C 21 44`（UTF-8 无 BOM）。

- [ ] **Step 2: 数值抽查（Node 直接调用 physics.js，记录输出）**

默认 72/60/100：a = 6.67 m/s² (0.7 g)、F = 667 kN、T = 18.8 s
边界 30/150/50：a = 0.46 m/s² (0.0 g)、F = 23.1 kN、T = 113 s
边界 360/20/2000：a = 500.00 m/s² (51.0 g)、F = 1,000,000 kN、T = 1.26 s

（命令示例：`node -e "const P=require('./src/js/physics.js'); console.log(P.formatAccel(P.centripetalAccel(P.kmhToMs(72),60)), P.formatForce(P.centripetalForce(P.kmhToMs(72),60,P.tToKg(100))), P.formatPeriod(P.period(P.kmhToMs(72),60)))"`）

- [ ] **Step 3: 运行单元测试**

`node test/physics.test.js` → 5/5 pass。

- [ ] **Step 4: 代码证据核对（沙箱禁浏览器，逐条给证据）**

1. 3D 场景已无箭头/箭头标签（main.js 无 forceArrow/velArrow，浮页图在 drawForceDiagram）
2. 浮页画布每帧重绘（animate 中调用 drawForceDiagram(sim.p, sim.theta)，theta 来自 updateSim）
3. 半径滑块 20–150 与默认 60（index.html）
4. 火车/车厢 1.5 倍（superGroup/cSuper scale）
5. 相机/滚轮钳位（100–800 / 60–2000）
6. 重置回 60 m

- [ ] **Step 5: Commit**

```powershell
git add -A
git commit -m "chore: V2 打包最终单文件交付物"
```

（.superpowers/ 已被 .gitignore 忽略。）

---

## Self-Review 记录（写作时已完成）

- Spec V2 修订 5 条 → Task 1（第 1、3 条 UI 部分）、Task 2（第 1、2、3、4 条）、Task 3（打包与验收）。
- 占位符扫描：无 TBD/TODO。
- 类型一致性：`drawForceDiagram(p, theta)` 签名在 Task 2 定义与调用一致；`#forceDiagram` id 在 Task 1 定义、Task 2 引用一致。
- 已知取舍（AGENTS.md 约定，不再纠结）：火车 x/z 缩放使车轮横向与轨距略偏、椭圆轮廓不可见级；浮页示意箭头为固定长度（数值由公式卡承担）。
