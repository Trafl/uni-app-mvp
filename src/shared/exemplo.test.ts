import { describe, expect, it } from 'vitest';
import { somar } from './exemplo';

describe('somar', () => {
  it('soma dois números', () => {
    expect(somar(1, 2)).toBe(3);
  });
});
