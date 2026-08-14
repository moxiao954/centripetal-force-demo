# 向心力演示 V4（合理参数范围 + 轨道收紧 + 火车 2.5 倍）实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 滑块参数范围调至蒸汽火车合理区间（v 20–160 km/h、m 50–500 t、r 15–120 m 默认 40）；火车与车厢放大到 2.5 倍；新默认值 a=10 m/s²≈1g。

**Architecture:** 纯常量与标记调整：index.html 滑块属性与初始文本、main.js 状态默认值与 reset、scale 常量与弧距。物理模块与打包管线不变。

## Global Constraints

- 交付物：单个 UTF-8 无 BOM 的 `向心力演示.html`（D:\Projects\3d\），双击离线可用；构建 `powershell -File build.ps1`。
- 界面语言 zh-CN；字号 ≥18px；颜色：向心力红 `#e53935`、速度蓝 `#1e88e5`。
- 新参数：v 20–160 km/h（step 5，默认 72）；r 15–120 m（step 5，默认 40）；m 50–500 t（step 10，默认 150）。
- 火车/车厢 x/z 放大 2.5 倍（y 不变）；CARRIAGE_ARC_OFFSET = 21。
- 新默认物理值：a = 10.00 m/s² (1.0 g)、F = 1,500 kN、T = 12.6 s。
- 项目约定（AGENTS.md）：课堂辅助展示，功能正确即可，小细节不纠结、不停下询问。
- 每个任务结束 git commit（只提交本任务相关文件）。分支：feature/v4-params（由控制器创建）。

---

### Task 1: 滑块范围与默认值（index.html）

**Files:**
- Modify: `D:\Projects\3d\src\index.html`

- [ ] **Step 1: 三处滑块替换**

把：

```html
      <label for="speed">速度 v <span id="speedVal">72 km/h</span></label>
      <input type="range" id="speed" min="30" max="360" step="5" value="72">
```

替换为：

```html
      <label for="speed">速度 v <span id="speedVal">72 km/h</span></label>
      <input type="range" id="speed" min="20" max="160" step="5" value="72">
```

把：

```html
      <label for="radius">轨道半径 r <span id="radiusVal">60 m</span></label>
      <input type="range" id="radius" min="20" max="150" step="5" value="60">
```

替换为：

```html
      <label for="radius">轨道半径 r <span id="radiusVal">40 m</span></label>
      <input type="range" id="radius" min="15" max="120" step="5" value="40">
```

把：

```html
      <label for="mass">列车质量 m <span id="massVal">100 t</span></label>
      <input type="range" id="mass" min="50" max="2000" step="10" value="100">
```

替换为：

```html
      <label for="mass">列车质量 m <span id="massVal">150 t</span></label>
      <input type="range" id="mass" min="50" max="500" step="10" value="150">
```

- [ ] **Step 2: 验证**

```powershell
Select-String -Path 'src\index.html' -Pattern 'min="20" max="160"|min="15" max="120"|min="50" max="500"|value="40"|value="150"' | Measure-Object | Select-Object -ExpandProperty Count
```

Expected: 5（三个 min/max + 两个新 value；`value="150"` 与 mass 行同在）。

- [ ] **Step 3: Commit**

```powershell
git add src/index.html
git commit -m "feat: 参数范围调整为蒸汽火车合理区间(20-160km/h, 50-500t, 15-120m)"
```

---

### Task 2: 状态默认值、火车 2.5 倍（main.js）

**Files:**
- Modify: `D:\Projects\3d\src\js\main.js`

- [ ] **Step 1: 六处替换**

1. 把：

```
    radiusM: 60,
```

替换为：

```
    radiusM: 40,
```

2. 把：

```
    massT: 100,
```

替换为：

```
    massT: 150,
```

3. 把：

```
    superGroup.scale.set(2, 1, 2); // 火车放大 2 倍（y 不变，保持贴轨）
```

替换为：

```
    superGroup.scale.set(2.5, 1, 2.5); // 火车放大 2.5 倍（y 不变，保持贴轨）
```

4. 把：

```
    cSuper.scale.set(2, 1, 2); // 车厢放大 2 倍
```

替换为：

```
    cSuper.scale.set(2.5, 1, 2.5); // 车厢放大 2.5 倍
```

5. 把：

```
  var CARRIAGE_ARC_OFFSET = 17; // 车厢中心与车头中心沿轨道的弧长（米）
```

替换为：

```
  var CARRIAGE_ARC_OFFSET = 21; // 车厢中心与车头中心沿轨道的弧长（米）
```

6. reset 回调中，把：

```
    state.radiusM = 60;
```

替换为：

```
    state.radiusM = 40;
```

并把：

```
    state.massT = 100;
```

替换为：

```
    state.massT = 150;
```

- [ ] **Step 2: 验证**

```powershell
node --check src/js/main.js
Select-String -Path 'src\js\main.js' -Pattern 'scale.set\(2.5, 1, 2.5\)|CARRIAGE_ARC_OFFSET = 21|radiusM: 40|massT: 150|radiusM = 40|massT = 150' | Measure-Object | Select-Object -ExpandProperty Count
```

Expected: 退出码 0；计数 = 7（scale×2 + 弧距 + state 2 + reset 2）。

- [ ] **Step 3: Commit**

```powershell
git add src/js/main.js
git commit -m "feat: 默认半径40m质量150t、火车放大2.5倍、弧距21m"
```

---

### Task 3: 打包与验收

**Files:**
- Regenerate: `D:\Projects\3d\向心力演示.html`

- [ ] **Step 1: 重建并检查**

```powershell
powershell -File build.ps1
Select-String -Path '向心力演示.html' -Pattern '<script src|<link rel' -Quiet
Select-String -Path '向心力演示.html' -Pattern 'min="15" max="120"|scale.set\(2.5, 1, 2.5\)|CARRIAGE_ARC_OFFSET = 21' -Quiet
```

Expected: 构建无报错；第一条 False；第二条 True。首字节 3C 21 44。

- [ ] **Step 2: 数值抽查（Node 调用 physics.js）**

默认 72/40/150：a = 10.00 m/s² (1.0 g)、F = 1,500 kN、T = 12.6 s
边界 20/120/50：a = 0.26 m/s² (0.0 g)、F = 12.9 kN、T = 136 s
边界 160/15/500：a = 131.69 m/s² (13.4 g)、F = 65,800 kN、T = 2.12 s

- [ ] **Step 3: 单元测试**

`node test/physics.test.js` → 5/5 pass。

- [ ] **Step 4: Commit**

```powershell
git add -A
git commit -m "chore: V4 打包最终单文件交付物"
```

---

## Self-Review 记录（写作时已完成）

- Spec V4 修订 4 条 → Task 1（第 1 条）、Task 2（第 2 条）、Task 3（第 3、4 条验证）。
- 占位符扫描：无 TBD/TODO。
- 类型一致性：滑块属性与 state/reset 默认值、scale 常量、弧距一一对应；物理模块无改动。
- 已知取舍（AGENTS.md 约定，不纠结）：r=15 m 时火车占圆周约 64°，属"挤"的视觉诉求；×2.5 后车轮横向偏移略增（不可见级）。
