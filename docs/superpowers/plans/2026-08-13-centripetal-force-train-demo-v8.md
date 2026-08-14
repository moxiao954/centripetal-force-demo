# 向心力演示 V8（教学取向：温和参数 + 平衡默认态 + 余量带）实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 用户反馈倾角联动"太夸张、不教学"。调整：速度 10–60（默认 30）、倾角 0–15°（默认 10°）、默认组合恰好平衡；合适带放宽到 ±20%；截面图水平力 ×4 示意放大；默认倍速 5×。

**Architecture:** 纯常量与判定调整：index.html 滑块与倍速默认、main.js 状态/reset/截面图缩放与判定带。physics.js 不动（公式不变，测试 6/6 不变）。

## Global Constraints

- 交付物：单个 UTF-8 无 BOM 的 `向心力演示.html`（D:\Projects\3d\），双击离线可用；构建 `powershell -File build.ps1`。
- 界面语言 zh-CN；字号 ≥18px；颜色：F 红 `#e53935`、N 绿 `#2e8b57`、G 灰 `#555555`、差额橙 `#e65100`。
- 新参数：v 10–60 km/h（step 5，默认 30）；r 15–60 m（step 5，默认 40）；m 50–500 t（step 10，默认 150）；α 0–15°（step 1，默认 10°）。
- 默认组合恰好平衡：α₀ = 10.0°、v₀ = 29.9 km/h、ΔF ≈ 0；a = 1.74 m/s² (0.2 g)、F = 260 kN、T = 30.2 s。
- 合适判定：|ΔF| ≤ 20%·F；文案「倾角合适（有余量）」。
- 截面图水平力 ×4 示意放大（fl 与 comp 同乘，竖直 G 不放大）。
- 默认倍速 5×。
- 项目约定（AGENTS.md）：课堂辅助展示，功能正确即可，小细节不纠结、不停下询问。
- 每个任务结束 git commit（只提交本任务相关文件）。分支：feature/v8-teaching（由控制器创建）。

---

### Task 1: 滑块与倍速默认（index.html）

**Files:**
- Modify: `D:\Projects\3d\src\index.html`

- [ ] **Step 1: 速度滑块**

把：

```html
      <label for="speed">速度 v <span id="speedVal">72 km/h</span></label>
      <input type="range" id="speed" min="20" max="160" step="5" value="72">
```

替换为：

```html
      <label for="speed">速度 v <span id="speedVal">30 km/h</span></label>
      <input type="range" id="speed" min="10" max="60" step="5" value="30">
```

- [ ] **Step 2: 倾角滑块**

把：

```html
      <input type="range" id="bank" min="0" max="60" step="1" value="10">
```

替换为：

```html
      <input type="range" id="bank" min="0" max="15" step="1" value="10">
```

- [ ] **Step 3: 倍速默认 5×**

把：

```html
          <option value="1">1×</option>
          <option value="2" selected>2×</option>
          <option value="5">5×</option>
          <option value="20">20×</option>
```

替换为：

```html
          <option value="1">1×</option>
          <option value="2">2×</option>
          <option value="5" selected>5×</option>
          <option value="20">20×</option>
```

- [ ] **Step 4: 验证**

```powershell
Select-String -Path 'src\index.html' -Pattern 'min="10" max="60"|min="0" max="15"|value="30"|value="5" selected' | ForEach-Object { "$($_.LineNumber): $($_.Line.Trim())" }
```

Expected: 4 行；`Select-String -Path 'src\index.html' -Pattern 'max="160"|max="60" step="1"|value="72"|value="2" selected' -Quiet` → False。

- [ ] **Step 5: Commit**

```powershell
git add src/index.html
git commit -m "feat: 速度10-60km/h默认30、倾角0-15度、默认倍速5x"
```

---

### Task 2: 状态默认与截面图判定（main.js）

**Files:**
- Modify: `D:\Projects\3d\src\js\main.js`

- [ ] **Step 1: 五处替换**

1. 把：

```
    speedKmh: 72,
```

替换为：

```
    speedKmh: 30,
```

2. 把（reset 回调内）：

```
    state.speedKmh = 72;
```

替换为：

```
    state.speedKmh = 30;
```

3. 把：

```
    scaleMode: '2', // '1' | '2' | '5' | '20'
```

替换为：

