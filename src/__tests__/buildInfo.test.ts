import { buildCode } from '@/buildInfo';

describe('buildCode', () => {
  it('shortens a published commit to 7 characters', () => {
    expect(buildCode('a1b2c3d4e5f6a7b8c9d0')).toBe('a1b2c3d');
  });

  it('says dev for a local run with no commit', () => {
    expect(buildCode('')).toBe('dev');
    expect(buildCode('  ')).toBe('dev');
  });
});
