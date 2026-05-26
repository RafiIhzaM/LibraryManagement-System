'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { ChevronDown, LogOut, LayoutDashboard, User as UserIcon } from 'lucide-react';
import ConcentricCirclesMotif from '../ui/ConcentricCirclesMotif';
import { getUserFromToken, clearAuth } from '@/lib/auth';
import toast from 'react-hot-toast';

interface Props {
  variant?: 'public' | 'customer';
  rightSlot?: React.ReactNode;
}

const PUBLIC_LINKS = [
  { href: '/', label: 'Beranda' },
  { href: '/#tentang', label: 'Tentang' },
  { href: '/koleksi', label: 'Koleksi' },
  { href: '/#kunjungi', label: 'Kunjungi' },
];

const CUSTOMER_LINKS = [
  { href: '/customer/dashboard', label: 'Dashboard' },
  { href: '/customer/koleksi', label: 'Koleksi' },
  { href: '/customer/buku-saya', label: 'Buku Saya' },
  { href: '/customer/favorite', label: 'Favorit' },
];

export default function PublicNav({ variant = 'public', rightSlot }: Props) {
  const pathname = usePathname();
  const router = useRouter();
  const links = variant === 'customer' ? CUSTOMER_LINKS : PUBLIC_LINKS;
  const homeHref = variant === 'customer' ? '/customer/dashboard' : '/';

  const [user, setUser] = useState<{ name: string; email: string; role: string } | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const u = getUserFromToken();
    if (u) setUser({ name: u.name, email: u.email, role: u.role });
  }, [pathname]);

  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [isOpen]);

  const handleLogout = () => {
    clearAuth();
    setUser(null);
    setIsOpen(false);
    toast.success('Berhasil logout');
    router.push('/');
  };

  const firstName = user?.name?.split(' ')[0] ?? '';
  const initial = firstName.charAt(0).toUpperCase();
  const dashboardHref = user?.role === 'Admin' || user?.role === 'SuperAdmin' ? '/admin' : '/customer/dashboard';
  const profileHref = user?.role === 'Admin' || user?.role === 'SuperAdmin' ? '/admin/profile' : '/customer/profile';

  return (
    <nav
      className="sticky top-0 z-[100] backdrop-blur-xl border-b border-hairline py-4"
      style={{ background: 'rgba(13,9,8,0.7)' }}
    >
      <div className="max-w-[1240px] mx-auto px-8 flex items-center justify-between">
        <Link href={homeHref} className="flex items-center gap-3 group">
          <ConcentricCirclesMotif variant="logo" size={26} />
          <span className="font-serif text-[19px] font-medium tracking-[-0.3px] text-ink">
            Titik Pandang
          </span>
        </Link>

        <div className="hidden md:flex gap-8 items-center">
          {links.map((l) => {
            const active =
              pathname === l.href ||
              (l.href !== '/' && l.href !== '/customer/dashboard' && pathname?.startsWith(l.href));
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`text-[13px] tracking-[0.3px] transition-colors ${
                  active ? 'text-accent' : 'text-ink-2 hover:text-ink'
                }`}
              >
                {l.label}
              </Link>
            );
          })}
        </div>

        {rightSlot ? (
          rightSlot
        ) : user ? (
          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setIsOpen(!isOpen)}
              className={`flex items-center gap-2.5 transition-colors ${
                isOpen ? 'text-accent' : 'text-ink hover:text-accent'
              }`}
            >
              <span className="font-mono text-[11px] tracking-[1.5px] text-ink-3 uppercase hidden md:inline">
                Hai,{' '}
                <span className="text-accent font-serif italic normal-case text-[13px]">
                  {firstName}
                </span>
              </span>
              <div className="w-9 h-9 bg-accent rounded-full flex items-center justify-center text-bg font-serif font-semibold text-sm">
                {initial}
              </div>
              <ChevronDown
                size={14}
                className={`text-ink-3 transition-transform ${isOpen ? 'rotate-180' : ''}`}
              />
            </button>

            {isOpen && (
              <div className="absolute right-0 top-full mt-3 w-60 bg-bg-3 border border-hairline shadow-2xl z-50 overflow-hidden">
                <div className="px-4 py-3 border-b border-hairline">
                  <div className="font-serif text-base text-ink font-medium truncate">{user.name}</div>
                  <div className="font-mono text-[10px] tracking-[1.5px] text-ink-3 mt-1 truncate uppercase">
                    {user.email}
                  </div>
                </div>
                <Link
                  href={dashboardHref}
                  onClick={() => setIsOpen(false)}
                  className="flex items-center gap-3 px-4 py-3 text-[13px] text-ink-2 hover:bg-accent-soft hover:text-accent transition-colors"
                >
                  <LayoutDashboard size={14} /> Dashboard
                </Link>
                <Link
                  href={profileHref}
                  onClick={() => setIsOpen(false)}
                  className="flex items-center gap-3 px-4 py-3 text-[13px] text-ink-2 hover:bg-accent-soft hover:text-accent transition-colors"
                >
                  <UserIcon size={14} /> Profil
                </Link>
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-3 px-4 py-3 text-[13px] text-ink-2 hover:bg-accent-soft hover:text-accent transition-colors w-full text-left border-t border-hairline"
                >
                  <LogOut size={14} /> Keluar
                </button>
              </div>
            )}
          </div>
        ) : (
          <Link
            href="/login"
            className="px-5 py-2 bg-transparent border border-accent text-accent font-mono text-[11px] tracking-[2px] uppercase hover:bg-accent hover:text-bg transition-colors"
          >
            Masuk
          </Link>
        )}
      </div>
    </nav>
  );
}
