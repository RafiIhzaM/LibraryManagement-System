// app/(public)/koleksi/page.tsx
import { Suspense } from "react";
import KoleksiTemplate from "@/components/KoleksiTemplate";
import PageBanner from "@/components/ui/PageBanner";

export default function PublicKoleksiPage() {
  return (
    <>
      <PageBanner label="/koleksi · Halaman Penjelajahan" />
      <Suspense
        fallback={
          <div className="text-center font-mono text-[11px] tracking-[2px] text-accent py-20 uppercase">
            Memuat koleksi...
          </div>
        }
      >
        <KoleksiTemplate isCustomer={false} />
      </Suspense>
    </>
  );
}
