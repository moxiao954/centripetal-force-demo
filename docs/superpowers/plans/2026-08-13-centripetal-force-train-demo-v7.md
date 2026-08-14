# 向心力演示 V7（参数联动：理想倾角与平衡速度）实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 让倾角 α 与速度 v、半径 r 通过理想超高关系互相影响：数据卡显示理想倾角 α₀ = arctan(v²/gr) 与平衡速度 v₀ = √(gr·tanα)；截面图力箭头按真实比例并显示差额与平衡状态。

**Architecture:** physics.js 加 4 个纯函数 + 测试（TDD）；index.html 加两行联动值与倾角范围 0–60°；main.js 接线与 drawForceDiagram 升级。

## Global Constraints

- 交付物：单个 UTF-8 无 BOM 的 `向心力演示.html`（D:\Projects\3d\），双击离线可用；构建 `powershell -File build.ps1`。
- 界面语言 zh-CN；字号 ≥18px；颜色：F 红 `#e53935`、N 绿 `#2e8b57`、G 灰 `#555555`、差额橙 `#e65100`。
- 公式：理想倾角 tanα₀ = v²/(g·r)；平衡速度 v₀ = √(g·r·tanα)；差额 ΔF = mv²/r − mg·tanα（>0 倾角不足，<0 过大，|ΔF| ≤ 5%·F 视为合适）。
- 倾角滑块 0–60°（step 1，默认 10°）；其余参数范围不变。
- 物理数值默认不变：72/40/150 → F = 1,500 kN、a = 10.00 m/s²、T = 12.6 s。
- 项目约定（AGENTS.md）：课堂辅助展示，功能正确即可，小细节不纠结、不停下询问。
- 每个任务结束 git commit（只提交本任务相关文件）。分支：feature/v7-coupling（由控制器创建）。

---

### Task 1: 物理耦合函数（TDD）

**Files:**
- Modify: `D:\Projects\3d\test\physics.test.js`
- Modify: `D:\Projects\3d\src\js\physics.js`

**Interfaces:**
- Produces（main.js 与测试引用，名字不得更改）：
  - `idealBankAngle(vMs, rM) -> rad`（= atan(v²/(G·r))）
  - `balancedSpeed(rM, bankRad) -> m/s`（= sqrt(G·r·tan(bankRad))）
  - `lateralDelta(vMs, rM, mKg, bankRad) -> N`（= m·v²/r − m·G·tan(bankRad)）
  - `formatAngleDeg(rad) -> string`（如 `'10°'`、`'45.6°'`，用 toSig 3 位有效数字）

- [ ] **Step 1: 写失败测试（追加到 test/physics.test.js 末尾，在最后一个 test 块之后）**

```js
test('倾角耦合关系（理想倾角/平衡速度/差额）', () => {
  approx(Physics.idealBankAngle(20, 40), 0.79529, 1e-4);   // atan(400/392)
  approx(Physics.balancedSpeed(40, 10 * Math.PI / 180), 8.3136, 1e-3);
  approx(Physics.lateralDelta(20, 40, 150000, 10 * Math.PI / 180), 1240800, 100);
  assert.equal(Physics.formatAngleDeg(10 * Math.PI / 180), '10°');
  assert.equal(Physics.formatAngleDeg(0.79529), '45.6°');
});
```

- [ ] **Step 2: 运行确认失败**

Run: `node test/physics.test.js`
Expected: FAIL（`Physics.idealBankAngle is not a function`）。

- [ ] **Step 3: 实现（physics.js 中在 period 函数后追加）**

```js
  /* ---------- 倾角耦合（理想超高） ---------- */
  function idealBankAngle(vMs, rM) {
    return Math.atan((vMs * vMs) / (G * rM));
  }
  function balancedSpeed(rM, bankRad) {
    return Math.sqrt(G * rM * Math.tan(bankRad));
  }
  function lateralDelta(vMs, rM, mKg, bankRad) {
    return (mKg * vMs * vMs) / rM - mKg * G * Math.tan(bankRad);
  }
  function formatAngleDeg(rad) {
    return toSig(rad * 180 / Math.PI, 3) + '°';
  }
```

并在 return 对象中加入：

```js
    idealBankAngle: idealBankAngle, balancedSpeed: balancedSpeed,
    lateralDelta: lateralDelta, formatAngleDeg: formatAngleDeg,
```

- [ ] **Step 4: 运行确认通过**

Run: `node test/physics.test.js`
Expected: 全部 PASS（6 tests, 6 pass）。

- [ ] **Step 5: Commit**

```powershell
git add src/js/physics.js test/physics.test.js
git commit -m "feat: 理想倾角/平衡速度/差额物理函数（含测试）"
```

---

### Task 2: 面板联动行与倾角范围（index.html）

**Files:**
- Modify: `D:\Projects\3d\src\index.html`

- [ ] **Step 1: 倾角滑块范围 0–60**

把：

```html
      <input type="range" id="bank" min="0" max="30" step="1" value="10">
```

替换为：

```html
      <input type="range" id="bank" min="0" max="60" step="1" value="10">
```

- [ ] **Step 2: 数据卡新增两行（在周期 T 行之后、hint 行之前）**

把：

```html
      <p>周期 T = 2πr/v = <span id="tVal">–</span></p>
      <p class="hint" id="scaleHint"></p>
```

替换为：

