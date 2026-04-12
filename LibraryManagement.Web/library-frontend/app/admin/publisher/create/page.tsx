"use client";

import { useRouter } from "next/navigation";
import { createPublisher } from "@/services/publisher";
import PublisherForm from "@/components/PublisherForm";

export default function CreatePublisherPage() {
  const router = useRouter();

  // PERUBAHAN: Parameter sekarang FormData
  const handleCreate = async (formData: FormData) => {
    try {
      await createPublisher(formData);
      alert("Penerbit berhasil ditambahkan!");
      router.push("/admin/publisher");
    } catch (error) {
      alert(error instanceof Error ? error.message : "Gagal menambahkan penerbit.");
    }
  };

  return (
    <div className="flex items-center justify-center py-8">
      <PublisherForm onSubmit={handleCreate} isEdit={false} />
    </div>
  );
}