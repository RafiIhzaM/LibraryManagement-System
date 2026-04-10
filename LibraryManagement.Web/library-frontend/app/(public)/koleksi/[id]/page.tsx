import BookDetailTemplate from "@/components/BookDetailTemplate";

export default async function PublicBookDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  return (
    <div className="min-h-full">
       <BookDetailTemplate bookId={id} isCustomer={false} />
    </div>
  );
}
