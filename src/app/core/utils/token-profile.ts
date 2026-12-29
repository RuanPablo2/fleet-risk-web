export interface TokenProfile {
  name: string;
  email: string;
}

export function readTokenProfile(token: string | null): TokenProfile | null {
  try {
    const payload = token!.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const bytes = Uint8Array.from(atob(payload), (char) => char.charCodeAt(0));
    const claims = JSON.parse(new TextDecoder().decode(bytes));
    return { name: claims.sub ?? '', email: claims.email ?? '' };
  } catch {
    return null;
  }
}
