import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getTokenRole } from '@/lib/auth';

export function middleware(request: NextRequest) {
  const token = request.cookies.get('token')?.value;
  const path = request.nextUrl.pathname;

  const isCustomerRoute = path.startsWith('/customer');
  const isAdminRoute = path.startsWith('/admin');
  const isAuthRoute = path === '/login' || path === '/register';

  // PERBAIKAN 1: Bypass isTokenValid. Selama token ada isinya, kita anggap dia login.
  // Keamanan sesungguhnya tetap ada di Backend C#.
  const hasValidToken = token ? true : false;
  
  // Ambil role dari JWT
  let userRole = null;
  if (token) {
    try {
      userRole = getTokenRole(token);
    } catch (e) {
      console.error("Gagal membaca role dari token", e);
    }
  }

  const isStaff = userRole === 'Admin' || userRole === 'SuperAdmin';

  // --- PROTEKSI ROUTE CUSTOMER ---
  if (isCustomerRoute) {
    if (!hasValidToken) {
      return NextResponse.redirect(new URL('/login', request.url));
    }
    if (isStaff) {
      return NextResponse.redirect(new URL('/admin', request.url));
    }
  }

  // --- PROTEKSI ROUTE ADMIN ---
  if (isAdminRoute) {
    if (!hasValidToken) {
      return NextResponse.redirect(new URL('/login', request.url));
    }
    if (!isStaff) {
      // Jika role bukan Admin/SuperAdmin, lempar ke dashboard customer
      return NextResponse.redirect(new URL('/customer/dashboard', request.url));
    }
  }

  // Jika sudah login, cegah akses ulang ke halaman login
  if (isAuthRoute && hasValidToken) {
    if (isStaff) {
      return NextResponse.redirect(new URL('/admin/peminjaman', request.url));
    }
    return NextResponse.redirect(new URL('/customer/dashboard', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/customer/:path*',
    '/admin/:path*',
    '/login',
  ],
};