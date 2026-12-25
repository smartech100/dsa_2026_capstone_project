import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { formatMoney } from '../public/js/ui.js';

describe('Gambian currency formatting', () => {
  it('formats whole cents as dalasi and preserves fractional cents', () => {
    const normalizeSpaces = (value) => value.replace(/\s/g, ' ');
    assert.equal(normalizeSpaces(formatMoney(250000)), 'D 2,500');
    assert.equal(normalizeSpaces(formatMoney(250050)), 'D 2,500.50');
  });
});
