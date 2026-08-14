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
    idealBankAngle: idealBankAngle, balancedSpeed: balancedSpeed,
    lateralDelta: lateralDelta, formatAngleDeg: formatAngleDeg,
    autoTimeScale: autoTimeScale,
    arrowLength: arrowLength,
    toSig: toSig,
    formatSpeed: formatSpeed, formatRadius: formatRadius, formatMass: formatMass,
    formatForce: formatForce, formatAccel: formatAccel, formatPeriod: formatPeriod,
  };
}));
