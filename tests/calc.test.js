/**
 * Unit tests for Immobilien Renditerechner — pure calculation functions.
 * Run with: node tests/calc.test.js
 */

'use strict';

const assert = require('assert');

/* ── Re-implement pure functions from index.html ─────────────────── */

function fmtEur(n, sign) {
  const abs = Math.abs(Math.round(n)).toLocaleString('de-DE') + ' €';
  if (sign) return (n >= 0 ? '+' : '−') + abs;
  return (n < 0 ? '−' : '') + abs;
}

function fmtPct(n, d) {
  d = d === undefined ? 1 : d;
  return (n >= 0 ? '+' : '') + n.toFixed(d).replace('.', ',') + ' %';
}

function colorClass(n) {
  return n > 0 ? 'pos' : n < 0 ? 'neg' : 'neutral';
}

function calcNebenkosten(kp, mitMakler) {
  const nkGSt    = kp * 0.065;
  const nkNotar  = kp * 0.015;
  const nkMakler = kp * 0.0357;
  const nkGesamt = nkGSt + nkNotar + (mitMakler ? nkMakler : 0);
  return { nkGSt, nkNotar, nkMakler, nkGesamt };
}

function calcKredit(kp, ek, nkGesamt) {
  const ekUeberschuss = Math.max(0, ek - nkGesamt);
  return Math.max(0, kp - ekUeberschuss);
}

function buildProjection(jahre, kredit, zins, tilg, nettoVorZins, afa, stPct, kp, wert, ekAktuell) {
  const rows = [];
  let restschuld = kredit;
  let kumulCashflow = 0;
  for (let i = 1; i <= jahre; i++) {
    const zinsI     = (restschuld * zins) / 100;
    const tilgI     = Math.min(restschuld, (restschuld * tilg) / 100);
    restschuld      = Math.max(0, restschuld - tilgI);
    const vuvI      = nettoVorZins - zinsI - afa;
    const stI       = vuvI < 0 ? (Math.abs(vuvI) * stPct) / 100 : (-vuvI * stPct) / 100;
    const cashflowI = nettoVorZins - zinsI + stI;
    kumulCashflow  += cashflowI;
    const wertI     = kp * Math.pow(1 + wert / 100, i);
    const ekImmoI   = wertI - restschuld;
    const renditeI  = ekAktuell > 0 ? ((ekImmoI - ekAktuell + kumulCashflow) / ekAktuell) * 100 : 0;
    rows.push({ jahr: i, wert: wertI, restschuld, ekImmo: ekImmoI, cashflow: cashflowI, kumulCashflow, zinsen: zinsI, tilgung: tilgI, annuitaet: zinsI + tilgI, rendite: renditeI });
  }
  return rows;
}

/* ── Test runner ─────────────────────────────────────────────────── */

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    console.log(`  ✓ ${name}`);
    passed++;
  } catch (e) {
    console.error(`  ✗ ${name}`);
    console.error(`    ${e.message}`);
    failed++;
  }
}

function approx(a, b, tolerance = 0.01) {
  assert.ok(Math.abs(a - b) <= tolerance, `Expected ~${b}, got ${a}`);
}

/* ── Tests ───────────────────────────────────────────────────────── */

console.log('\nfmtEur');
test('positive without sign', () => assert.strictEqual(fmtEur(1234), '1.234 €'));
test('negative without sign', () => assert.strictEqual(fmtEur(-1234), '−1.234 €'));
test('positive with sign', () => assert.strictEqual(fmtEur(1234, true), '+1.234 €'));
test('negative with sign', () => assert.strictEqual(fmtEur(-1234, true), '−1.234 €'));
test('zero with sign', () => assert.strictEqual(fmtEur(0, true), '+0 €'));
test('rounds halves', () => assert.strictEqual(fmtEur(999.6), '1.000 €'));

console.log('\nfmtPct');
test('positive 1 decimal', () => assert.strictEqual(fmtPct(3.5), '+3,5 %'));
test('negative 1 decimal', () => assert.strictEqual(fmtPct(-1.2), '-1,2 %'));
test('2 decimals', () => assert.strictEqual(fmtPct(4.25, 2), '+4,25 %'));
test('zero', () => assert.strictEqual(fmtPct(0), '+0,0 %'));

console.log('\ncolorClass');
test('positive → pos', () => assert.strictEqual(colorClass(1), 'pos'));
test('negative → neg', () => assert.strictEqual(colorClass(-1), 'neg'));
test('zero → neutral', () => assert.strictEqual(colorClass(0), 'neutral'));

console.log('\ncalcNebenkosten (kp=350.000)');
const nk350 = calcNebenkosten(350000, true);
test('Grunderwerbsteuer 6.5%', () => approx(nk350.nkGSt, 22750, 1));
test('Notar 1.5%', () => approx(nk350.nkNotar, 5250, 1));
test('Maklerprovision 3.57%', () => approx(nk350.nkMakler, 12495, 1));
test('Gesamt mit Makler', () => approx(nk350.nkGesamt, 40495, 1));

