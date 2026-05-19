using Microsoft.AspNetCore.Mvc;
using Library.Infrastructure.Models;
using LibraryManagement.API.DTOs;
using Library.Infrastructure.Repo.Interfaces;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using static LibraryManagement.API.DTOs.AuthsResponse;
using Library.Core.Interfaces;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using System.Security.Cryptography;
using Microsoft.AspNetCore.RateLimiting;

namespace LibraryManagement.API.Controllers
{
    [Route("api/auth")]
    [ApiController]
    public class AuthControllerAPI : ControllerBase
    {
        private readonly IUserRepo _repo;
        private readonly IConfiguration _config;
        private readonly IMemoryCache _cache;
        private readonly IEmailService _emailService;

        public AuthControllerAPI(IUserRepo repo, IConfiguration config, IEmailService emailService, IMemoryCache memoryCache)
        {
            _repo = repo;
            _config = config;
            _emailService = emailService;
            _cache = memoryCache;
        }

        [HttpPost("login")]
        [EnableRateLimiting("login")]
        public async Task<IActionResult> Login([FromBody] UserLoginRequest request)
        {
            // 1. Cari user berdasarkan Email
            var user = await _repo.GetUserByEmailAsync(request.Email);
            if (user == null)
            {
                return Unauthorized(new { message = "Email atau Password salah." });
            }

            // 2. Verifikasi Hash Password
            bool isPasswordValid = BCrypt.Net.BCrypt.Verify(request.Password, user.PasswordHash);
            if (!isPasswordValid)
            {
                return Unauthorized(new { message = "Email atau Password salah." });
            }

            // 3. Cek status akun — akun Inactive tidak boleh login
            if (user.Status != "Active")
            {
                return Unauthorized(new { message = "Akun Anda telah dinonaktifkan. Silakan hubungi admin perpustakaan." });
            }

            // 4. Jika cocok, buatkan JWT Token
            var token = GenerateJwtToken(user);

            // 4. Kembalikan Response
            var response = new AuthResponse
            {
                Id = user.Id,
                FullName = user.FullName,
                Email = user.Email,
                Role = user.Role,
                Token = token
            };

            return Ok(response);
        }

        // --- HELPER METHOD UNTUK MEMBUAT TOKEN ---
        private string GenerateJwtToken(User user)
        {
            var securityKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_config["Jwt:Key"]!));
            var credentials = new SigningCredentials(securityKey, SecurityAlgorithms.HmacSha256);

            // Payload / Isi Token (Data KTP User)
            var claims = new[]
            {
                new Claim(JwtRegisteredClaimNames.Sub, user.Id.ToString()),
                new Claim(JwtRegisteredClaimNames.Email, user.Email),
                new Claim(ClaimTypes.Role, user.Role),
                new Claim("is_privileged", user.IsPrivileged ? "true" : "false")
            };

            var token = new JwtSecurityToken(
                issuer: _config["Jwt:Issuer"],
                audience: _config["Jwt:Audience"],
                claims: claims,
                expires: DateTime.UtcNow.AddHours(24), // Token berlaku 1 jam
                signingCredentials: credentials);

