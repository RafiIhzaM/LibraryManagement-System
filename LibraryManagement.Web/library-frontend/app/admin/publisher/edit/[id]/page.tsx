"use client";

import { useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import { getPublisherById, updatePublisher } from "@/services/publisher";
import PublisherForm from "@/components/PublisherForm";

export default function EditPublisherPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const id = Number(resolvedParams.id);
  const router = useRouter();
  
  const [initialData, setInitialData] = useState<{ name: string } | undefined>(undefined);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getPublisherById(id)
      .then((data) => {
        setInitialData({ name: data.name });
        setLoading(false);
      })
      .catch(() => {
        alert("Publisher not found");
        router.push("/admin/publisher");
      });
  }, [id, router]);

  // PERUBAHAN: Menerima FormData
  const handleUpdate = async (formData: FormData) => {
    try {
      await updatePublisher(id, formData); // Pass formData ke service
      alert("Publisher updated successfully!");
      router.push("/admin/publisher");
    } catch (error: any) {
      alert("Error: " + error.message);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <PublisherForm 
        onSubmit={handleUpdate} // Form component sudah kirim FormData (dari perubahan sebelumnya)
        initialData={initialData} 
        isEdit={true} 
      />
    </div>
  );
}