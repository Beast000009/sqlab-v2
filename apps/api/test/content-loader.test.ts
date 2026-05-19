import { describe, it, expect } from 'vitest';
import { assertSafeId, SAFE_ID } from '../src/content-loader';

describe('assertSafeId', () => {
  it('accepts well-formed problem ids', () => {
    for (const id of ['ex-joins-01', 'ch_window_fn', 'a', 'inj-or-1-eq-1', 'm0']) {
      expect(() => assertSafeId(id, 'dir')).not.toThrow();
      expect(SAFE_ID.test(id)).toBe(true);
    }
  });

  it('rejects ids that could break out of interpolated DDL', () => {
    const evil = [
      '',                       // empty
      'Foo',                    // uppercase
      'a"; DROP SCHEMA x; --',  // quote + statement
      'a b',                    // space
      'a$$b',                   // dollar-quote
      "a'b",                    // single quote
      '-leading-dash',          // must start alnum
      'a'.repeat(64),           // too long (>63)
    ];
    for (const id of evil) {
      expect(() => assertSafeId(id, 'dir'), `expected "${id}" to be rejected`).toThrow();
    }
  });
});
