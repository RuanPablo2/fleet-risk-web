import { readTokenProfile } from './token-profile';

describe('readTokenProfile', () => {
  it('should read names with accents', () => {
    const bytes = new TextEncoder().encode(
      JSON.stringify({ sub: 'Viação São João', email: 'a@example.com' }),
    );
    const payload = btoa(String.fromCharCode(...bytes))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=/g, '');

    expect(readTokenProfile(`x.${payload}.y`)).toEqual({
      name: 'Viação São João',
      email: 'a@example.com',
    });
  });

  it('should ignore an unreadable token', () => {
    expect(readTokenProfile('x')).toBeNull();
    expect(readTokenProfile(null)).toBeNull();
  });
});
