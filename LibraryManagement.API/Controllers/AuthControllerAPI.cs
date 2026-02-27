using Microsoft.AspNetCore.Mvc;
using Library.Infrastructure.Models;
using LibraryManagement.API.DTOs;
using Library.Infrastructure.Repo.Interfaces;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using static LibraryManagement.API.DTOs.AuthsResponse;

namespace LibraryManagement.API.Controllers
{
    [Route("api/auth")]
    [ApiController]
    public class AuthControllerAPI : ControllerBase
    {
        private readonly IUserRepo _repo;
        private readonly IConfiguration _config;

        public AuthControllerAPI(IUserRepo repo, IConfiguration config)
        {
            _repo = repo;
            _config = config;
        }

        [HttpPost("register")]
        public async Task<IActionResult> Register([FromBody] UserRegisterRequest request)
        {
            // 1. Cek apakah email sudah terdaftar
            bool isEmailExist = await _repo.IsEmailExistsAsync(request.Email);
            if (isEmailExist)
            {
                return Conflict(new { message = "Email sudah digunakan." });
            }

            // 2. Hash Password menggunakan BCrypt
            string hashedPassword = BCrypt.Net.BCrypt.HashPassword(request.Password);

            // 3. Buat Object User
            var newUser = new User
            {
                FullName = request.FullName,
                Email = request.Email,
                PasswordHash = hashedPassword,
                Role = "Member" // Secara default, yang daftar sendiri adalah Member
            };

            // 4. Simpan ke Database
            await _repo.AddUserAsync(newUser);

            return Ok(new { message = "Registrasi berhasil. Silakan login." });
        }

        [HttpPost("login")]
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

            // 3. Jika cocok, buatkan JWT Token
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
                new Claim(ClaimTypes.Role, user.Role)
            };

            var token = new JwtSecurityToken(
                issuer: _config["Jwt:Issuer"],
                audience: _config["Jwt:Audience"],
                claims: claims,
                expires: DateTime.Now.AddDays(3), // Token berlaku 3 hari
                signingCredentials: credentials);

            return new JwtSecurityTokenHandler().WriteToken(token);
        }
    }
}