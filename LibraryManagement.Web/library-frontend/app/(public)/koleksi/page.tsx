// app/(public)/koleksi/page.tsx
import KoleksiTemplate from "@/components/KoleksiTemplate";

export default function PublicKoleksiPage() {
  return (
    <div className="pt-24 min-h-screen bg-[#0a0a0a]">
       {/* Panggil komponen di sini */}
       <KoleksiTemplate isCustomer={false} />
    </div>
  );
}