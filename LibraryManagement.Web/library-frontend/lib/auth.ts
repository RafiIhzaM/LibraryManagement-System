interface TokenPayload {
  exp?: number;
  role?: string;
  "http://schemas.microsoft.com/ws/2008/06/identity/claims/role"?: string;
  email?: string;
  "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress"?: string;
  unique_name?: string;
  "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name"?: string;
  nameid?: string;
  "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier"?: string;
  is_privileged?: string;
  [key: string]: unknown;
}

export function isTokenValid(token: string): boolean {
  try {
    const payload = decodeToken(token);
    if (!payload || !payload.exp) return false;
    return Date.now() < payload.exp * 1000;
  } catch {
    return false;
  }
}

export function getTokenRole(token: string): string | null {
  try {
    const payload = decodeToken(token);
    if (!payload) return null;
    return (payload.role
      || payload["http://schemas.microsoft.com/ws/2008/06/identity/claims/role"]
      || null) as string | null;
  } catch {
    return null;
  }
}

/**
 * Mengambil data user dari token JWT di localStorage.
 * Mengurangi kebutuhan menyimpan data sensitif secara terpisah di localStorage.
 */
export function getUserFromToken(): { id: number | null; name: string; email: string; role: string; isPrivileged: boolean } | null {
  if (typeof window === "undefined") return null;
  const token = localStorage.getItem("token");
  if (!token || !isTokenValid(token)) return null;

  const payload = decodeToken(token);
  if (!payload) return null;

  const idStr = (payload.nameid
    || payload["http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier"]
    || "") as string;
  const idNum = idStr ? Number(idStr) : NaN;

  const name = (payload.unique_name
    || payload["http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name"]
    || localStorage.getItem("userName")
    || "") as string;

  const email = (payload.email
    || payload["http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress"]
    || localStorage.getItem("userEmail")
    || "") as string;

  const role = (payload.role
    || payload["http://schemas.microsoft.com/ws/2008/06/identity/claims/role"]
    || localStorage.getItem("userRole")
    || "Member") as string;

  const isPrivileged = payload.is_privileged === "true";

  return { id: Number.isFinite(idNum) ? idNum : null, name, email, role, isPrivileged };
}

/**
 * Menghapus semua data auth dari localStorage dan cookie.
 */
export function clearAuth(): void {
  localStorage.removeItem("token");
  localStorage.removeItem("userName");
  localStorage.removeItem("userEmail");
  localStorage.removeItem("userRole");
  document.cookie = "token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
}

function decodeToken(token: string): TokenPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;

    let base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    while (base64.length % 4) {
      base64 += '=';
    }

    return JSON.parse(atob(base64));
  } catch {
    return null;
  }
}
