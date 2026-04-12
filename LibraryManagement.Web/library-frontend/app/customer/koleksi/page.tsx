// app/customer/koleksi/page.tsx
import { Suspense } from "react";
import KoleksiTemplate from "@/components/KoleksiTemplate";

export default function CustomerKoleksiPage() {
  return (
    <div className="pt-8 w-full">
       <Suspense fallback={<div className="text-center text-[#C89B7B] py-20">Memuat koleksi...</div>}>
         <KoleksiTemplate isCustomer={true} />
       </Suspense>
    </div>
  );
}