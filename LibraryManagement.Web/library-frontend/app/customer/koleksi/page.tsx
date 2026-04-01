// app/customer/koleksi/page.tsx
import KoleksiTemplate from "@/components/KoleksiTemplate";

export default function CustomerKoleksiPage() {
  return (
    <div className="pt-8 w-full">
       {/* Panggil komponen yang sama persis */}
       <KoleksiTemplate isCustomer={true} />
    </div>
  );
}