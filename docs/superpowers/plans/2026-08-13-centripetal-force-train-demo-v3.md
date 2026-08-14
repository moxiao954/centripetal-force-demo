# 向心力演示 V3（左控右数布局 + 火车放大 2 倍）实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 左侧面板只留调节控件；公式卡与倍速提示移至右侧「受力分析 · 数据」浮页；火车与车厢放大到 2 倍。

**Architecture:** 纯布局与常量调整：index.html 移动 #formulas 块、style.css 调浮页宽度与公式卡样式、main.js 改两处 scale 与弧距常量。物理模块与打包管线不变。

**Tech Stack:** 同 V1/V2。

## Global Constraints

- 交付物：单个 UTF-8 无 BOM 的 `向心力演示.html`（D:\Projects\3d\），双击离线可用；构建 `powershell -File build.ps1`。
- 界面语言 zh-CN；字号 ≥18px；颜色：向心力红 `#e53935`、速度蓝 `#1e88e5`。
- 左侧面板只含：标题、三滑块（含当前值）、播放/暂停、重置、动画倍速。右侧浮页含：受力图 canvas、图例、公式卡（a/F/T/倍速提示）。
- 火车与车厢 x/z 放大 2 倍（y 不变）；CARRIAGE_ARC_OFFSET = 17。
- 项目约定（AGENTS.md）：课堂辅助展示，功能正确即可，小细节不纠结、不停下询问。
- 每个任务结束 git commit（只提交本任务相关文件）。分支：feature/v3-layout（由控制器创建）。

---

### Task 1: 布局调整（index.html + style.css）

**Files:**
- Modify: `D:\Projects\3d\src\index.html`
- Modify: `D:\Projects\3d\src\style.css`

**Interfaces:**
- Produces: 公式卡元素（id 不变：aVal/fVal/tVal/scaleHint）位于 `#forcePanel` 内；`#panel` 内不再有 `#formulas`。

- [ ] **Step 1: 从左侧 #panel 删除公式卡块**

把：

```html
    <div id="formulas">
      <p>向心加速度 a = v²/r = <span class="big" id="aVal">–</span></p>
      <p>向心力 F = mv²/r = <span class="big" id="fVal">–</span></p>
      <p>周期 T = 2πr/v = <span id="tVal">–</span></p>
      <p class="hint" id="scaleHint"></p>
    </div>
  </div>

  <div id="forcePanel">
```

替换为：

```html
  </div>

  <div id="forcePanel">
```

（即删除 #panel 内的公式卡，左侧以按钮行结尾。）

- [ ] **Step 2: 右侧浮页标题改为「受力分析 · 数据」，并在图例后插入公式卡**

把：

```html
  <div id="forcePanel">
    <h2>受力分析</h2>
    <canvas id="forceDiagram" width="280" height="280"></canvas>
    <p class="legend"><span class="dot f">F</span> 向心力（指向圆心）</p>
    <p class="legend"><span class="dot v">v</span> 速度（沿切线）</p>
  </div>
```

替换为：

```html
  <div id="forcePanel">
    <h2>受力分析 · 数据</h2>
    <canvas id="forceDiagram" width="280" height="280"></canvas>
    <p class="legend"><span class="dot f">F</span> 向心力（指向圆心）</p>
    <p class="legend"><span class="dot v">v</span> 速度（沿切线）</p>
    <div id="formulas">
      <p>向心加速度 a = v²/r = <span class="big" id="aVal">–</span></p>
      <p>向心力 F = mv²/r = <span class="big" id="fVal">–</span></p>
      <p>周期 T = 2πr/v = <span id="tVal">–</span></p>
      <p class="hint" id="scaleHint"></p>
    </div>
  </div>
```

- [ ] **Step 3: style.css 浮页宽度与公式卡样式**

把：

```css
#forcePanel {
  position: fixed; right: 20px; top: 20px; width: 320px;
```

替换为：

```css
#forcePanel {
  position: fixed; right: 20px; top: 20px; width: 360px;
```

