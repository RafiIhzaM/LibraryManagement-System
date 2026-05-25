using System;
using System.Collections.Generic;
using Microsoft.EntityFrameworkCore;

namespace Library.Infrastructure.Models;

public partial class LibraryDbContext : DbContext
{
    public LibraryDbContext(DbContextOptions<LibraryDbContext> options)
        : base(options)
    {
    }

    public virtual DbSet<Author> Authors { get; set; }

    public virtual DbSet<Book> Books { get; set; }

    public virtual DbSet<BookImage> BookImages { get; set; }

    public virtual DbSet<Category> Categories { get; set; }

    public virtual DbSet<Genre> Genres { get; set; }

    public virtual DbSet<Publisher> Publishers { get; set; }

    public virtual DbSet<User> Users { get; set; }

    public DbSet<Loan> Loans { get; set; }

    public virtual DbSet<Favorite> Favorites { get; set; }

    public DbSet<Review> Reviews { get; set; }

    public DbSet<ReviewReply> ReviewReplies { get; set; }

    public DbSet<ReviewLike> ReviewLikes { get; set; }

    public DbSet<ReviewReport> ReviewReports { get; set; }

    public DbSet<Fine> Fines { get; set; }

    public DbSet<HelpTicket> HelpTickets { get; set; }

    public DbSet<TicketMessage> TicketMessages { get; set; }

    public DbSet<LoanExtensionRequest> LoanExtensionRequests { get; set; }

    public DbSet<BookQueue> BookQueues { get; set; }

    public DbSet<Notification> Notifications { get; set; }

    public DbSet<LoanReminder> LoanReminders { get; set; }

    //protected override void OnConfiguring(DbContextOptionsBuilder optionsBuilder)
    //    => optionsBuilder.UseNpgsql("Host=localhost;Database=LibraryDB;Username=postgres;Password=.");

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Author>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("authors_pkey");

