import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { isTokenValid, getTokenRole } from '@/lib/auth';

export function middleware(request: NextRequest) {
  const token = request.cookies.get('token')?.value;
  const path = request.nextUrl.pathname;

  const isCustomerRoute = path.startsWith('/customer');
  const isAdminRoute = path.startsWith('/admin');
  const isAuthRoute = path === '/login' || path === '/register';

  const hasValidToken = token ? isTokenValid(token) : false;
  const userRole = token ? getTokenRole(token) : null;

  // --- PROTEKSI ROUTE CUSTOMER ---
  if (isCustomerRoute) {
    if (!hasValidToken) {
      const response = NextResponse.redirect(new URL('/login', request.url));
      if (token) response.cookies.delete('token');
      return response;
    }
    // Customer route hanya boleh diakses oleh Member
    if (userRole === 'Admin') {
      return NextResponse.redirect(new URL('/admin', request.url));
    }
  }

  // --- PROTEKSI ROUTE ADMIN ---
  if (isAdminRoute) {
    if (!hasValidToken) {
      const response = NextResponse.redirect(new URL('/login', request.url));
      if (token) response.cookies.delete('token');
      return response;
    }
    // Admin route hanya boleh diakses oleh Admin
    if (userRole !== 'Admin') {
      return NextResponse.redirect(new URL('/customer/dashboard', request.url));
    }
  }

  // Jika sudah login, redirect dari halaman auth ke dashboard sesuai role
  if (isAuthRoute && hasValidToken) {
    if (userRole === 'Admin') {
      return NextResponse.redirect(new URL('/admin', request.url));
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