并在文件末尾追加：

```css
#forcePanel #formulas { margin-top: 10px; text-align: left; }
```

- [ ] **Step 4: 静态验证**

```powershell
Select-String -Path 'src\index.html' -Pattern 'id="formulas"' | ForEach-Object { $_.LineNumber }
```

Expected: 只输出 1 个行号（公式卡仅存在于 forcePanel 内）；`Select-String -Path 'src\index.html' -Pattern '受力分析 · 数据' -Quiet` → True。

- [ ] **Step 5: Commit**

```powershell
git add src/index.html src/style.css
git commit -m "feat: 左侧只留调节控件，公式卡移至右侧浮页"
```

---

### Task 2: 火车放大 2 倍（main.js）

**Files:**
- Modify: `D:\Projects\3d\src\js\main.js`

- [ ] **Step 1: 三处替换**

把：

```
    superGroup.scale.set(1.5, 1, 1.5); // 火车放大 1.5 倍（y 不变，保持贴轨）
```

替换为：

```
    superGroup.scale.set(2, 1, 2); // 火车放大 2 倍（y 不变，保持贴轨）
```

把：

```
    cSuper.scale.set(1.5, 1, 1.5); // 车厢放大 1.5 倍
```

替换为：

```
    cSuper.scale.set(2, 1, 2); // 车厢放大 2 倍
```

把：

```
  var CARRIAGE_ARC_OFFSET = 13; // 车厢中心与车头中心沿轨道的弧长（米）
```

替换为：

```
  var CARRIAGE_ARC_OFFSET = 17; // 车厢中心与车头中心沿轨道的弧长（米）
```

- [ ] **Step 2: 验证**

```powershell
node --check src/js/main.js
Select-String -Path 'src\js\main.js' -Pattern 'scale.set\(2, 1, 2\)|CARRIAGE_ARC_OFFSET = 17' | Measure-Object | Select-Object -ExpandProperty Count
```

Expected: 退出码 0；计数 = 3。

- [ ] **Step 3: Commit**

```powershell
git add src/js/main.js
git commit -m "feat: 火车与车厢放大到 2 倍，弧距 17m"
```

---

### Task 3: 打包与验收

**Files:**
- Regenerate: `D:\Projects\3d\向心力演示.html`

- [ ] **Step 1: 重建并检查**

```powershell
powershell -File build.ps1
Select-String -Path '向心力演示.html' -Pattern '<script src|<link rel' -Quiet
Select-String -Path '向心力演示.html' -Pattern '受力分析 · 数据|scale.set\(2, 1, 2\)|CARRIAGE_ARC_OFFSET = 17' -Quiet
```

Expected: 构建无报错；第一条 False；第二条 True。首字节 3C 21 44。

- [ ] **Step 2: 代码证据核对（沙箱禁浏览器）**

1. 左侧 #panel 内无 #formulas（index.html 中 id="formulas" 仅 1 处且在 #forcePanel 内）
2. 浮页标题与公式卡齐备；canvas id 不变
3. main.js scale 2 倍 ×2 处、弧距 17
4. 数值抽查沿用 V2 三组（物理未变）：72/60/100 → 6.67 m/s²、667 kN、18.8 s

- [ ] **Step 3: 单元测试**

`node test/physics.test.js` → 5/5 pass。

- [ ] **Step 4: Commit**

```powershell
git add -A
git commit -m "chore: V3 打包最终单文件交付物"
```

---

## Self-Review 记录（写作时已完成）

- Spec V3 修订 3 条 → Task 1（第 1 条）、Task 2（第 2 条）、Task 3（打包与验收）。
- 占位符扫描：无 TBD/TODO。
- 类型一致性：公式卡元素 id（aVal/fVal/tVal/scaleHint）不变，main.js 的 els 引用无需改动；scale 常量与弧距只在 main.js。
- 已知取舍（AGENTS.md 约定，不纠结）：×2 后车轮横向与轨距偏移略增（不可见级）；左侧滑块当前值显示属调节控件的一部分，保留。
