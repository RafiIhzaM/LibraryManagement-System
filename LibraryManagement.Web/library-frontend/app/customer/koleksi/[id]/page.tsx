import BookDetailTemplate from "@/components/BookDetailTemplate";

export default async function CustomerBookDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  return (
    <div className="min-h-full">
        <BookDetailTemplate bookId={id} isCustomer={true} />
    </div>
  );
}
