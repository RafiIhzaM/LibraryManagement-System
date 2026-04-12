// app/(public)/koleksi/page.tsx
import { Suspense } from "react";
import KoleksiTemplate from "@/components/KoleksiTemplate";

export default function PublicKoleksiPage() {
  return (
    <div className="pt-24 min-h-screen bg-[#0a0a0a]">
       <Suspense fallback={<div className="text-center text-[#C89B7B] py-20">Memuat koleksi...</div>}>
         <KoleksiTemplate isCustomer={false} />
       </Suspense>
    </div>
  );
}