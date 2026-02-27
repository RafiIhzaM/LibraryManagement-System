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
      alert("Publisher created successfully!");
      router.push("/admin/publisher");
    } catch (error: any) {
      alert("Error: " + error.message);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <PublisherForm onSubmit={handleCreate} isEdit={false} />
    </div>
  );
}