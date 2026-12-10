import { versionLabel } from '@/buildInfo';

describe('versionLabel', () => {
  it('counts up as v0.01, v0.02 ... v0.10 ... v0.100', () => {
    expect(versionLabel('1')).toBe('v0.01');
    expect(versionLabel('2')).toBe('v0.02');
    expect(versionLabel('10')).toBe('v0.10');
    expect(versionLabel('100')).toBe('v0.100');
  });

  it('says dev for a local run with no count', () => {
    expect(versionLabel('')).toBe('dev');
    expect(versionLabel('0')).toBe('dev');
    expect(versionLabel('abc')).toBe('dev');
  });
});
