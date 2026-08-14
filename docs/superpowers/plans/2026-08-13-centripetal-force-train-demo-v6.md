# 向心力演示 V6（修复：调速度画面不变——移除自动倍速）实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 用户反馈「调速度滑块画面速度不变」。根因：自动倍速把画面每圈归一化到 8 秒。改为固定倍率下拉（1×/2×/5×/20×，默认 2×），画面速度与物理速度成正比。

**Architecture:** index.html 改下拉选项；main.js 改 scaleMode 默认值与 effectiveScale/updatePanel/reset 三处逻辑。physics.js 不动。

## Global Constraints

- 交付物：单个 UTF-8 无 BOM 的 `向心力演示.html`（D:\Projects\3d\），双击离线可用；构建 `powershell -File build.ps1`。
- 倍速选项：1×/2×/5×/20×，默认 2×；无「自动」选项。
- 物理数值不变：默认 72/40/150 → F = 1,500 kN、a = 10.00 m/s² (1.0 g)、T = 12.6 s（2× 下每圈约 6.3 秒）。
- 项目约定（AGENTS.md）：课堂辅助展示，功能正确即可，小细节不纠结、不停下询问。
- 每个任务结束 git commit（只提交本任务相关文件）。分支：feature/v6-fix（由控制器创建）。

---

### Task 1: 倍速下拉（index.html）

**Files:**
- Modify: `D:\Projects\3d\src\index.html`

- [ ] **Step 1: 替换选项**

把：

```html
          <option value="auto" selected>自动</option>
          <option value="1">1×</option>
          <option value="5">5×</option>
          <option value="20">20×</option>
```

替换为：

```html
          <option value="1">1×</option>
          <option value="2" selected>2×</option>
          <option value="5">5×</option>
          <option value="20">20×</option>
```

- [ ] **Step 2: 验证**

```powershell
Select-String -Path 'src\index.html' -Pattern 'value="auto"|value="2" selected' | ForEach-Object { "$($_.LineNumber): $($_.Line.Trim())" }
```

Expected: 仅 1 行（`value="2" selected`）；`value="auto"` 无匹配。

- [ ] **Step 3: Commit**

```powershell
git add src/index.html
git commit -m "feat: 倍速下拉改为固定倍率1x/2x/5x/20x，默认2x"
```

---

### Task 2: 倍速逻辑（main.js）

**Files:**
- Modify: `D:\Projects\3d\src\js\main.js`

- [ ] **Step 1: 三处替换**

1. 把：

```
    scaleMode: 'auto', // 'auto' | '1' | '5' | '20'
```

替换为：

```
    scaleMode: '2', // '1' | '2' | '5' | '20'
```

2. 把：

```
  function effectiveScale() {
    if (state.scaleMode === 'auto') return P.autoTimeScale(physics().period);
    return Number(state.scaleMode);
  }
```

替换为：

```
  function effectiveScale() {
    return Number(state.scaleMode);
  }
```

3. 把（updatePanel 内）：

```
    els.scaleHint.textContent = state.scaleMode === 'auto'
      ? '动画倍速：自动（每圈约 8 秒，当前 ×' + P.toSig(effectiveScale(), 3) + '）'
      : '动画倍速：×' + state.scaleMode;
```

替换为：

```
    els.scaleHint.textContent = '动画倍速：×' + state.scaleMode;
```

4. 把（reset 回调内）：

```
    state.scaleMode = 'auto';
```

替换为：

```
    state.scaleMode = '2';
```

- [ ] **Step 2: 验证**

```powershell
node --check src/js/main.js
Select-String -Path 'src\js\main.js' -Pattern "'auto'|autoTimeScale" -Quiet
```

Expected: 退出码 0；第二条 → False（main.js 内无 auto 残留）。

- [ ] **Step 3: Commit**

```powershell
git add src/js/main.js
git commit -m "fix: 移除自动倍速，画面速度与物理速度成正比"
```

---

### Task 3: 打包与验收

**Files:**
- Regenerate: `D:\Projects\3d\向心力演示.html`

- [ ] **Step 1: 重建并检查**

```powershell
powershell -File build.ps1
Select-String -Path '向心力演示.html' -Pattern '<script src|<link rel' -Quiet
Select-String -Path '向心力演示.html' -Pattern 'value="2" selected|scaleMode = ''2''|动画倍速：×' -Quiet
```

Expected: 构建无报错；第一条 False；第二条 True。首字节 3C 21 44。

- [ ] **Step 2: 逻辑核对（代码证据）**

1. 下拉无 auto 选项、默认 2×（index.html）
2. effectiveScale 直接返回数值倍率（main.js）
3. updateSim 中 theta += omega·dt·effectiveScale() —— 画面角速度 ∝ 物理角速度 ∝ v
4. 数值抽查：默认 72/40/150 → F=1,500 kN、a=10.00 m/s²、T=12.6 s；2× 下每圈 6.3 s
5. 单元测试 `node test/physics.test.js` → 5/5 pass

- [ ] **Step 3: Commit**

```powershell
git add -A
git commit -m "chore: V6 打包最终单文件交付物"
```

---

## Self-Review 记录（写作时已完成）

- Spec V6 修订 3 条 → Task 1（第 1 条 UI）、Task 2（第 1、3 条逻辑）、Task 3（验收）。
- 占位符扫描：无 TBD/TODO。
- 类型一致性：scaleMode 取值 '1'/'2'/'5'/'20' 与下拉 option 一致；reset 与 state 默认一致；syncSliders 赋值 els.scaleSel.value 不受影响。
- 已知取舍（AGENTS.md 约定，不纠结）：极端参数（160 km/h、15 m、2×）下每圈约 1 秒，属用户自选的极端工况。
