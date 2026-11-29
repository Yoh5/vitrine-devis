import { describe, expect, it } from 'vitest';
import { assezDeTrait } from '../src/ui/signature';

const ligne = (n: number, pas: number) => Array.from({ length: n }, (_, i) => ({ x: 10 + i * pas, y: 50 + Math.sin(i) * 5 }));

describe('assezDeTrait', () => {
  it('un tapotement n\'est pas une signature', () => {
    expect(assezDeTrait([{ x: 10, y: 10 }])).toBe(false);
    expect(assezDeTrait(Array.from({ length: 30 }, () => ({ x: 10, y: 10 })))).toBe(false);   // 30 points, zéro longueur
  });
  it('un trait trop court ou trop peu de points n\'en est pas une', () => {
    expect(assezDeTrait(Array.from({ length: 25 }, (_, i) => ({ x: 10 + i, y: 50 })))).toBe(false);   // 24 px, droit
    expect(assezDeTrait(ligne(10, 20))).toBe(false);  // long mais 10 points
  });
  it('un vrai paraphe en est une', () => {
    expect(assezDeTrait(ligne(40, 3))).toBe(true);
  });
  it('plusieurs traits : on additionne', () => {
    expect(assezDeTrait([...ligne(12, 3), ...ligne(12, 3)], [12])).toBe(true);
  });
});
