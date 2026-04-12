"use client";

import { useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import { getAuthorById, updateAuthor, Author } from "@/services/author"; // Import Interface Author
import AuthorForm from "@/components/AuthorForm"; 
import toast from "react-hot-toast";
import Swal from "sweetalert2";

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
        router.push("/admin/author"); 
      });
  }, [id, router]);

  const handleUpdate = async (formData: FormData) => {
    const result = await Swal.fire({
        title: "Update Author?",
        text: "Pastikan nama author sudah diketik dengan benar.",
        icon: "question",
        showCancelButton: true,
        confirmButtonColor: "#2563eb", // Warna biru
        cancelButtonColor: "#ef4444",  // Warna merah
        confirmButtonText: "Ya",
        cancelButtonText: "Batal",
        reverseButtons: true
    });

    if (!result.isConfirmed) return;

    const toastId = toast.loading("Menyimpan data author...");

    try {
      await updateAuthor(id, formData); 
      
      toast.success("Author updated!", {id: toastId});

      setTimeout(() => {
        router.push("/admin/author");
      }, 1500);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal memperbarui penulis", {id: toastId});
    }
  };

  return (
    <div className="flex items-center justify-center py-8">
      <AuthorForm
        onSubmit={handleUpdate}
        initialData={initialData}
        isEdit={true}
        isLoadingData={loading}
      />
    </div>
  );
}