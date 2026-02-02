"use client";

import { useRouter } from "next/navigation";
import { createAuthor } from "@/services/author";
import AuthorForm from "@/components/AuthorForm"; // INGAT: Import TANPA { }

export default function CreateAuthorPage() {
  const router = useRouter();

  const handleCreate = async (formData: FormData) => {
    try {
      await createAuthor(formData);
      alert("Author created!");
      router.push("/author");
    } catch (error: any) {
      alert("Error: " + error.message);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <AuthorForm onSubmit={handleCreate} isEdit={false} />
    </div>
  );
}