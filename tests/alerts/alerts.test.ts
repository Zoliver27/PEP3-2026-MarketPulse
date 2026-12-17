import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateMarketMovement } from '../../src/Logica/analytics/market-alert';

test('detecta movimientos positivos que alcanzan el umbral', () => {
  assert.equal(evaluateMarketMovement(5, 5), 'up');
  assert.equal(evaluateMarketMovement(8.2, 5), 'up');
});

test('detecta movimientos negativos que alcanzan el umbral', () => {
  assert.equal(evaluateMarketMovement(-5, 5), 'down');
  assert.equal(evaluateMarketMovement(-9.4, 5), 'down');
});

test('no genera alertas por debajo del umbral o con datos inválidos', () => {
  assert.equal(evaluateMarketMovement(4.99, 5), null);
  assert.equal(evaluateMarketMovement(-4.99, 5), null);
  assert.equal(evaluateMarketMovement(Number.NaN, 5), null);
  assert.equal(evaluateMarketMovement(10, 0), null);
});
