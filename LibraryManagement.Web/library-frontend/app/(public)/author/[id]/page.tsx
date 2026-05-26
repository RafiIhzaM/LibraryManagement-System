import AuthorProfileTemplate from "@/components/AuthorProfileTemplate";
import PageBanner from "@/components/ui/PageBanner";

export default async function PublicAuthorProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <>
      <PageBanner label={`/author/${id} · Profil Penulis`} />
      <div className="px-6 md:px-8 py-8">
        <AuthorProfileTemplate authorId={id} isCustomer={false} />
      </div>
    </>
  );
}