            entity.ToTable("authors");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Authorname)
                .HasMaxLength(255)
                .HasColumnName("authorname");
            entity.Property(e => e.CoverImageUrl)
                .HasMaxLength(255)
                .HasColumnName("cover_image_url");
            entity.Property(e => e.Nationality)
                .HasMaxLength(20)
                .HasColumnName("nationality");
            entity.Property(e => e.Profile).HasColumnName("profile");
        });

        modelBuilder.Entity<Book>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("books_pkey");

            entity.ToTable("books");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.CategoryId).HasColumnName("category_id");
            entity.Property(e => e.CreatedAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp without time zone")
                .HasColumnName("created_at");
            entity.Property(e => e.Edition)
                .HasMaxLength(100)
                .HasColumnName("edition");
            entity.Property(e => e.Isbn)
                .HasMaxLength(100)
                .HasColumnName("isbn");
            entity.Property(e => e.Languages)
                .HasMaxLength(50)
                .HasColumnName("languages");
            entity.Property(e => e.PublisherId).HasColumnName("publisher_id");
            entity.Property(e => e.Synopsis).HasColumnName("synopsis");
            entity.Property(e => e.Title)
                .HasMaxLength(255)
                .HasColumnName("title");
            entity.Property(e => e.TotalStock)
                .HasDefaultValue(0)
                .HasColumnName("total_stock");

            entity.Property(e => e.AvailableStock)
                .HasDefaultValue(0)
                .HasColumnName("available_stock");

            entity.Property(e => e.IsLocked)
                .HasDefaultValue(false)
                .HasColumnName("is_locked");

            entity.Property(e => e.IsEditorPick)
                .HasDefaultValue(false)
                .HasColumnName("is_editor_pick");

            entity.Property(e => e.EditorPickUntil)
                .HasColumnType("timestamp without time zone")
                .HasColumnName("editor_pick_until");

            entity.HasIndex(e => new { e.IsEditorPick, e.EditorPickUntil })
                .HasDatabaseName("ix_books_editor_pick")
                .HasFilter("is_editor_pick = TRUE");

            entity.Property(e => e.AverageRating)
                .HasDefaultValue(0m)
                .HasColumnType("decimal(3,2)")
                .HasColumnName("average_rating");

            entity.Property(e => e.ReviewCount)
                .HasDefaultValue(0)
                .HasColumnName("review_count");

            entity.HasOne(d => d.Category).WithMany(p => p.Books)
                .HasForeignKey(d => d.CategoryId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("fk_book_category");

            entity.HasOne(d => d.Publisher).WithMany(p => p.Books)
                .HasForeignKey(d => d.PublisherId)
                .HasConstraintName("fk_book_publisher");

            entity.HasMany(d => d.Authors).WithMany(p => p.Books)
                .UsingEntity<Dictionary<string, object>>(
                    "BookAuthor",
                    r => r.HasOne<Author>().WithMany()
                        .HasForeignKey("AuthorId")
                        .HasConstraintName("fk_ba_author"),
                    l => l.HasOne<Book>().WithMany()
                        .HasForeignKey("BookId")
                        .HasConstraintName("fk_ba_book"),
                    j =>
                    {
                        j.HasKey("BookId", "AuthorId").HasName("book_authors_pkey");
                        j.ToTable("book_authors");
                        j.IndexerProperty<int>("BookId").HasColumnName("book_id");
                        j.IndexerProperty<int>("AuthorId").HasColumnName("author_id");
                    });

            entity.HasMany(d => d.Genres).WithMany(p => p.Books)
                .UsingEntity<Dictionary<string, object>>(
                    "BookGenre",
                    r => r.HasOne<Genre>().WithMany()
                        .HasForeignKey("GenreId")
                        .HasConstraintName("fk_bg_genre"),
                    l => l.HasOne<Book>().WithMany()
                        .HasForeignKey("BookId")
                        .HasConstraintName("fk_bg_book"),
                    j =>
                    {
                        j.HasKey("BookId", "GenreId").HasName("book_genres_pkey");
                        j.ToTable("book_genres");
                        j.IndexerProperty<int>("BookId").HasColumnName("book_id");
                        j.IndexerProperty<int>("GenreId").HasColumnName("genre_id");
                    });
        });

        modelBuilder.Entity<BookImage>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("book_images_pkey");

            entity.ToTable("book_images");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.BookId).HasColumnName("book_id");
            entity.Property(e => e.CreatedAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp without time zone")
                .HasColumnName("created_at");
            entity.Property(e => e.ImageUrl)
                .HasMaxLength(500)
                .HasColumnName("image_url");
            entity.Property(e => e.IsPrimary)
                .HasDefaultValue(false)
                .HasColumnName("is_primary");

            entity.HasOne(d => d.Book).WithMany(p => p.BookImages)
                .HasForeignKey(d => d.BookId)
                .HasConstraintName("fk_book_images");
        });

        modelBuilder.Entity<Category>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("categories_pkey");

            entity.ToTable("categories");

            entity.HasIndex(e => e.Slug, "categories_slug_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Name)
                .HasMaxLength(50)
                .HasColumnName("name");
            entity.Property(e => e.Slug)
                .HasMaxLength(50)
                .HasColumnName("slug");
        });

        modelBuilder.Entity<Genre>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("genres_pkey");

            entity.ToTable("genres");

            entity.HasIndex(e => e.Slug, "genres_slug_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Name)
                .HasMaxLength(50)
                .HasColumnName("name");
            entity.Property(e => e.Slug)
                .HasMaxLength(100)
                .HasColumnName("slug");
        });

        modelBuilder.Entity<Publisher>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("publishers_pkey");

            entity.ToTable("publishers");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Name)
                .HasMaxLength(100)
                .HasColumnName("name");
        });

        modelBuilder.Entity<User>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("users_pkey");

            entity.ToTable("users");

            // Memastikan email unik
            entity.HasIndex(e => e.Email, "users_email_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");

            entity.Property(e => e.FullName)
                .HasMaxLength(100)
                .HasColumnName("full_name");

            entity.Property(e => e.Email)
                .HasMaxLength(100)
                .HasColumnName("email");

            entity.Property(e => e.PasswordHash)
                .HasMaxLength(255)
                .HasColumnName("password_hash");

            entity.Property(e => e.Role)
                .HasMaxLength(20)
                .HasDefaultValueSql("'Member'::character varying")
                .HasColumnName("role");

            entity.Property(e => e.CreatedAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp without time zone")
                .HasColumnName("created_at");

            entity.Property(e => e.Status)
                .HasMaxLength(20)
                .HasDefaultValueSql("'Active'::character varying")
                .HasColumnName("status");

            entity.Property(e => e.PhoneNumber)
                .HasMaxLength(20)
                .HasColumnName("phone_number");

            entity.Property(e => e.PenaltyUntil)
                .HasColumnType("timestamp with time zone")
                .HasColumnName("penalty_until");

            entity.Property(e => e.IsPrivileged)
                .HasDefaultValue(false)
                .HasColumnName("is_privileged");
        });

        modelBuilder.Entity<Loan>(entity =>
        {
            // Nama tabel dan Primary Key
            entity.HasKey(e => e.Id).HasName("loans_pkey");
            entity.ToTable("loans");

            // Mapping nama kolom agar sesuai dengan PostgreSQL (snake_case)
            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.UserId).HasColumnName("user_id");
            entity.Property(e => e.BookId).HasColumnName("book_id");

            entity.Property(e => e.BorrowDate)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp with time zone")
                .HasColumnName("borrow_date");

            entity.Property(e => e.DueDate)
                .HasColumnType("timestamp with time zone")
                .HasColumnName("due_date");

            entity.Property(e => e.ReturnDate)
                .HasColumnType("timestamp with time zone")
                .HasColumnName("return_date");

            entity.Property(e => e.Status)
                .HasMaxLength(50)
                .HasDefaultValueSql("'Active'::character varying")
                .HasColumnName("status");

            entity.Property(e => e.ExtensionCount)
                .HasDefaultValue(0)
                .HasColumnName("extension_count");

            entity.Property(e => e.ReminderSent)
                .HasDefaultValue(false)
                .HasColumnName("reminder_sent");

            entity.Property(e => e.PostponedUntil)
                .HasColumnName("postponed_until");

            entity.Property(e => e.PostponedReason)
                .HasMaxLength(500)
                .HasColumnName("postponed_reason");

            // Relasi User -> Loan (1 to Many)
            entity.HasOne(d => d.User)
                .WithMany(p => p.Loans)
                .HasForeignKey(d => d.UserId)
                .OnDelete(DeleteBehavior.Cascade)
                .HasConstraintName("fk_loan_user");

            // Relasi Book -> Loan (1 to Many)
            entity.HasOne(d => d.Book)
                .WithMany(p => p.Loans)
                .HasForeignKey(d => d.BookId)
                .OnDelete(DeleteBehavior.Restrict)
                .HasConstraintName("fk_loan_book");
        });

        modelBuilder.Entity<Favorite>(entity =>
        {
            // Nama tabel dan Primary Key
            entity.HasKey(e => e.Id).HasName("favorites_pkey");
            entity.ToTable("favorites");

            // Mapping nama kolom agar sesuai dengan PostgreSQL (snake_case)
            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.UserId).HasColumnName("user_id");
            entity.Property(e => e.BookId).HasColumnName("book_id");

            entity.Property(e => e.CreatedAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp with time zone") // Sesuaikan dengan DB script Anda
                .HasColumnName("created_at");

            // Relasi User -> Favorite
            entity.HasOne(d => d.User)
                .WithMany() // Kosongkan jika model User tidak memiliki List<Favorite>
                .HasForeignKey(d => d.UserId)
                .OnDelete(DeleteBehavior.Cascade)
                .HasConstraintName("favorites_user_id_fkey");

            // Relasi Book -> Favorite
            entity.HasOne(d => d.Book)
                .WithMany() // Kosongkan jika model Book tidak memiliki List<Favorite>
                .HasForeignKey(d => d.BookId)
                .OnDelete(DeleteBehavior.Cascade)
                .HasConstraintName("favorites_book_id_fkey");
        });

        modelBuilder.Entity<Review>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("reviews_pkey");
            entity.ToTable("reviews");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.UserId).HasColumnName("user_id");
            entity.Property(e => e.BookId).HasColumnName("book_id");
            entity.Property(e => e.Rating).HasColumnName("rating");
            entity.Property(e => e.Comment).HasMaxLength(500).HasColumnName("comment");
            entity.Property(e => e.CreatedAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp with time zone")
                .HasColumnName("created_at");
            entity.Property(e => e.UpdatedAt)
                .HasColumnType("timestamp with time zone")
                .HasColumnName("updated_at");
            entity.Property(e => e.IsDeleted)
                .HasDefaultValue(false)
                .HasColumnName("is_deleted");
            entity.Property(e => e.DeletedByUserId).HasColumnName("deleted_by_user_id");

            entity.HasIndex(e => new { e.UserId, e.BookId })
                .IsUnique()
                .HasDatabaseName("reviews_user_book_unique");

            entity.HasOne(d => d.User)
                .WithMany()
                .HasForeignKey(d => d.UserId)
                .OnDelete(DeleteBehavior.Cascade)
                .HasConstraintName("fk_review_user");

            entity.HasOne(d => d.Book)
                .WithMany(b => b.Reviews)
                .HasForeignKey(d => d.BookId)
                .OnDelete(DeleteBehavior.Cascade)
                .HasConstraintName("fk_review_book");
        });

        modelBuilder.Entity<ReviewReply>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("review_replies_pkey");
            entity.ToTable("review_replies");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.ReviewId).HasColumnName("review_id");
            entity.Property(e => e.UserId).HasColumnName("user_id");
            entity.Property(e => e.Content).HasMaxLength(500).HasColumnName("content");
            entity.Property(e => e.CreatedAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp with time zone")
                .HasColumnName("created_at");
            entity.Property(e => e.UpdatedAt)
                .HasColumnType("timestamp with time zone")
                .HasColumnName("updated_at");
            entity.Property(e => e.IsDeleted)
                .HasDefaultValue(false)
                .HasColumnName("is_deleted");
            entity.Property(e => e.DeletedByUserId).HasColumnName("deleted_by_user_id");

            entity.HasIndex(e => e.ReviewId).HasDatabaseName("idx_review_replies_review_id");

            entity.HasOne(d => d.Review)
                .WithMany(r => r.Replies)
                .HasForeignKey(d => d.ReviewId)
                .OnDelete(DeleteBehavior.Cascade)
                .HasConstraintName("fk_reply_review");

            entity.HasOne(d => d.User)
                .WithMany()
                .HasForeignKey(d => d.UserId)
                .OnDelete(DeleteBehavior.Cascade)
                .HasConstraintName("fk_reply_user");
        });

        modelBuilder.Entity<ReviewLike>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("review_likes_pkey");
            entity.ToTable("review_likes");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.TargetType).HasMaxLength(20).HasColumnName("target_type");
            entity.Property(e => e.TargetId).HasColumnName("target_id");
            entity.Property(e => e.UserId).HasColumnName("user_id");
            entity.Property(e => e.CreatedAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp with time zone")
                .HasColumnName("created_at");

            entity.HasIndex(e => new { e.TargetType, e.TargetId, e.UserId })
                .IsUnique()
                .HasDatabaseName("review_likes_unique");

            entity.HasIndex(e => new { e.TargetType, e.TargetId })
                .HasDatabaseName("idx_review_likes_target");

            entity.HasOne(d => d.User)
                .WithMany()
                .HasForeignKey(d => d.UserId)
                .OnDelete(DeleteBehavior.Cascade)
                .HasConstraintName("fk_like_user");
        });

        modelBuilder.Entity<ReviewReport>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("review_reports_pkey");
            entity.ToTable("review_reports");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.TargetType).HasMaxLength(20).HasColumnName("target_type");
            entity.Property(e => e.TargetId).HasColumnName("target_id");
            entity.Property(e => e.ReporterUserId).HasColumnName("reporter_user_id");
            entity.Property(e => e.Reason).HasMaxLength(30).HasColumnName("reason");
            entity.Property(e => e.CustomReason).HasMaxLength(500).HasColumnName("custom_reason");
            entity.Property(e => e.Status)
                .HasMaxLength(20)
                .HasDefaultValue("Pending")
                .HasColumnName("status");
            entity.Property(e => e.CreatedAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp with time zone")
                .HasColumnName("created_at");
            entity.Property(e => e.ResolvedAt)
                .HasColumnType("timestamp with time zone")
                .HasColumnName("resolved_at");
            entity.Property(e => e.ResolvedByUserId).HasColumnName("resolved_by_user_id");

            entity.HasIndex(e => new { e.TargetType, e.TargetId, e.ReporterUserId })
                .IsUnique()
                .HasDatabaseName("review_reports_unique");

            entity.HasIndex(e => e.Status).HasDatabaseName("idx_review_reports_status");

            entity.HasOne(d => d.Reporter)
                .WithMany()
                .HasForeignKey(d => d.ReporterUserId)
                .OnDelete(DeleteBehavior.Cascade)
                .HasConstraintName("fk_report_reporter");
        });

        modelBuilder.Entity<Fine>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("fines_pkey");
            entity.ToTable("fines");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.LoanId).HasColumnName("loan_id");
            entity.Property(e => e.UserId).HasColumnName("user_id");
            entity.Property(e => e.Amount)
                .HasColumnType("numeric(10,2)")
                .HasColumnName("amount");
            entity.Property(e => e.Status)
                .HasMaxLength(20)
                .HasDefaultValue("Unpaid")
                .HasColumnName("status");
            entity.Property(e => e.CreatedAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp with time zone")
                .HasColumnName("created_at");
            entity.Property(e => e.PaidAt)
                .HasColumnType("timestamp with time zone")
                .HasColumnName("paid_at");

            entity.HasIndex(e => e.LoanId)
                .IsUnique()
                .HasDatabaseName("fines_loan_id_unique");

            entity.HasOne(d => d.Loan)
                .WithOne(l => l.Fine)
                .HasForeignKey<Fine>(d => d.LoanId)
                .OnDelete(DeleteBehavior.Cascade)
                .HasConstraintName("fk_fine_loan");

            entity.HasOne(d => d.User)
                .WithMany()
                .HasForeignKey(d => d.UserId)
                .OnDelete(DeleteBehavior.Cascade)
                .HasConstraintName("fk_fine_user");
        });

        modelBuilder.Entity<HelpTicket>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("help_tickets_pkey");
            entity.ToTable("help_tickets");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.UserId).HasColumnName("user_id");
            entity.Property(e => e.Subject).HasMaxLength(200).HasColumnName("subject");
            entity.Property(e => e.Status).HasMaxLength(20).HasDefaultValue("Open").HasColumnName("status");
            entity.Property(e => e.AssignedAdminId).HasColumnName("assigned_admin_id");
            entity.Property(e => e.CreatedAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp with time zone")
                .HasColumnName("created_at");
            entity.Property(e => e.UpdatedAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp with time zone")
                .HasColumnName("updated_at");

            entity.Property(e => e.CustomerReadAt)
                .HasColumnType("timestamp with time zone")
                .HasColumnName("customer_read_at");

            entity.HasOne(d => d.User)
                .WithMany()
                .HasForeignKey(d => d.UserId)
                .OnDelete(DeleteBehavior.Cascade)
                .HasConstraintName("fk_help_ticket_user");

            entity.HasOne(d => d.AssignedAdmin)
                .WithMany()
                .HasForeignKey(d => d.AssignedAdminId)
                .OnDelete(DeleteBehavior.SetNull)
                .HasConstraintName("fk_help_ticket_admin");
        });

        modelBuilder.Entity<TicketMessage>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("ticket_messages_pkey");
            entity.ToTable("ticket_messages");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.HelpTicketId).HasColumnName("help_ticket_id");
            entity.Property(e => e.SenderId).HasColumnName("sender_id");
            entity.Property(e => e.SenderRole).HasMaxLength(20).HasColumnName("sender_role");
            entity.Property(e => e.Message).HasColumnName("message");
            entity.Property(e => e.CreatedAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp with time zone")
                .HasColumnName("created_at");

            entity.HasOne(d => d.HelpTicket)
                .WithMany(t => t.Messages)
                .HasForeignKey(d => d.HelpTicketId)
                .OnDelete(DeleteBehavior.Cascade)
                .HasConstraintName("fk_ticket_message_ticket");

            entity.HasOne(d => d.Sender)
                .WithMany()
                .HasForeignKey(d => d.SenderId)
                .OnDelete(DeleteBehavior.Cascade)
                .HasConstraintName("fk_ticket_message_sender");
        });

        modelBuilder.Entity<LoanExtensionRequest>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("loan_extension_requests_pkey");
            entity.ToTable("loan_extension_requests");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.LoanId).HasColumnName("loan_id");
            entity.Property(e => e.PhotoUrl).HasMaxLength(500).HasColumnName("photo_url");
            entity.Property(e => e.Status)
                .HasMaxLength(20)
                .HasDefaultValue("Pending")
                .HasColumnName("status");
            entity.Property(e => e.RejectionReason)
                .HasMaxLength(500)
                .HasColumnName("rejection_reason");
            entity.Property(e => e.CreatedAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp with time zone")
                .HasColumnName("created_at");
            entity.Property(e => e.ReviewedAt)
                .HasColumnType("timestamp with time zone")
                .HasColumnName("reviewed_at");

            entity.HasOne(d => d.Loan)
                .WithMany(l => l.ExtensionRequests)
                .HasForeignKey(d => d.LoanId)
                .OnDelete(DeleteBehavior.Cascade)
                .HasConstraintName("fk_extension_loan");
        });

        modelBuilder.Entity<BookQueue>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("book_queue_pkey");
            entity.ToTable("book_queue");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.BookId).HasColumnName("book_id");
            entity.Property(e => e.UserId).HasColumnName("user_id");
            entity.Property(e => e.Status)
                .HasMaxLength(20)
                .HasDefaultValue("Waiting")
                .HasColumnName("status");
            entity.Property(e => e.CreatedAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp with time zone")
                .HasColumnName("created_at");
            entity.Property(e => e.ExpiresAt)
                .HasColumnType("timestamp with time zone")
                .HasColumnName("expires_at");
            entity.Property(e => e.ConvertedAt)
                .HasColumnType("timestamp with time zone")
                .HasColumnName("converted_at");

            entity.Property(e => e.IsPriority)
                .HasDefaultValue(false)
                .HasColumnName("is_priority");

            entity.HasOne(d => d.Book)
                .WithMany()
                .HasForeignKey(d => d.BookId)
                .OnDelete(DeleteBehavior.Cascade)
                .HasConstraintName("fk_book_queue_book");

            entity.HasOne(d => d.User)
                .WithMany()
                .HasForeignKey(d => d.UserId)
                .OnDelete(DeleteBehavior.Cascade)
                .HasConstraintName("fk_book_queue_user");

            entity.HasIndex(e => new { e.BookId, e.Status })
                .HasDatabaseName("idx_book_queue_book_status");
        });

        modelBuilder.Entity<Notification>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("notifications_pkey");

            entity.ToTable("notifications");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.UserId).HasColumnName("user_id");
            entity.Property(e => e.Type).HasMaxLength(50).HasColumnName("type");
            entity.Property(e => e.Title).HasMaxLength(200).HasColumnName("title");
            entity.Property(e => e.Body).HasColumnName("body");
            entity.Property(e => e.LinkUrl).HasMaxLength(500).HasColumnName("link_url");
            entity.Property(e => e.IsRead).HasColumnName("is_read").HasDefaultValue(false);
            entity.Property(e => e.ReadAt).HasColumnName("read_at");
            entity.Property(e => e.CreatedAt).HasColumnName("created_at").HasDefaultValueSql("now()");

            entity.HasOne(e => e.User)
                  .WithMany()
                  .HasForeignKey(e => e.UserId)
                  .OnDelete(DeleteBehavior.Cascade);

            entity.HasIndex(e => new { e.UserId, e.IsRead, e.CreatedAt })
                  .HasDatabaseName("ix_notifications_user_unread_created");

            entity.HasIndex(e => new { e.UserId, e.CreatedAt })
                  .HasDatabaseName("ix_notifications_user_created");
        });

        modelBuilder.Entity<LoanReminder>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("loan_reminders_pkey");

            entity.ToTable("loan_reminders");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.LoanId).HasColumnName("loan_id");
            entity.Property(e => e.Type).HasMaxLength(20).HasColumnName("type");
            entity.Property(e => e.DueDateSnapshot).HasColumnName("due_date_snapshot");
            entity.Property(e => e.SentAt).HasColumnName("sent_at").HasDefaultValueSql("now()");

            entity.HasOne(e => e.Loan)
                  .WithMany()
                  .HasForeignKey(e => e.LoanId)
                  .OnDelete(DeleteBehavior.Cascade);

            entity.HasIndex(e => new { e.LoanId, e.Type, e.DueDateSnapshot })
                  .IsUnique()
                  .HasDatabaseName("ux_loan_reminders_loan_type_snapshot");

            entity.HasIndex(e => new { e.LoanId, e.Type })
                  .HasDatabaseName("ix_loan_reminders_loan_type");
        });

        OnModelCreatingPartial(modelBuilder);
    }

    partial void OnModelCreatingPartial(ModelBuilder modelBuilder);
}
