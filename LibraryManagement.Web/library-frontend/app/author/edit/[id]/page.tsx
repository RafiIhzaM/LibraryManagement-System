"use client";

import { useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import { getAuthorById, updateAuthor, Author } from "@/services/author"; // Import Interface Author
import AuthorForm from "@/components/AuthorForm"; 

export default function EditAuthorPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const id = Number(resolvedParams.id);
  const router = useRouter();
  
  // FIX 1: Gunakan tipe Author lengkap, bukan cuma { name: string }
  const [initialData, setInitialData] = useState<Author | undefined>(undefined);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getAuthorById(id)
      .then((data) => {
        setInitialData(data); 
        setLoading(false);
      })
      .catch(() => {
        alert("Author not found");
        router.push("/author"); 
      });
  }, [id, router]);

  const handleUpdate = async (formData: FormData) => {
    try {
      await updateAuthor(id, formData); 
      
      alert("Author updated!");
      router.push("/author");
    } catch (error: any) {
      alert("Error: " + error.message);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <AuthorForm 
        onSubmit={handleUpdate} 
        initialData={initialData} 
        isEdit={true} 
        isLoadingData={loading}
      />
    </div>
  );
}