"use client";

import { useRouter } from "next/navigation";
import { createGenre } from "@/services/genre";
import GenreForm from "@/components/GenreForm";

export default function CreateGenrePage() { // Pastikan nama fungsinya benar (bukan CreatePublisherPage)
  const router = useRouter();

  // PERUBAHAN: Parameter sekarang FormData
  const handleCreate = async (formData: FormData) => {
    try {
      await createGenre(formData);
      alert("Genre created successfully!");
      router.push("/admin/genre");
    } catch (error: any) {
      alert("Error: " + error.message);
    }
  };

  return (
    <div className="flex items-center justify-center py-8">
      <GenreForm onSubmit={handleCreate} isEdit={false} />
    </div>
  );
}