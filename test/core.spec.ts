import { hashPassword, verifyPassword } from '../src/common/password.js';
import { PLAN_TOKEN_LIMITS, monthStart, remaining } from '../src/modules/usage/plans.js';

describe('password', () => {
  it('verifies the right password only, with unique salts', async () => {
    const h = await hashPassword('correct horse');
    expect(await verifyPassword('correct horse', h)).toBe(true);
    expect(await verifyPassword('wrong', h)).toBe(false);
    expect(await hashPassword('correct horse')).not.toBe(h);
  });
});

describe('quota math', () => {
  it('never goes negative and pro > free', () => {
    expect(remaining(100, 30)).toBe(70);
    expect(remaining(100, 500)).toBe(0);
    expect(PLAN_TOKEN_LIMITS.pro).toBeGreaterThan(PLAN_TOKEN_LIMITS.free);
  });
  it('month starts on the 1st UTC', () => {
    expect(monthStart(new Date('2026-12-20T10:00:00Z')).toISOString()).toBe('2026-12-01T00:00:00.000Z');
  });
});

describe('serializers', () => {
  it('expose public id as id and never the bigint', async () => {
    const { org, UUID_RE } = await import('../src/common/serialize.js');
    const o = org({ id: 1n, publicId: '019b0000-0000-7000-8000-000000000000', name: 'x', plan: 'free', createdAt: new Date() } as never);
    expect(o.id).toBe('019b0000-0000-7000-8000-000000000000');
    expect(() => JSON.stringify(o)).not.toThrow();
    expect(UUID_RE.test('nope')).toBe(false);
  });
});
