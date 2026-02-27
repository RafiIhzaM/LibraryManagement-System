"use client";

import { useRouter } from "next/navigation";
import { createAuthor } from "@/services/author";
import AuthorForm from "@/components/AuthorForm"; // INGAT: Import TANPA { }
import toast from "react-hot-toast";
import Swal from "sweetalert2";

export default function CreateAuthorPage() {
  const router = useRouter();

  const handleCreate = async (formData: FormData) => {
    const result = await Swal.fire({
      title: "Tambahkan Author?",
      text: "Pastikan nama author sudah diketik dengan benar.",
      icon: "question",
      showCancelButton: true,
      confirmButtonColor: "#2563eb", // Warna biru
      cancelButtonColor: "#ef4444",  // Warna merah
      confirmButtonText: "Ya, Tambahkan!",
      cancelButtonText: "Batal",
      reverseButtons: true
    });

    if (!result.isConfirmed) return;

    const toastId = toast.loading("Menyimpan data author...");

    try {
      // Hit API
      await createAuthor(formData);
      
      // 3. Ubah status loading menjadi sukses
      toast.success("Author berhasil ditambahkan!", { id: toastId });
      
      // 4. Beri jeda 1.5 detik agar tulisan sukses terbaca sebelum pindah halaman
      setTimeout(() => {
        router.push("/admin/author");
      }, 1500);

    } catch (error: any) {
      // 5. Ubah status loading menjadi error jika gagal
      toast.error(error.message || "Gagal menambahkan author", { id: toastId });
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <AuthorForm onSubmit={handleCreate} isEdit={false} />
    </div>
  );
}