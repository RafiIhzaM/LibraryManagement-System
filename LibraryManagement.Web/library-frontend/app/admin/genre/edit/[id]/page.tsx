"use client";

import { useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import { getGenreById, updateGenre } from "@/services/genre";
import GenreForm from "@/components/GenreForm";

export default function EditGenrePage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const id = Number(resolvedParams.id);
  const router = useRouter();
  
  const [initialData, setInitialData] = useState<{ name: string } | undefined>(undefined);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getGenreById(id)
      .then((data) => {
        setInitialData({ name: data.name });
        setLoading(false);
      })
      .catch(() => {
        alert("Genre not found");
        router.push("/admin/genre");
      });
  }, [id, router]);

  // PERUBAHAN: Menerima FormData
  const handleUpdate = async (formData: FormData) => {
    try {
      await updateGenre(id, formData);
      alert("Genre berhasil diperbarui!");
      router.push("/admin/genre");
    } catch (error) {
      alert(error instanceof Error ? error.message : "Gagal memperbarui genre.");
    }
  };

  return (
    <div className="flex items-center justify-center py-8">
      <GenreForm
        onSubmit={handleUpdate}
        initialData={initialData}
        isEdit={true}
      />
    </div>
  );
}