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

test('倾角耦合关系（理想倾角/平衡速度/差额）', () => {
  approx(Physics.idealBankAngle(20, 40), 0.7955, 1e-4);   // atan(400/392) = 0.795499（G=9.8）
  approx(Physics.balancedSpeed(40, 10 * Math.PI / 180), 8.3136, 1e-3);
  approx(Physics.lateralDelta(20, 40, 150000, 10 * Math.PI / 180), 1240800, 100);
  assert.equal(Physics.formatAngleDeg(10 * Math.PI / 180), '10°');
  assert.equal(Physics.formatAngleDeg(0.79529), '45.6°');
});
