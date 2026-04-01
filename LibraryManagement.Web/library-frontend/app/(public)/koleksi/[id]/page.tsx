// app/(public)/koleksi/[id]/page.tsx
"use client";
import BookDetailTemplate from "@/components/BookDetailTemplate";
import { useParams } from "next/navigation";

export default function PublicBookDetailPage() {
  const params = useParams();
  const id = params.id as string;

  return (
    <div className="min-h-full">
       <BookDetailTemplate bookId={id} isCustomer={false} />
    </div>
  );
}