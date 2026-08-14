# 向心力演示 V5（倾角滑块 + 截面受力图 + 比例修正）实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 半径范围 15–60 m；新增「轨道倾角 α」滑块（0–30°，默认 10°）；火车 y 方向同步放大（不扁）；数据卡 F 排第一；受力分析浮页改为火车截面图（G/N/F 三力随倾角实时动）。

**Architecture:** index.html/style.css 加滑块与图例、调公式卡顺序；main.js 加 bankDeg 状态与 DOM 接线、scale 改等比例、drawForceDiagram 重写为截面图。物理模块 physics.js 不改（倾角不进入圆周运动公式）。

## Global Constraints

- 交付物：单个 UTF-8 无 BOM 的 `向心力演示.html`（D:\Projects\3d\），双击离线可用；构建 `powershell -File build.ps1`。
- 界面语言 zh-CN；字号 ≥18px；颜色：向心力红 `#e53935`、支持力绿 `#2e8b57`、重力灰 `#555555`。
- 参数：v 20–160 km/h（step 5，默认 72）；r **15–60 m**（step 5，默认 40）；m 50–500 t（step 10，默认 150）；**倾角 α 0–30°（step 1，默认 10°）**。
- 火车/车厢 **scale(2.5, 2.5, 2.5)**；CARRIAGE_ARC_OFFSET = 21 不变。
- 右侧数据卡顺序：F、a、T（+倍速提示）。
- 项目约定（AGENTS.md）：课堂辅助展示，功能正确即可，小细节不纠结、不停下询问。
- 每个任务结束 git commit（只提交本任务相关文件）。分支：feature/v5-bank（由控制器创建）。

---

### Task 1: 面板与图例（index.html + style.css）

**Files:**
- Modify: `D:\Projects\3d\src\index.html`
- Modify: `D:\Projects\3d\src\style.css`

**Interfaces:**
- Produces: 新滑块 `#bank`（0–30 step 1 value 10）与值标签 `#bankVal`（初始「10°」）；图例更新为 F/N/G 三行（class `.dot f/n/g`）；公式卡顺序 F、a、T。

- [ ] **Step 1: 半径范围 15–60**

把：

```html
      <input type="range" id="radius" min="15" max="120" step="5" value="40">
```

替换为：

```html
      <input type="range" id="radius" min="15" max="60" step="5" value="40">
```

- [ ] **Step 2: 在半径滑块后插入倾角滑块**

把：

```html
    <div class="control">
      <label for="mass">列车质量 m <span id="massVal">150 t</span></label>
      <input type="range" id="mass" min="50" max="500" step="10" value="150">
    </div>
```

替换为：

```html
    <div class="control">
      <label for="bank">轨道倾角 α <span id="bankVal">10°</span></label>
      <input type="range" id="bank" min="0" max="30" step="1" value="10">
    </div>
    <div class="control">
      <label for="mass">列车质量 m <span id="massVal">150 t</span></label>
      <input type="range" id="mass" min="50" max="500" step="10" value="150">
    </div>
```

- [ ] **Step 3: 公式卡顺序改为 F 第一**

把：

```html
    <div id="formulas">
      <p>向心加速度 a = v²/r = <span class="big" id="aVal">–</span></p>
      <p>向心力 F = mv²/r = <span class="big" id="fVal">–</span></p>
      <p>周期 T = 2πr/v = <span id="tVal">–</span></p>
      <p class="hint" id="scaleHint"></p>
    </div>
```

替换为：

```html
    <div id="formulas">
      <p>向心力 F = mv²/r = <span class="big" id="fVal">–</span></p>
      <p>向心加速度 a = v²/r = <span class="big" id="aVal">–</span></p>
      <p>周期 T = 2πr/v = <span id="tVal">–</span></p>
      <p class="hint" id="scaleHint"></p>
    </div>
```

- [ ] **Step 4: 图例改为 F/N/G 三行**

把：

```html
    <p class="legend"><span class="dot f">F</span> 向心力（指向圆心）</p>
    <p class="legend"><span class="dot v">v</span> 速度（沿切线）</p>
```

替换为：

```html
    <p class="legend"><span class="dot f">F</span> 向心力（指向弯道内侧）</p>
    <p class="legend"><span class="dot n">N</span> 支持力（垂直轨面）</p>
    <p class="legend"><span class="dot g">G</span> 重力（竖直向下）</p>
```

