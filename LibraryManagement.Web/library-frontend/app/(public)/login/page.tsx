"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { Mail, Lock, User, ArrowRight, Loader2, KeyRound, ArrowLeft, CheckCircle, Eye, EyeOff } from "lucide-react";
import toast from "react-hot-toast";

// --- IMPORT API_BASE_URL DARI SERVICES ---
import { API_BASE_URL } from "@/services/base";

export default function LoginPage() {
  const router = useRouter();
  
  // State Navigasi UI
  const [isLogin, setIsLogin] = useState(true);
  const [isOtpStep, setIsOtpStep] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  
  // State Lupa Password
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [isResetStep, setIsResetStep] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState("");

  const [formData, setFormData] = useState({ fullName: "", email: "", password: "" });
  const [otpCode, setOtpCode] = useState("");

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    if (authError) setAuthError("");
  };

  const validatePassword = (pass: string) => {
    if (pass.length < 6) return "Password minimal 6 karakter.";
    if (!/[A-Z]/.test(pass)) return "Password harus mengandung minimal satu huruf besar.";
    if (!/[0-9]/.test(pass)) return "Password harus mengandung minimal satu angka.";
    if (!/[.\/%$*@#]/.test(pass)) return "Password harus mengandung karakter spesial ( . / % $ * @ # ).";
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(""); 

    if ((!isLogin && !isOtpStep && !isForgotPassword) || (isForgotPassword && isResetStep)) {
      const passwordError = validatePassword(formData.password);
      if (passwordError) {
        setAuthError(passwordError); 
        return; 
      }
    }

    setIsLoading(true);

    try {
      // ==========================================
      // ALUR LUPA PASSWORD
      // ==========================================
      if (isForgotPassword) {
        if (!isResetStep) {
          // 1. Minta OTP Reset Password (Gunakan API_BASE_URL)
          const response = await fetch(`${API_BASE_URL}/auth/forgot-password`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: formData.email }),
          });
          const data = await response.json();
          if (!response.ok) throw new Error(data.message || "Gagal memproses email.");
          
          toast.success("Jika email terdaftar, OTP telah dikirim.");
          setIsResetStep(true);
        } else {
          // 2. Submit OTP + Password Baru (Gunakan API_BASE_URL)
         const response = await fetch(`${API_BASE_URL}/auth/reset-password`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ 
              email: formData.email, 
              otp: otpCode, 
              newPassword: formData.password, 
              password: formData.password     
            }),
          });
          const textResponse = await response.text();
          let data;
          try {
             data = JSON.parse(textResponse); 
          } catch (err) {
             throw new Error("Terjadi kesalahan sistem di server. Silakan coba lagi.");
          }
          if (!response.ok) throw new Error(data.message || "OTP Salah atau Kadaluarsa");

          toast.success("Password berhasil diubah!");
          setIsForgotPassword(false);
          setIsResetStep(false);
          setIsLogin(true);
          setOtpCode("");
          setFormData({ ...formData, password: "" });
        }
      } 
      // ==========================================
      // ALUR LOGIN & REGISTER
      // ==========================================
      else if (isLogin) {
        // --- LOGIN (Gunakan API_BASE_URL) ---
        const response = await fetch(`${API_BASE_URL}/auth/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: formData.email, password: formData.password }),
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || "Email atau password yang Anda masukkan salah.");

        toast.success("Login berhasil! Selamat datang.");
        
        // Simpan ke localStorage untuk kebutuhan UI Client-side
        localStorage.setItem("token", data.token);
        localStorage.setItem("userName", data.fullName);
        localStorage.setItem("userEmail", data.email);
        localStorage.setItem("userRole", data.role);
        
        // TAMBAHAN: Simpan token ke Cookie agar bisa dibaca oleh Middleware!
        // Path=/ memastikan cookie ini bisa diakses di seluruh rute aplikasi
        document.cookie = `token=${data.token}; path=/; max-age=3600; Secure; SameSite=Lax`; // max-age=3600 berarti cookie valid 1 jam
        
        if (data.role === "Admin") {
          router.push("/admin/peminjaman"); // Arahkan Admin ke halamannya
        } else {
          router.push("/customer/dashboard"); // Arahkan Customer ke halamannya
        }

      } else if (!isOtpStep) {
        // --- MINTA OTP REGISTER (Gunakan API_BASE_URL) ---
        const response = await fetch(`${API_BASE_URL}/auth/send-otp`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: formData.email }), 
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || "Email sudah terdaftar atau tidak valid.");

        toast.success("Kode OTP telah dikirim ke email Anda!");
        setIsOtpStep(true); 

      } else {
        // --- VERIFIKASI OTP REGISTER (Gunakan API_BASE_URL) ---
        const response = await fetch(`${API_BASE_URL}/auth/verify-register`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ 
            fullName: formData.fullName, email: formData.email, password: formData.password, otp: otpCode 
          }), 
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || "OTP Salah atau Kadaluarsa");

        setIsOtpStep(false); 
        setIsSuccess(true); 
        setOtpCode("");      
        setFormData({ ...formData, password: "" }); 
      }
      
    } catch (error: any) {
      setAuthError(error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const accentColor = "text-[#C89B7B]";
  const bgAccentColor = "bg-[#C89B7B]";

  return (
    <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center p-6 relative overflow-hidden">
      <div className="absolute inset-0 z-0 opacity-20 pointer-events-none">
        <Image src="/images/hero-bg.jpg" fill className="object-cover grayscale" alt="Background" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0a] via-[#0a0a0a]/80 to-transparent"></div>
      </div>

      <div className="w-full max-w-md bg-[#111111] border border-zinc-800 rounded-3xl shadow-2xl z-10 p-8 md:p-10 relative backdrop-blur-sm">
        
        {isSuccess ? (
          <div className="text-center space-y-6 animate-in zoom-in duration-500 py-6">
            <CheckCircle className="mx-auto text-green-500 w-20 h-20 drop-shadow-[0_0_15px_rgba(34,197,94,0.4)]" />
            <div className="space-y-2">
              <h2 className="text-3xl font-serif font-bold text-white">Berhasil!</h2>
              <p className="text-zinc-400 text-sm leading-relaxed">
                Akun Anda telah berhasil dibuat dan diverifikasi. Silakan masuk untuk memulai petualangan literasi Anda.
              </p>
            </div>
            <button 
              onClick={() => { setIsSuccess(false); setIsLogin(true); setAuthError(""); }}
              className={`w-full ${bgAccentColor} text-black font-bold py-3.5 rounded-xl flex items-center justify-center gap-2 hover:bg-white transition duration-300 mt-4 shadow-lg`}
            >
              Kembali ke Login <ArrowRight size={18} />
            </button>
          </div>
        ) : (
          <>
            <div className="flex flex-col items-center mb-8 text-center">
              <Link href="/" className="mb-4 group">
                <div className="w-16 h-16 rounded-full bg-zinc-900 flex items-center justify-center border border-zinc-700 group-hover:border-[#C89B7B] transition duration-300 shadow-lg">
                  <Image src="/images/logo.png" width={40} height={40} alt="Logo" className="object-contain" />
                </div>
              </Link>
              <h2 className="text-2xl font-serif font-bold text-white tracking-wide">
                {isForgotPassword 
                  ? (isResetStep ? "Buat Password Baru" : "Lupa Password")
                  : isLogin ? "Selamat Datang" : isOtpStep ? "Verifikasi Email" : "Bergabung Bersama Kami"}
              </h2>
              <p className="text-zinc-500 text-sm mt-2">
                {isForgotPassword
                  ? (isResetStep ? `Masukkan OTP dan password baru untuk ${formData.email}` : "Masukkan email Anda untuk mereset password.")
                  : isLogin 
                    ? "Masukkan kredensial Anda untuk mengakses pustaka." 
                    : isOtpStep 
                      ? `Masukkan 6 digit kode yang kami kirim ke ${formData.email}`
                      : "Daftarkan diri Anda untuk menjelajahi ribuan literasi."}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              
              {/* --- TAMPILAN KHUSUS INPUT OTP (REGISTER & RESET PASSWORD) --- */}
              {(isOtpStep || (isForgotPassword && isResetStep)) && (
                <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
                  <label className="text-sm font-medium text-zinc-400">Kode OTP</label>
                  <div className="relative flex justify-center">
                    <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none">
                      <KeyRound size={20} className={accentColor} />
                    </div>
                    <input 
                      type="text" maxLength={6} value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))} required
                      className={`w-full bg-zinc-900 border ${authError ? 'border-red-500' : 'border-zinc-700'} text-white rounded-xl py-4 pl-12 pr-4 text-center text-2xl tracking-[0.5em] font-bold focus:outline-none focus:border-[#C89B7B] focus:ring-2 focus:ring-[#C89B7B]/50 transition`}
                      placeholder="------"
                    />
                  </div>
                </div>
              )}

              {/* --- TAMPILAN EMAIL & PASSWORD LENGKAP --- */}
              {(!isOtpStep && !(isForgotPassword && isResetStep)) && (
                <div className="space-y-5 animate-in fade-in zoom-in-95 duration-300">
                  
                  {/* Nama (Hanya Register) */}
                  {!isLogin && !isForgotPassword && (
                    <div className="space-y-1">
                      <label className="text-sm font-medium text-zinc-400">Nama Lengkap</label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none"><User size={18} className="text-zinc-500" /></div>
                        <input type="text" name="fullName" value={formData.fullName} onChange={handleChange} required className="w-full bg-zinc-900 border border-zinc-800 text-white rounded-xl py-3 pl-11 pr-4 focus:outline-none focus:border-[#C89B7B] transition" placeholder="Rakha Maulana" />
                      </div>
                    </div>
                  )}

                  {/* Email */}
                  <div className="space-y-1">
                    <label className="text-sm font-medium text-zinc-400">Email</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none"><Mail size={18} className={authError ? "text-red-400" : "text-zinc-500"} /></div>
                      <input type="email" name="email" value={formData.email} onChange={handleChange} required className={`w-full bg-zinc-900 border ${authError ? 'border-red-500/50 focus:border-red-500' : 'border-zinc-800 focus:border-[#C89B7B]'} text-white rounded-xl py-3 pl-11 pr-4 focus:outline-none transition`} placeholder="email@contoh.com" />
                    </div>
                  </div>

                  {/* Password (Hanya Login & Register) */}
                  {!isForgotPassword && (
                    <div className="space-y-1">
                      <div className="flex justify-between items-center">
                        <label className="text-sm font-medium text-zinc-400">Password</label>
                        {isLogin && (
                          <button type="button" onClick={() => { setIsForgotPassword(true); setAuthError(""); setFormData({ ...formData, password: "" }); }} className={`text-xs ${accentColor} hover:text-white transition`}>
                            Lupa password?
                          </button>
                        )}
                      </div>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none"><Lock size={18} className={authError && isLogin ? "text-red-400" : "text-zinc-500"} /></div>
                        <input type={showPassword ? "text" : "password"} name="password" value={formData.password} onChange={handleChange} required minLength={6} className={`w-full bg-zinc-900 border ${authError && isLogin ? 'border-red-500/50 focus:border-red-500' : 'border-zinc-800 focus:border-[#C89B7B]'} text-white rounded-xl py-3 pl-11 pr-12 focus:outline-none transition`} placeholder="••••••••" />
                        <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute inset-y-0 right-0 pr-4 flex items-center text-zinc-500 hover:text-white transition">
                          {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                      </div>
                      {!isLogin && <p className="text-xs text-zinc-500 mt-2 leading-relaxed pl-1">* Minimal 6 karakter, mengandung huruf besar, angka, dan simbol ( . / % $ * @ # )</p>}
                    </div>
                  )}
                </div>
              )}

              {/* --- INPUT PASSWORD BARU UNTUK RESET --- */}
              {(isForgotPassword && isResetStep) && (
                <div className="space-y-1 animate-in fade-in zoom-in-95 duration-300">
                  <label className="text-sm font-medium text-zinc-400">Password Baru</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none"><Lock size={18} className={authError ? "text-red-400" : "text-zinc-500"} /></div>
                    <input type={showPassword ? "text" : "password"} name="password" value={formData.password} onChange={handleChange} required minLength={6} className={`w-full bg-zinc-900 border ${authError ? 'border-red-500/50 focus:border-red-500' : 'border-zinc-800 focus:border-[#C89B7B]'} text-white rounded-xl py-3 pl-11 pr-12 focus:outline-none transition`} placeholder="Password baru..." />
                    <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute inset-y-0 right-0 pr-4 flex items-center text-zinc-500 hover:text-white transition">
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                  <p className="text-xs text-zinc-500 mt-2 leading-relaxed pl-1">* Minimal 6 karakter, mengandung huruf besar, angka, dan simbol ( . / % $ * @ # )</p>
                </div>
              )}

              {/* --- KOTAK INFO ERROR --- */}
              {authError && (
                <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm py-2 px-3 rounded-lg text-center animate-in fade-in slide-in-from-top-2 duration-300">
                  {authError}
                </div>
              )}

              <button type="submit" disabled={isLoading || ((isOtpStep || (isForgotPassword && isResetStep)) && otpCode.length < 6)} className={`w-full ${bgAccentColor} text-black font-bold py-3.5 rounded-xl flex items-center justify-center gap-2 hover:bg-white transition duration-300 disabled:opacity-70 disabled:cursor-not-allowed mt-4 shadow-lg`}>
                {isLoading ? <Loader2 size={20} className="animate-spin" /> : <>
                  {isForgotPassword 
                    ? (isResetStep ? "Simpan Password" : "Kirim OTP Reset") 
                    : (isLogin ? "Masuk Sekarang" : isOtpStep ? "Verifikasi OTP" : "Daftar")} 
                  <ArrowRight size={18} />
                </>}
              </button>
            </form>

            {/* --- TOMBOL KEMBALI DI BAWAH FORM --- */}
            <div className="mt-8 text-center text-sm text-zinc-500">
              {isForgotPassword || isOtpStep ? (
                <button type="button" onClick={() => { setIsForgotPassword(false); setIsResetStep(false); setIsOtpStep(false); setIsLogin(true); setAuthError(""); setOtpCode(""); }} className={`flex items-center justify-center gap-1 mx-auto hover:text-white transition`}>
                  <ArrowLeft size={14} /> Kembali ke Login
                </button>
              ) : (
                <>
                  {isLogin ? "Belum punya akun? " : "Sudah punya akun? "}
                  <button type="button" onClick={() => { setIsLogin(!isLogin); setFormData({ fullName: "", email: "", password: "" }); setAuthError(""); setShowPassword(false); }} className={`font-semibold ${accentColor} hover:text-white transition underline underline-offset-4`}>
                    {isLogin ? "Daftar di sini" : "Login di sini"}
                  </button>
                </>
              )}
            </div>

          </>
        )}
      </div>
    </div>
  );
}