import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { isTokenValid } from '@/lib/auth';

export function middleware(request: NextRequest) {
  const token = request.cookies.get('token')?.value;
  const path = request.nextUrl.pathname;

  const isProtectedRoute = path.startsWith('/customer');
  const isAuthRoute = path === '/login' || path === '/register';

  const hasValidToken = token ? isTokenValid(token) : false;

  // Jika token ada tapi sudah expired, hapus cookie dan redirect ke login
  if (isProtectedRoute && !hasValidToken) {
    const response = NextResponse.redirect(new URL('/login', request.url));
    if (token && !hasValidToken) {
      response.cookies.delete('token');
    }
    return response;
  }

  // Jika sudah login dengan token valid, redirect dari halaman auth ke dashboard
  if (isAuthRoute && hasValidToken) {
    return NextResponse.redirect(new URL('/customer/dashboard', request.url));
  }

  return NextResponse.next();
}

// Konfigurasi agar Middleware ini hanya memantau rute-rute tertentu saja
export const config = {
  matcher: [
    '/customer/:path*', // Pantau semua halaman di dalam /customer
    '/login',           // Pantau halaman login
  ],
};