- [ ] **Step 5: style.css 新增图例颜色**

在文件末尾追加：

```css
#forcePanel .legend .dot.n { color: #2e8b57; }
#forcePanel .legend .dot.g { color: #555555; }
```

- [ ] **Step 6: 验证**

```powershell
Select-String -Path 'src\index.html' -Pattern 'max="60"|id="bank"|id="bankVal"|dot n|dot g' | ForEach-Object { "$($_.LineNumber): $($_.Line.Trim())" }
```

Expected: 5 行输出（各标记存在一次）；`Select-String -Path 'src\index.html' -Pattern 'max="120"|dot v' -Quiet` → False。

- [ ] **Step 7: Commit**

```powershell
git add src/index.html src/style.css
git commit -m "feat: 半径15-60m、倾角滑块、公式卡F优先、截面图图例"
```

---

### Task 2: 状态接线、比例与截面受力图（main.js）

**Files:**
- Modify: `D:\Projects\3d\src\js\main.js`

**Interfaces:**
- Consumes: Task 1 的 `#bank`/`#bankVal` DOM。
- Produces: `state.bankDeg`（0–30，默认 10）；`drawForceDiagram(p, theta)` 重写为截面图（G/N/F）；`drawArrow2D` 不变。

- [ ] **Step 1: state 增加 bankDeg**

把：

```
    massT: 100,
```

（注意：当前文件为 V4 状态，massT 已是 150。实际替换目标为下面这行——先读文件确认，若文件里是 `massT: 150,` 则用 150 版本锚点。）

把：

```
    massT: 150,
```

替换为：

```
    massT: 150,
    bankDeg: 10,
```

- [ ] **Step 2: els 增加 bank 引用**

把：

```
    mass: document.getElementById('mass'),
```

替换为：

```
    mass: document.getElementById('mass'),
    bank: document.getElementById('bank'),
    bankVal: document.getElementById('bankVal'),
```

- [ ] **Step 3: syncSliders / refreshValueLabels / 事件接线 / reset**

把：

```
    els.mass.value = state.massT;
```

替换为：

```
    els.mass.value = state.massT;
    els.bank.value = state.bankDeg;
```

把：

```
    els.massVal.textContent = P.formatMass(state.massT);
```

替换为：

```
    els.massVal.textContent = P.formatMass(state.massT);
    els.bankVal.textContent = state.bankDeg + '°';
```

把：

```
  els.mass.addEventListener('input', function () { setMass(Number(els.mass.value)); });
```

替换为：

```
  els.mass.addEventListener('input', function () { setMass(Number(els.mass.value)); });
  els.bank.addEventListener('input', function () {
    state.bankDeg = Number(els.bank.value);
    refreshValueLabels();
  });
```

把（reset 回调内）：

```
    state.massT = 150;
```

替换为：

```
    state.massT = 150;
    state.bankDeg = 10;
```

- [ ] **Step 4: 火车比例修正（y 等比例放大）**

把：

```
    superGroup.scale.set(2.5, 1, 2.5); // 火车放大 2.5 倍（y 不变，保持贴轨）
```

替换为：

```
    superGroup.scale.set(2.5, 2.5, 2.5); // 火车等比例放大 2.5 倍
```

把：

```
    cSuper.scale.set(2.5, 1, 2.5); // 车厢放大 2.5 倍
```

替换为：

```
    cSuper.scale.set(2.5, 2.5, 2.5); // 车厢等比例放大 2.5 倍
```

- [ ] **Step 5: drawForceDiagram 重写为截面图**

把当前文件中从 `  /* ================= 受力分析浮页（2D 俯视示意图） ================= */` 起、到 `  /* ================= 视角控制（拖动旋转 / 滚轮缩放） ================= */` 之前（不含后者）的整段（即 V2 版浮页代码：diagramCanvas、drawArrow2D、drawForceDiagram），替换为：

