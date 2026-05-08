import AuthorProfileTemplate from "@/components/AuthorProfileTemplate";

export default async function CustomerAuthorProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  return (
    <div className="min-h-full">
        <AuthorProfileTemplate authorId={id} isCustomer={true} />
    </div>
  );
}