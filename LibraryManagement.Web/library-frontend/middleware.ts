import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// WAJIB menggunakan 'export function middleware' dengan huruf kecil
export function middleware(request: NextRequest) {
  // 1. Ambil token dari Cookies
  const token = request.cookies.get('token')?.value;

  // 2. Ambil rute (URL) yang sedang ingin diakses user
  const path = request.nextUrl.pathname;

  // 3. Tentukan rute mana saja yang masuk kategori "Protected" (Harus Login)
  const isProtectedRoute = path.startsWith('/customer');

  // 4. Tentukan rute mana saja yang masuk kategori "Public / Auth" (Hanya untuk yang BELUM Login)
  const isAuthRoute = path === '/login' || path === '/register';

  // LOGIKA 1: Jika user mencoba masuk ke /customer/... TAPI tidak punya token
  if (isProtectedRoute && !token) {
    // Tendang balik ke halaman Login
    return NextResponse.redirect(new URL('/login', request.url));
  }

  // LOGIKA 2: Jika user SUDAH login (punya token), tapi malah iseng buka halaman /login lagi
  if (isAuthRoute && token) {
    // Tendang masuk ke Dashboard agar tidak perlu login 2x
    return NextResponse.redirect(new URL('/customer/dashboard', request.url));
  }

  // Jika semua aman, silakan lanjutkan perjalanan
  return NextResponse.next();
}

// Konfigurasi agar Middleware ini hanya memantau rute-rute tertentu saja
export const config = {
  matcher: [
    '/customer/:path*', // Pantau semua halaman di dalam /customer
    '/login',           // Pantau halaman login
  ],
};