"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getUserFromToken } from "@/lib/auth";

export default function HeroCTAButton({ className }: { className?: string }) {
  const [href, setHref] = useState("/login");

  useEffect(() => {
    const user = getUserFromToken();
    if (!user) return;
    setHref(user.role === "Admin" ? "/admin/peminjaman" : "/customer/dashboard");
  }, []);

  return (
    <Link href={href} className={className}>
      Pinjam Buku
    </Link>
  );
}