```html
      <p>周期 T = 2πr/v = <span id="tVal">–</span></p>
      <p>理想倾角 α₀ = arctan(v²/gr) = <span id="idealBankVal">–</span></p>
      <p>平衡速度 v₀ = √(gr·tanα) = <span id="balancedVVal">–</span></p>
      <p class="hint" id="scaleHint"></p>
```

- [ ] **Step 3: 验证**

```powershell
Select-String -Path 'src\index.html' -Pattern 'max="60" step="1"|id="idealBankVal"|id="balancedVVal"' | ForEach-Object { "$($_.LineNumber): $($_.Line.Trim())" }
```

Expected: 3 行输出；`Select-String -Path 'src\index.html' -Pattern 'max="30" step="1"' -Quiet` → False。

- [ ] **Step 4: Commit**

```powershell
git add src/index.html
git commit -m "feat: 倾角范围0-60度、数据卡新增理想倾角与平衡速度行"
```

---

### Task 3: 接线与截面图升级（main.js）

**Files:**
- Modify: `D:\Projects\3d\src\js\main.js`

- [ ] **Step 1: els 增加两个引用**

把：

```
    scaleHint: document.getElementById('scaleHint'),
```

替换为：

```
    scaleHint: document.getElementById('scaleHint'),
    idealBankVal: document.getElementById('idealBankVal'),
    balancedVVal: document.getElementById('balancedVVal'),
```

- [ ] **Step 2: updatePanel 增加联动行**

把：

```
    els.scaleHint.textContent = '动画倍速：×' + state.scaleMode;
```

替换为：

```
    els.idealBankVal.textContent = P.formatAngleDeg(P.idealBankAngle(p.vMs, p.rM)) + '（当前 α = ' + state.bankDeg + '°）';
    els.balancedVVal.textContent = P.formatSpeed(P.msToKmh(P.balancedSpeed(p.rM, state.bankDeg * Math.PI / 180)));
    els.scaleHint.textContent = '动画倍速：×' + state.scaleMode;
```

- [ ] **Step 3: drawForceDiagram 升级（整体替换函数体）**

把当前 `function drawForceDiagram(p, theta) {` 的整个函数体（从 `var w = diagramCanvas.width...` 到其闭合 `}`，即 V5 版实现）替换为：

```js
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
    var comp = gl * Math.min(Math.tan(bank), 3.5);   // N 水平分量 = mg·tanα
    var fl = gl * Math.min(ratio, 3.5);              // 向心力（显示钳位）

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
    if (ratio > tanA * 1.05) { status = '倾角不足，需轮缘侧向力'; scolor = '#e65100'; }
    else if (ratio < tanA * 0.95) { status = '倾角过大'; scolor = '#e65100'; }
    else { status = '倾角合适（平衡）'; scolor = '#2e8b57'; }
    dctx.fillStyle = scolor;
    dctx.textAlign = 'left';
    dctx.fillText(status, 12, 24);
    dctx.textAlign = 'start';
  }
```

若实际文件中的旧函数与 V5 版不完全一致，以 read 到的实际内容为准整函数替换；无法确定边界时报告 BLOCKED。

- [ ] **Step 4: 验证**

```powershell
node --check src/js/main.js
Select-String -Path 'src\js\main.js' -Pattern 'idealBankAngle|balancedSpeed|idealBankVal|balancedVVal|setLineDash|e65100' -Quiet
```

Expected: 退出码 0；第二条 → True。

- [ ] **Step 5: Commit**

```powershell
git add src/js/main.js
git commit -m "feat: 理想倾角/平衡速度联动显示与截面图力比例升级"
```

---

### Task 4: 打包与验收

**Files:**
- Regenerate: `D:\Projects\3d\向心力演示.html`

- [ ] **Step 1: 重建并检查**

```powershell
powershell -File build.ps1
Select-String -Path '向心力演示.html' -Pattern '<script src|<link rel' -Quiet
Select-String -Path '向心力演示.html' -Pattern 'id="idealBankVal"|idealBankAngle|setLineDash' -Quiet
```

Expected: 构建无报错；第一条 False；第二条 True。首字节 3C 21 44。

- [ ] **Step 2: 数值抽查**

默认 72/40/150、α=10°：F = 1,500 kN、a = 10.00 m/s²、T = 12.6 s；理想倾角 α₀ = 45.6°；平衡速度 v₀ = 29.9 km/h；ΔF = 1,240,800 N（不足）。
平衡工况 72/40/150、α=45.6°：ΔF ≈ 0 → 状态「倾角合适」。

- [ ] **Step 3: 单元测试**

`node test/physics.test.js` → 6/6 pass。

- [ ] **Step 4: Commit**

```powershell
git add -A
git commit -m "chore: V7 打包最终单文件交付物"
```

---

## Self-Review 记录（写作时已完成）

- Spec V7 修订 4 条 → Task 1（第 4 条）、Task 2（第 1、3 条 UI）、Task 3（第 2 条逻辑）、Task 4（验收）。
- 占位符扫描：无 TBD/TODO。
- 类型一致性：`idealBankAngle/balancedSpeed/lateralDelta/formatAngleDeg` 在 Task 1 定义、Task 3 引用一致；`idealBankVal/balancedVVal` 在 Task 2 定义、Task 3 引用一致。
- 数值核对：理想倾角 45.58°→"45.6°"；v₀=√(392·tan10°)=8.31 m/s→29.9 km/h；ΔF=1,240,800 N。
- 已知取舍（AGENTS.md 约定，不纠结）：F 与 N 分量显示钳位 3.5×G 防止极端参数溢出画布；差额橙色段与 F 重叠绘制属示意常规。
