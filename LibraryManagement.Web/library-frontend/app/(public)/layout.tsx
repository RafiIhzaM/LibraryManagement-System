import PublicNav from "@/components/layout/PublicNav";
import PublicFooter from "@/components/layout/PublicFooter";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen">
      <PublicNav variant="public" />
      <main className="min-h-[80vh]">{children}</main>
      <PublicFooter />
    </div>
  );
}
