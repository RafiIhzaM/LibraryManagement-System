import BookDetailTemplate from "@/components/BookDetailTemplate";
import PageBanner from "@/components/ui/PageBanner";

export default async function PublicBookDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <>
      <PageBanner label={`/koleksi/${id} · Detail Buku`} />
      <div className="px-6 md:px-8 py-8">
        <BookDetailTemplate bookId={id} isCustomer={false} />
      </div>
    </>
  );
}
