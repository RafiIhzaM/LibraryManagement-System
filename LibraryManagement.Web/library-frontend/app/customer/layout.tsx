import "../globals.css";
// 1. Tambahkan import ini
import { Toaster } from "react-hot-toast";

export default function CustomerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    // Gunakan React Fragment (<>) atau <div>, jangan gunakan <html> dan <body>
    <>
      {/* 2. Komponen Toaster aman diletakkan di sini */}
      <Toaster position="top-center" reverseOrder={false} />
      
      {/* 3. Konten halaman akan masuk ke sini */}
      {children}
    </>
  );
}