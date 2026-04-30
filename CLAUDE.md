# Library Management System

## Project Overview
Griya Literasi Kemirahan is a modern, decoupled Library Management System designed to digitize physical book circulation and inventory management. The platform aims to replace manual logging with an automated, real-time tracking system. It serves two primary user personas: Customers (Members) who browse, favorite, and borrow books, and Admins (Librarians) who manage the book catalog, approve loans, and track physical returns.

## Tech Stack
The system is built using a modern, decoupled architecture to ensure scalability and maintainability:

- Backend: .NET 8 Web API implementing Clean Architecture and the Repository Pattern.

- Frontend: Next.js 14+ (App Router), TypeScript, Tailwind CSS, Lucide React (for iconography), and React Hot Toast (for notifications).

- Database: PostgreSQL (Relational Database).

- Storage: Currently utilizing local storage (wwwroot/uploads), with a planned migration to an S3-Compatible Object Storage (like MinIO) or a dedicated Block Storage volume for production.

- Security: JWT (JSON Web Token) for authentication (24-hour expiration), BCrypt for password hashing, and Memory Caching for OTP Rate Limiting.

- Target Deployment: Docker containers running on a Linux VPS (Ubuntu) with Nginx acting as a Reverse Proxy.

## Database Schema (Key Tables)
The database uses PostgreSQL with a strict relational structure. Here are the core tables:

- users: Stores user credentials and profile data (id, full_name, email, phone_number, password_hash, role, status).

- books: The main catalog (id, title, synopsis, isbn, available_stock, total_stock, and foreign keys to publishers/categories).

- book_images: Handles multiple images per book (id, book_id, image_url, is_primary).

- loans: The core circulation table (id, user_id, book_id, borrow_date, due_date, return_date, status). Status values include Pending, Active, Returned, and Rejected.

- favorites: Tracks user wishlists (id, user_id, book_id).

- Master Data Tables: authors, publishers, categories, and genres (linked to books via one-to-many or many-to-many junction tables like book_authors).

## Coding Conventions
We established strict coding standards to ensure code quality and security:

Backend (.NET):

- Use of DTOs (Data Transfer Objects) to prevent over-posting and protect sensitive database fields (like PasswordHash).

- Strict snake_case mapping in LibraryDbContext (e.g., .HasColumnName("user_id")) to ensure EF Core communicates flawlessly with PostgreSQL's default naming conventions.

- Global use of [Authorize] attributes, explicitly defining roles (e.g., [Authorize(Roles = "Admin")]) for sensitive actions.

- Suppressing raw ex.Message in catch blocks for production to prevent SQL information disclosure.

Frontend (Next.js/TypeScript):

- Strict Type-Safety: Complete elimination of any types, replaced with strictly defined interfaces (e.g., BookImage, UpdateProfileData).

- Centralized State/Auth: Banning direct localStorage access across components in favor of centralized helper functions (e.g., getUserFromToken()).

- Localization: All UI elements, toasts, and error messages are strictly translated to Indonesian for a professional user experience.

## Important Rules & Business Logic
Strict Form Validation: Passwords must be at least 6 characters, containing an uppercase letter, a number, and a symbol. Phone numbers must be numeric, start with '08', and be 10-15 digits long.

Automated Stock Integrity:

- When a user clicks "Borrow", AvailableStock is immediately deducted by 1 (Status: Pending).

- If the Admin rejects the loan or the user returns the physical book, the AvailableStock is automatically incremented by 1 (Status: Rejected / Returned).

- A user cannot borrow a book if the stock is 0.

- Anti-Spam & Duplication: Users cannot request the exact same book if they already have a Pending or Active loan for it. Master data creation prevents duplicate ISBNs or exact Book Titles.

## Core Features Implemented
Authentication & Security: Registration with Email OTP verification, Login, Forgot/Reset Password via OTP, and Secure Profile Updates.

Master Data Management: Full CRUD capabilities for Admins to manage the library catalog, including multi-image uploads and setting a "Primary Cover".

Circulation (Loan System): End-to-end borrowing flow. Admins have a dedicated dashboard to Approve, Reject, and Mark Books as Returned. The dashboard explicitly displays the borrower's Email and WhatsApp number for easy coordination.

Customer Experience: "Daily Picks" (randomized recommendations cached until midnight to reduce database load), a personal "My Books" dashboard to track loan statuses, and a Favorite/Wishlist system.

## Project Status & Documentation 
Current Status: The project has successfully completed the MVP (Minimum Viable Product) phase. Core circulation, inventory, and authentication flows are 100% operational. It is currently in the preparation phase for Production Deployment.

Documentation: Fully documented with comprehensive PRDs (Product Requirements Documents) hosted on Google Docs, covering both the MVP Loan System and the Full System Architecture.

Future Roadmap (Post-MVP): Integration of Automated Fines for late returns, WhatsApp Gateway (e.g., Wablas/Fonnte) for due date reminders, PDF/Excel Circulation Reports, and a User Book Review system.

## Project Structure
/LibrarySystem
  /LibraryAPI          ← .NET 8 backend
    /Controllers
    /Services
    /Repositories
    /Models
    /DTOs
    /Data              ← LibraryDbContext, Migrations
  /library-frontend    ← Next.js 14 frontend
    /app               ← App Router pages
    /components
    /services          ← API call functions
    /types             ← TypeScript interfaces