            return new JwtSecurityTokenHandler().WriteToken(token);
        }

        [HttpPost("send-otp")]
        [EnableRateLimiting("otp")]
        public async Task<IActionResult> SendOtp([FromBody] SendOtpRequest request)
        {
            // Cek apakah email sudah terdaftar di database
            var existingUser = await _repo.GetUserByEmailAsync(request.Email);
            if (existingUser != null)
                return BadRequest(new { message = "Email sudah terdaftar. Silakan login." });

            // Generate 6 digit angka acak
            var otpCode = RandomNumberGenerator.GetInt32(100000, 999999).ToString();

            // Simpan OTP di Cache selama 5 menit dengan kunci "OTP_email@contoh.com"
            _cache.Set($"OTP_{request.Email}", otpCode, TimeSpan.FromMinutes(5));

            // Kirim Email
            string emailBody = $@"
                <h3>Verifikasi Email Anda</h3>
                <p>Selamat datang di Titik Pandang!</p>
                <p>Kode OTP Anda adalah: <strong><span style='font-size:24px; letter-spacing: 5px; color:#C89B7B;'>{otpCode}</span></strong></p>
                <p>Kode ini hanya berlaku selama 5 menit.</p>";

            await _emailService.SendEmailAsync(request.Email, "Kode Verifikasi Titik Pandang", emailBody);

            return Ok(new { message = "OTP berhasil dikirim" });
        }

        // --- 2. ENDPOINT VERIFIKASI & REGISTER ---
        [HttpPost("verify-register")]
        public async Task<IActionResult> VerifyAndRegister([FromBody] VerifyRegisterRequest request)
        {
            // Ambil OTP dari cache berdasarkan email
            var cacheKey = $"OTP_{request.Email}";
            var attemptsKey = $"OTP_ATTEMPTS_{request.Email}";

            if (!_cache.TryGetValue(cacheKey, out string? savedOtp))
                return BadRequest(new { message = "OTP kadaluarsa." });

            _cache.TryGetValue(attemptsKey, out int attempts);
            if (attempts >= 5)
            {
                _cache.Remove(cacheKey); // Invalidate OTP after too many tries
                return BadRequest(new { message = "Terlalu banyak percobaan. Minta OTP baru." });
            }

            if (savedOtp != request.Otp)
            {
                _cache.Set(attemptsKey, attempts + 1, TimeSpan.FromMinutes(5));
                return BadRequest(new { message = "Kode OTP salah." });
            }

            // Hash Password demi keamanan (Gunakan BCrypt)
            string passwordHash = BCrypt.Net.BCrypt.HashPassword(request.Password);

            // Simpan user baru ke database
            var newUser = new User
            {
                FullName = request.FullName,
                Email = request.Email,
                PasswordHash = passwordHash,
                Role = "Customer", // Default role
                PhoneNumber = request.PhoneNumber
            };

            await _repo.AddUserAsync(newUser);

            return Ok(new { message = "Registrasi berhasil!" });
        }

        [HttpPost("forgot-password")]
        [EnableRateLimiting("password-reset")]
        public async Task<IActionResult> ForgotPassword([FromBody] ForgotPasswordRequest request)
        {
            var user = await _repo.GetUserByEmailAsync(request.Email);
            if (user == null)
                return Ok(new { message = "Jika email terdaftar, OTP telah dikirim." });

            // Generate 6 digit angka acak
            var otpCode = RandomNumberGenerator.GetInt32(100000, 999999).ToString();

            // Simpan OTP di Cache selama 5 menit dengan kunci unik
            _cache.Set($"RESET_OTP_{request.Email}", otpCode, TimeSpan.FromMinutes(5));

            string emailBody = $@"
                <h3>Reset Password Anda</h3>
                <p>Halo {user.FullName},</p>
                <p>Kami menerima permintaan untuk mereset password akun Anda.</p>
                <p>Kode OTP Anda adalah: <strong><span style='font-size:24px; letter-spacing: 5px; color:#C89B7B;'>{otpCode}</span></strong></p>
                <p>Kode ini hanya berlaku selama 5 menit.</p>";

            await _emailService.SendEmailAsync(user.Email, "Reset Password Titik Pandang", emailBody);

            return Ok(new { message = "OTP berhasil dikirim." });
        }

        [HttpPost("reset-password")]
        [EnableRateLimiting("password-reset")]
        public async Task<IActionResult> ResetPassword([FromBody] ResetPasswordRequest request)
        {
            // 1. Ambil OTP dari cache berdasarkan email
            if (!_cache.TryGetValue($"RESET_OTP_{request.Email}", out string? savedOtp))
            {
                return BadRequest(new { message = "OTP kadaluarsa. Silakan minta ulang OTP." });
            }

            // 2. Cek kecocokan OTP
            if (savedOtp != request.Otp)
            {
                return BadRequest(new { message = "Kode OTP salah." });
            }

            // 3. Ambil data User dari Repo
            var user = await _repo.GetUserByEmailAsync(request.Email);
            if (user == null)
                return Ok(new { message = "Jika email terdaftar, OTP telah dikirim." });

            // 4. Jika OTP benar, Hapus OTP dari memori agar tidak bisa dipakai 2x
            _cache.Remove($"RESET_OTP_{request.Email}");

            // 5. Hash Password Baru menggunakan BCrypt
            if (string.IsNullOrEmpty(request.NewPassword))
                return BadRequest(new { message = "Password baru tidak boleh kosong." });

            string passwordHash = BCrypt.Net.BCrypt.HashPassword(request.NewPassword);

            // 6. Update data user melalui Repository
            user.PasswordHash = passwordHash;

            // ASUMSI: Pastikan Anda memiliki fungsi UpdateUserAsync di IUserRepo
            await _repo.UpdateUserAsync(user);

            return Ok(new { message = "Password berhasil diubah. Silakan login." });
        }
    }
}