const nk350noM = calcNebenkosten(350000, false);
test('Gesamt ohne Makler', () => approx(nk350noM.nkGesamt, 28000, 1));

console.log('\ncalcKredit');
test('EK = NK → Kredit = KP', () => {
  const nk = calcNebenkosten(350000, true).nkGesamt;
  approx(calcKredit(350000, nk, nk), 350000, 1);
});
test('EK > NK → Kredit < KP', () => {
  const nk = calcNebenkosten(350000, true).nkGesamt; // ~40495
  const ek = 100000;
  const expected = 350000 - (100000 - nk);          // ~290495
  approx(calcKredit(350000, ek, nk), expected, 1);
});
test('EK = KP+NK → Kredit = 0 (Vollkauf)', () => {
  const nk = calcNebenkosten(350000, true).nkGesamt;
  assert.strictEqual(calcKredit(350000, 350000 + nk, nk), 0);
});
test('EK < NK → Kredit = KP', () => {
  approx(calcKredit(350000, 5000, 40495), 350000, 1);
});

console.log('\nbuildProjection — basic shape');
{
  const kredit = 280000, zins = 4.0, tilg = 2.0, nettoVorZins = 5000, afa = 5600, stPct = 30, kp = 350000, wert = 2.0, ek = 70000;
  const rows = buildProjection(10, kredit, zins, tilg, nettoVorZins, afa, stPct, kp, wert, ek);
  test('returns 10 rows', () => assert.strictEqual(rows.length, 10));
  test('first row year = 1', () => assert.strictEqual(rows[0].jahr, 1));
  test('last row year = 10', () => assert.strictEqual(rows[9].jahr, 10));
  test('property value grows each year', () => {
    for (let i = 1; i < rows.length; i++) {
      assert.ok(rows[i].wert > rows[i-1].wert, `Year ${i+1} value should exceed year ${i}`);
    }
  });
  test('restschuld decreases each year', () => {
    for (let i = 1; i < rows.length; i++) {
      assert.ok(rows[i].restschuld < rows[i-1].restschuld, `Year ${i+1} debt should be less than year ${i}`);
    }
  });
  test('restschuld never goes negative', () => {
    rows.forEach(r => assert.ok(r.restschuld >= 0));
  });
  test('annuität = zinsen + tilgung', () => {
    rows.forEach(r => approx(r.annuitaet, r.zinsen + r.tilgung, 0.01));
  });
  test('kumulCashflow is running sum', () => {
    let kum = 0;
    rows.forEach(r => {
      kum += r.cashflow;
      approx(r.kumulCashflow, kum, 0.1);
    });
  });
  test('property value at year 10 ≈ kp*(1.02^10)', () => {
    const expected = kp * Math.pow(1.02, 10);
    approx(rows[9].wert, expected, 1);
  });
}

console.log('\nbuildProjection — zero-loan edge case');
{
  const rows = buildProjection(5, 0, 4.0, 2.0, 3000, 5600, 30, 200000, 2.0, 200000);
  test('zero kredit: zinsen always 0', () => rows.forEach(r => assert.strictEqual(r.zinsen, 0)));
  test('zero kredit: tilgung always 0', () => rows.forEach(r => assert.strictEqual(r.tilgung, 0)));
  test('zero kredit: restschuld stays 0', () => rows.forEach(r => assert.strictEqual(r.restschuld, 0)));
}

console.log('\nbuildProjection — VuV tax logic');
{
  // Negative VuV → steuereffekt is positive (refund)
  const nettoVorZins = 8000, zinsen = 12000, afa = 5600, stPct = 42;
  const vuv = nettoVorZins - zinsen - afa; // = -9600 → refund
  const stExpected = Math.abs(vuv) * stPct / 100; // = 4032
  const rows = buildProjection(1, 300000, 4.0, 2.0, nettoVorZins, afa, stPct, 375000, 2.0, 75000);
  // cashflow = nettoVorZins - zinsen + steuerRefund
  const zinsenY1 = rows[0].zinsen;
  const vuvY1 = nettoVorZins - zinsenY1 - afa;
  const stY1 = vuvY1 < 0 ? Math.abs(vuvY1) * stPct / 100 : -vuvY1 * stPct / 100;
  test('negative VuV yields positive tax refund', () => assert.ok(stY1 > 0));
  test('cashflow includes tax refund', () => {
    const cfExpected = nettoVorZins - zinsenY1 + stY1;
    approx(rows[0].cashflow, cfExpected, 0.01);
  });
}

/* ── Summary ─────────────────────────────────────────────────────── */
console.log(`\n${passed + failed} tests: ${passed} passed, ${failed} failed\n`);
if (failed > 0) process.exit(1);
