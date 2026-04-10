export function isTokenValid(token: string): boolean {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return false;

    let base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');

    while (base64.length % 4) {
      base64 += '=';
    }

    const payload = JSON.parse(atob(base64));
    const exp = payload.exp;

    if (!exp) return false;

    return Date.now() < exp * 1000;
  } catch {
    return false;
  }
}
