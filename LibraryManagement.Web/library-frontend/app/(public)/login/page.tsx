"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
// ---> TAMBAHKAN IKON 'Phone' DI SINI <---
import { Mail, Lock, User, ArrowRight, Loader2, KeyRound, ArrowLeft, CheckCircle, Eye, EyeOff, Phone } from "lucide-react";
import toast from "react-hot-toast";

import { API_BASE_URL } from "@/services/base";

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-[#0a0a0a] flex items-start justify-center pt-32 pb-4 px-6 relative overflow-y-auto">
      
      <div className="absolute inset-0 z-0 opacity-20 pointer-events-none fixed">
        <Image src="/images/hero-bg.jpg" fill className="object-cover grayscale" alt="Background" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0a] via-[#0a0a0a]/80 to-transparent"></div>
      </div>

      <Suspense fallback={<Loader2 className="animate-spin text-[#C89B7B] w-12 h-12 relative z-20 mt-32" />}>
        <LoginContent />
      </Suspense>
    </div>
  );
}

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [isLogin, setIsLogin] = useState(true);

  useEffect(() => {
    if (searchParams.get("mode") === "register") {
      setIsLogin(false);
    }
  }, [searchParams]);

  const [isOtpStep, setIsOtpStep] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [isResetStep, setIsResetStep] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState("");
  const [otpCountdown, setOtpCountdown] = useState(0);

  useEffect(() => {
    if (isOtpStep || (isForgotPassword && isResetStep)) setOtpCountdown(60);
  }, [isOtpStep, isForgotPassword, isResetStep]);

  useEffect(() => {
    if (otpCountdown <= 0) return;
    const timer = setTimeout(() => setOtpCountdown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [otpCountdown]);

  // ---> 1. UPDATE STATE FORMDATA: Tambahkan phoneNumber <---
  const [formData, setFormData] = useState({ fullName: "", email: "", password: "", phoneNumber: "" });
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

  const validatePhone = (phone: string) => {
    if (!phone) return null; // opsional
    if (!/^08[0-9]{8,13}$/.test(phone)) return "Nomor HP harus diawali 08 dan berisi 10-15 digit angka.";
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");

    // Validasi nomor HP saat register (sebelum kirim OTP)
    if (!isLogin && !isOtpStep && !isForgotPassword) {
      const phoneError = validatePhone(formData.phoneNumber);
      if (phoneError) {
        setAuthError(phoneError);
        return;
      }
    }

    if ((!isLogin && !isOtpStep && !isForgotPassword) || (isForgotPassword && isResetStep)) {
      const passwordError = validatePassword(formData.password);
      if (passwordError) {
        setAuthError(passwordError); 
        return; 
      }
    }

    setIsLoading(true);

    try {
      if (isForgotPassword) {
        if (!isResetStep) {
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
      else if (isLogin) {
        const response = await fetch(`${API_BASE_URL}/auth/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: formData.email, password: formData.password }),
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || "Email atau password yang Anda masukkan salah.");

        toast.success("Login berhasil! Selamat datang.");
        
        localStorage.setItem("token", data.token);
        localStorage.setItem("userName", data.fullName);
        localStorage.setItem("userEmail", data.email);
        localStorage.setItem("userRole", data.role);
        
        document.cookie = `token=${data.token}; path=/; max-age=86400; SameSite=Lax`; // 24 jam
        
        if (data.role === "Admin" || data.role === "SuperAdmin") {
          router.push("/admin/peminjaman");
        } else {
          router.push("/customer/dashboard");
        }

      } else if (!isOtpStep) {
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
        // ---> 2. UPDATE PAYLOAD REGISTER: Kirim phoneNumber <---
        const response = await fetch(`${API_BASE_URL}/auth/verify-register`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ 
            fullName: formData.fullName, 
            email: formData.email, 
            password: formData.password, 
            otp: otpCode,
            phoneNumber: formData.phoneNumber // Dikirim ke Backend
          }), 
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || "OTP Salah atau Kadaluarsa");

        setIsOtpStep(false); 
        setIsSuccess(true); 
        setOtpCode("");      
        setFormData({ ...formData, password: "" }); 
      }
      
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : "Terjadi kesalahan.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendOtp = async () => {
    setIsLoading(true);
    setAuthError("");
    try {
      const endpoint = isForgotPassword ? "forgot-password" : "send-otp";
      const response = await fetch(`${API_BASE_URL}/auth/${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: formData.email }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Gagal mengirim ulang OTP.");
      toast.success("Kode OTP baru telah dikirim ke email Anda!");
      setOtpCode("");
      setOtpCountdown(60);
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : "Terjadi kesalahan.");
    } finally {
      setIsLoading(false);
    }
  };

  const accentColor = "text-[#C89B7B]";
  const bgAccentColor = "bg-[#C89B7B]";

  return (
      <div className="w-full max-w-md bg-[#111111] border border-zinc-800 rounded-3xl shadow-2xl z-10 px-8 pt-8 pb-6 md:px-10 md:pt-10 md:pb-6 relative backdrop-blur-sm mb-10">
        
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
              
              {/* --- KHUSUS INPUT OTP --- */}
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
                  <div className="text-center">
                    {otpCountdown > 0 ? (
                      <p className="text-sm text-zinc-500">
                        Kirim ulang dalam <span className={`${accentColor} font-semibold`}>{otpCountdown}s</span>
                      </p>
                    ) : (
                      <button
                        type="button"
                        onClick={handleResendOtp}
                        disabled={isLoading}
                        className={`text-sm ${accentColor} hover:text-white transition underline underline-offset-4 disabled:opacity-50`}
                      >
                        Kirim Ulang OTP
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* --- TAMPILAN EMAIL, WA, & PASSWORD LENGKAP --- */}
              {(!isOtpStep && !(isForgotPassword && isResetStep)) && (
                <div className="space-y-5 animate-in fade-in zoom-in-95 duration-300">
                  
                  {/* Nama Lengkap & Nomor HP (Hanya Register) */}
                  {!isLogin && !isForgotPassword && (
                    <>
                      <div className="space-y-1">
                        <label className="text-sm font-medium text-zinc-400">Nama Lengkap</label>
                        <div className="relative">
                          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none"><User size={18} className="text-zinc-500" /></div>
                          <input type="text" name="fullName" value={formData.fullName} onChange={handleChange} required className="w-full bg-zinc-900 border border-zinc-800 text-white rounded-xl py-3 pl-11 pr-4 focus:outline-none focus:border-[#C89B7B] transition" placeholder="Rakha Maulana" />
                        </div>
                      </div>

                      {/* ---> 3. TAMBAHKAN KOLOM INPUT NOMOR HP <--- */}
                      <div className="space-y-1">
                        <label className="text-sm font-medium text-zinc-400">Nomor WhatsApp</label>
                        <div className="relative">
                          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none"><Phone size={18} className="text-zinc-500" /></div>
                          <input type="tel" name="phoneNumber" value={formData.phoneNumber} onChange={(e) => { const val = e.target.value.replace(/\D/g, ''); setFormData({ ...formData, phoneNumber: val }); if (authError) setAuthError(""); }} maxLength={15} className="w-full bg-zinc-900 border border-zinc-800 text-white rounded-xl py-3 pl-11 pr-4 focus:outline-none focus:border-[#C89B7B] transition" placeholder="081234567890" />
                        </div>
                      </div>
                    </>
                  )}

                  {/* Email */}
                  <div className="space-y-1">
                    <label className="text-sm font-medium text-zinc-400">Email</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none"><Mail size={18} className={authError ? "text-red-400" : "text-zinc-500"} /></div>
                      <input type="email" name="email" value={formData.email} onChange={handleChange} required className={`w-full bg-zinc-900 border ${authError ? 'border-red-500/50 focus:border-red-500' : 'border-zinc-800 focus:border-[#C89B7B]'} text-white rounded-xl py-3 pl-11 pr-4 focus:outline-none transition`} placeholder="email@contoh.com" />
                    </div>
                  </div>

                  {/* Password */}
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

            <div className="mt-8 text-center text-sm text-zinc-500">
              {isForgotPassword || isOtpStep ? (
                <button type="button" onClick={() => { setIsForgotPassword(false); setIsResetStep(false); setIsOtpStep(false); setIsLogin(true); setAuthError(""); setOtpCode(""); }} className={`flex items-center justify-center gap-1 mx-auto hover:text-white transition`}>
                  <ArrowLeft size={14} /> Kembali ke Login
                </button>
              ) : (
                <>
                  {isLogin ? "Belum punya akun? " : "Sudah punya akun? "}
                  <button type="button" onClick={() => { setIsLogin(!isLogin); setFormData({ fullName: "", email: "", password: "", phoneNumber: "" }); setAuthError(""); setShowPassword(false); router.replace(isLogin ? "/login?mode=register" : "/login"); }} className={`font-semibold ${accentColor} hover:text-white transition underline underline-offset-4`}>
                    {isLogin ? "Daftar di sini" : "Login di sini"}
                  </button>
                </>
              )}
            </div>

          </>
        )}
      </div>
  );
}