```js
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
    var px = w / 2, py = h * 0.64; // 轨面中点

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

    // 轨面与枕木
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

    // 火车截面（车体 + 车轮），底面贴轨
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

    // 质心（车体中心）的全局坐标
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

    // 重力 G：竖直向下
    drawArrow2D(cmx, cmy, 0, 52, '#555555', 9, 4);
    // 支持力 N：垂直轨面（指向内侧上方，随倾角转动）
    drawArrow2D(cmx, cmy, -Math.sin(bank) * 52, -Math.cos(bank) * 52, '#2e8b57', 9, 4);
    // 向心力 F：水平指向弯道内侧，长度随 F 大小变化
    var fLen = 26 + 40 * Math.sqrt(Math.min(1, Math.max(0, p.force / 6.6e7)));
    drawArrow2D(cmx, cmy, -fLen, 0, '#e53935', 9, 4);

    // 标注
    dctx.font = 'bold 18px "Microsoft YaHei", "PingFang SC", sans-serif';
    dctx.fillStyle = '#555555';
    dctx.fillText('G', cmx + 6, cmy + 48);
    dctx.fillStyle = '#2e8b57';
    dctx.fillText('N', cmx - Math.sin(bank) * 62, cmy - Math.cos(bank) * 62 + 6);
    dctx.fillStyle = '#e53935';
    dctx.fillText('F', cmx - fLen - 20, cmy + 6);
  }
```

若实际文件中的旧段与 V2 版不完全一致（例如注释「2D 俯视示意图」写法不同），以 read 到的实际内容为准整段替换（段边界：从「受力分析浮页」注释行到「视角控制」注释行之前），停止条件为找不到清晰边界时报告 BLOCKED。

- [ ] **Step 6: 验证**

```powershell
node --check src/js/main.js
Select-String -Path 'src\js\main.js' -Pattern 'bankDeg|scale.set\(2.5, 2.5, 2.5\)|drawArrow2D|Math.sin\(bank\)' -Quiet
```

Expected: 退出码 0；第二条 → True。残留检查：`Select-String -Path 'src\js\main.js' -Pattern 'scale.set\(2.5, 1, 2.5\)|俯视示意图' -Quiet` → False。

- [ ] **Step 7: Commit**

```powershell
git add src/js/main.js
git commit -m "feat: 倾角滑块接线、火车等比例放大、受力分析改为截面图"
```

---

### Task 3: 打包与验收

**Files:**
- Regenerate: `D:\Projects\3d\向心力演示.html`

- [ ] **Step 1: 重建并检查**

```powershell
powershell -File build.ps1
Select-String -Path '向心力演示.html' -Pattern '<script src|<link rel' -Quiet
Select-String -Path '向心力演示.html' -Pattern 'id="bank"|scale.set\(2.5, 2.5, 2.5\)|Math.sin\(bank\)' -Quiet
```

Expected: 构建无报错；第一条 False；第二条 True。首字节 3C 21 44。

- [ ] **Step 2: 数值抽查（物理未变，倾角不进公式）**

默认 72/40/150：a = 10.00 m/s² (1.0 g)、F = 1,500 kN、T = 12.6 s（F 应显示在数据卡第一行）。

- [ ] **Step 3: 单元测试**

`node test/physics.test.js` → 5/5 pass。

- [ ] **Step 4: 代码证据核对（沙箱禁浏览器）**

1. 半径滑块 15–60（index.html）
2. 倾角滑块 0–30 默认 10、值标签「10°」、事件接线与 reset（main.js）
3. 截面图几何：轨面 rotate(−bank)（外高内低）、N = (−sinα, −cosα)·52（垂直轨面）、G 竖直向下、F 水平向左且长度随 p.force 变化（main.js）
4. 公式卡顺序 F、a、T（index.html）
5. 火车/车厢 scale(2.5,2.5,2.5)（main.js）

- [ ] **Step 5: Commit**

```powershell
git add -A
git commit -m "chore: V5 打包最终单文件交付物"
```

---

## Self-Review 记录（写作时已完成）

- Spec V5 修订 5 条 → Task 1（第 1、4、5 条 UI）、Task 2（第 2、3、5 条逻辑）、Task 3（打包验收）。
- 占位符扫描：无 TBD/TODO；Task 2 Step 1 的锚点说明已注明 V4 状态（massT 150）以免误匹配。
- 类型一致性：`state.bankDeg` 在 state/els/syncSliders/reset/事件/drawForceDiagram 中一致；`#bank`/`#bankVal` 在 Task 1 定义、Task 2 引用一致；公式卡 id 不变。
- 已知取舍（AGENTS.md 约定，不纠结）：截面图示意比例（车高/轨长）为视觉示意；倾角不影响 3D 场景与物理公式（用于讲解超高受力）。
