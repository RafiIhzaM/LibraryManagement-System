"use client";

import { useState, useEffect } from "react";
import { User, Mail, Phone, Lock, Loader2, Save } from "lucide-react";
import { getProfile, updateProfile } from "@/services/user";
import toast from "react-hot-toast";

export default function ProfilePage() {
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [formData, setFormData] = useState({
    fullName: "",
    email: "", // Email dibuat readonly sebagai identitas utama
    phoneNumber: "",
    currentPassword: "",
    newPassword: ""
  });

  useEffect(() => {
    const fetchUserData = async () => {
      try {
        const data = await getProfile();
        setFormData(prev => ({
          ...prev,
          fullName: data.fullName || "",
          email: data.email || "",
          phoneNumber: data.phoneNumber || ""
        }));
      } catch (error) {
        toast.error("Gagal memuat profil.");
      } finally {
        setIsLoading(false);
      }
    };
    fetchUserData();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const validatePassword = (pass: string) => {
    if (pass.length < 6) return "Password baru minimal 6 karakter.";
    if (!/[A-Z]/.test(pass)) return "Password baru harus mengandung minimal satu huruf besar.";
    if (!/[0-9]/.test(pass)) return "Password baru harus mengandung minimal satu angka.";
    if (!/[.\/%$*@#]/.test(pass)) return "Password baru harus mengandung karakter spesial ( . / % $ * @ # ).";
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (formData.newPassword) {
      if (!formData.currentPassword) {
        toast.error("Masukkan password saat ini untuk mengganti password baru.");
        return;
      }
      
      const passwordError = validatePassword(formData.newPassword);
      if (passwordError) {
        toast.error(passwordError); // Tampilkan error ke toast
        return; // Hentikan proses jika tidak valid
      }
    } else if (formData.currentPassword && !formData.newPassword) {
        toast.error("Masukkan password baru jika ingin mengganti password.");
        return;
    }

    setIsSaving(true);
    try {
      const res = await updateProfile({
        fullName: formData.fullName,
        phoneNumber: formData.phoneNumber,
        currentPassword: formData.currentPassword,
        newPassword: formData.newPassword
      });
      
      toast.success(res.message);
      
      // Update nama di localStorage agar Navbar ikut berubah
      localStorage.setItem("userName", formData.fullName);
      
      // Kosongkan field password setelah sukses
      setFormData(prev => ({ ...prev, currentPassword: "", newPassword: "" }));
      
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal memperbarui profil.");
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) return <div className="p-10 flex justify-center min-h-[60vh] items-center"><Loader2 className="animate-spin text-[#C89B7B] w-10 h-10" /></div>;

  return (
    <div className="p-6 md:p-10 max-w-4xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-serif font-bold text-[#C89B7B] mb-2">Pengaturan Akun</h1>
        <p className="text-zinc-400 text-sm">Perbarui informasi pribadi dan amankan akun Anda.</p>
      </div>

      <div className="bg-[#111111] border border-zinc-800 rounded-3xl p-6 md:p-10 shadow-xl">
        <form onSubmit={handleSubmit} className="space-y-8">
          
          {/* INFO PRIBADI */}
          <div>
            <h2 className="text-lg font-semibold text-white mb-4 border-b border-zinc-800 pb-2">Informasi Pribadi</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-zinc-400">Nama Lengkap</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none"><User size={18} className="text-zinc-500" /></div>
                  <input type="text" name="fullName" value={formData.fullName} onChange={handleChange} required className="w-full bg-zinc-900 border border-zinc-800 text-white rounded-xl py-3 pl-11 pr-4 focus:outline-none focus:border-[#C89B7B] transition" />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-zinc-400">Email (Tidak dapat diubah)</label>
                <div className="relative opacity-60 cursor-not-allowed">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none"><Mail size={18} className="text-zinc-500" /></div>
                  <input type="email" value={formData.email} disabled className="w-full bg-zinc-900 border border-zinc-800 text-zinc-400 rounded-xl py-3 pl-11 pr-4 outline-none" />
                </div>
              </div>

              <div className="space-y-1.5 md:col-span-2">
                <label className="text-sm font-medium text-zinc-400">Nomor HP (WhatsApp)</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none"><Phone size={18} className="text-zinc-500" /></div>
                  <input type="text" name="phoneNumber" value={formData.phoneNumber} onChange={handleChange} placeholder="Mulai dengan 08..." className="w-full bg-zinc-900 border border-zinc-800 text-white rounded-xl py-3 pl-11 pr-4 focus:outline-none focus:border-[#C89B7B] transition" />
                </div>
              </div>
            </div>
          </div>

          {/* GANTI PASSWORD */}
          <div>
            <h2 className="text-lg font-semibold text-white mb-4 border-b border-zinc-800 pb-2">Ganti Password (Opsional)</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-zinc-400">Password Saat Ini</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none"><Lock size={18} className="text-zinc-500" /></div>
                  <input type="password" name="currentPassword" value={formData.currentPassword} onChange={handleChange} placeholder="Kosongkan jika tidak ingin ganti" className="w-full bg-zinc-900 border border-zinc-800 text-white rounded-xl py-3 pl-11 pr-4 focus:outline-none focus:border-[#C89B7B] transition" />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-zinc-400">Password Baru</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none"><Lock size={18} className="text-zinc-500" /></div>
                  <input type="password" name="newPassword" value={formData.newPassword} onChange={handleChange} minLength={6} placeholder="Minimal 6 karakter" className="w-full bg-zinc-900 border border-zinc-800 text-white rounded-xl py-3 pl-11 pr-4 focus:outline-none focus:border-[#C89B7B] transition" />
                </div>
              </div>
            </div>
          </div>

          {/* SUBMIT BUTTON */}
          <div className="pt-4 flex justify-end">
            <button 
              type="submit" 
              disabled={isSaving}
              className="flex items-center gap-2 bg-[#C89B7B] text-black font-bold py-3 px-8 rounded-xl hover:bg-white hover:scale-105 transition-all duration-300 disabled:opacity-70 disabled:hover:scale-100 shadow-lg"
            >
              {isSaving ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
              {isSaving ? "Menyimpan..." : "Simpan Perubahan"}
            </button>
          </div>

        </form>
      </div>
    </div>
  );
}