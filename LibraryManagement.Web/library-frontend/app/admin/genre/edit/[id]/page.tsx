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
      await updateGenre(id, formData); // Pass formData ke service
      alert("Genre updated successfully!");
      router.push("/admin/genre");
    } catch (error: any) {
      alert("Error: " + error.message);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <GenreForm 
        onSubmit={handleUpdate} // Form component sudah kirim FormData
        initialData={initialData} 
        isEdit={true} 
      />
    </div>
  );
}