```
    scaleMode: '5', // '1' | '2' | '5' | '20'
```

4. 把（reset 回调内）：

```
    state.scaleMode = '2';
```

替换为：

```
    state.scaleMode = '5';
```

5. 截面图水平力 ×4 示意放大与 20% 余量带（drawForceDiagram 内），把：

```
    var comp = gl * Math.min(Math.tan(bank), 3.5);   // N 水平分量 = mg·tanα
    var fl = gl * Math.min(ratio, 3.5);              // 向心力（显示钳位）
```

替换为：

```
    var comp = gl * Math.min(Math.tan(bank) * 4, 3.5); // N 水平分量（×4 示意放大）
    var fl = gl * Math.min(ratio * 4, 3.5);            // 向心力（×4 示意放大）
```

并把：

```
    if (ratio > tanA * 1.05) { status = '倾角不足，需轮缘侧向力'; scolor = '#e65100'; }
    else if (ratio < tanA * 0.95) { status = '倾角过大'; scolor = '#e65100'; }
    else { status = '倾角合适（平衡）'; scolor = '#2e8b57'; }
```

替换为：

```
    if (ratio > tanA * 1.2) { status = '倾角不足，需轮缘侧向力'; scolor = '#e65100'; }
    else if (ratio < tanA * 0.8) { status = '倾角过大'; scolor = '#e65100'; }
    else { status = '倾角合适（有余量）'; scolor = '#2e8b57'; }
```

- [ ] **Step 2: 验证**

```powershell
node --check src/js/main.js
Select-String -Path 'src\js\main.js' -Pattern 'speedKmh: 30|speedKmh = 30|scaleMode: ''5''|scaleMode = ''5''|tan\(bank\) \* 4|ratio \* 4|1\.2|0\.8|倾角合适（有余量）' -Quiet
```

Expected: 退出码 0；第二条 → True。

- [ ] **Step 3: Commit**

```powershell
git add src/js/main.js
git commit -m "feat: 默认速度30km/h倍速5x、截面图水平力x4、余量带20%"
```

---

### Task 3: 打包与验收

**Files:**
- Regenerate: `D:\Projects\3d\向心力演示.html`

- [ ] **Step 1: 重建并检查**

```powershell
powershell -File build.ps1
Select-String -Path '向心力演示.html' -Pattern '<script src|<link rel' -Quiet
Select-String -Path '向心力演示.html' -Pattern 'min="10" max="60"|min="0" max="15"|倾角合适（有余量）|tan\(bank\) \* 4' -Quiet
```

Expected: 构建无报错；第一条 False；第二条 True。首字节 3C 21 44。

- [ ] **Step 2: 数值抽查（Node 调用 physics.js）**

默认 30/40/150、α=10°：a = 1.74 m/s² (0.2 g)、F = 260 kN、T = 30.2 s；α₀ = 10.0°；v₀ = 29.9 km/h；ΔF ≈ 1.2 kN（|ΔF|/F ≈ 0.5% → 合适）。
失衡示例 v=60、α=10°：ratio = (16.667²)/(9.8×40) = 0.7087 vs tan10° = 0.176 → 不足 ✓。

- [ ] **Step 3: 单元测试**

`node test/physics.test.js` → 6/6 pass（物理函数未变）。

- [ ] **Step 4: Commit**

```powershell
git add -A
git commit -m "chore: V8 打包最终单文件交付物"
```

---

## Self-Review 记录（写作时已完成）

- Spec V8 修订 5 条 → Task 1（第 1、4 条 UI）、Task 2（第 2、3 条逻辑）、Task 3（第 5 条验证）。
- 占位符扫描：无 TBD/TODO。
- 类型一致性：speedKmh/scaleMode 的 state 与 reset 双处一致；判定带 1.2/0.8 与文案同步。
- 数值核对：默认 v=8.333 m/s → a=69.44/40=1.736→"1.74"；F=260,417→"260 kN"；T=30.16→"30.2 s"；α₀=atan(0.17715)=10.05°→"10.0°"；v₀=8.314 m/s→"29.9 km/h"；ΔF=260,417−259,203=1,214 N。
- 已知取舍（AGENTS.md 约定，不纠结）：极端角落（60 km/h + 15 m）理想倾角仍约 62°，属用户自选极端工况，如实显示。
