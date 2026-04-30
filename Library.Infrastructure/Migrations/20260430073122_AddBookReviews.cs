using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace Library.Infrastructure.Migrations
{
    public partial class AddBookReviews : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // 1. UPDATE KOLOM LAMA
            migrationBuilder.AlterColumn<string>(
                name: "languages",
                table: "books",
                type: "character varying(50)",
                maxLength: 50,
                nullable: true,
                oldClrType: typeof(string),
                oldType: "character varying(20)",
                oldMaxLength: 20,
                oldNullable: true);

            migrationBuilder.AlterColumn<string>(
                name: "isbn",
                table: "books",
                type: "character varying(100)",
                maxLength: 100,
                nullable: true,
                oldClrType: typeof(string),
                oldType: "character varying(20)",
                oldMaxLength: 20,
                oldNullable: true);

            // 2. TAMBAH KOLOM BARU UNTUK RATING
            migrationBuilder.AddColumn<decimal>(
                name: "average_rating",
                table: "books",
                type: "numeric(3,2)",
                nullable: false,
                defaultValue: 0m);

            migrationBuilder.AddColumn<int>(
                name: "review_count",
                table: "books",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            // 3. BUAT TABEL REVIEWS BARU
            migrationBuilder.CreateTable(
                name: "reviews",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    user_id = table.Column<int>(type: "integer", nullable: false),
                    book_id = table.Column<int>(type: "integer", nullable: false),
                    rating = table.Column<int>(type: "integer", nullable: false),
                    comment = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false, defaultValueSql: "CURRENT_TIMESTAMP")
                },
                constraints: table =>
                {
                    table.PrimaryKey("reviews_pkey", x => x.id);
                    table.ForeignKey(
                        name: "fk_review_book",
                        column: x => x.book_id,
                        principalTable: "books",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_review_user",
                        column: x => x.user_id,
                        principalTable: "users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            // 4. BUAT INDEX UNTUK REVIEWS
            migrationBuilder.CreateIndex(
                name: "IX_reviews_book_id",
                table: "reviews",
                column: "book_id");

            migrationBuilder.CreateIndex(
                name: "reviews_user_book_unique",
                table: "reviews",
                columns: new[] { "user_id", "book_id" },
                unique: true);
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            // Saya juga sudah memperbaiki method Down ini agar aman.
            // Jika Anda melakukan rollback, sistem hanya akan menghapus reviews dan rating, tanpa merusak tabel lain.
            migrationBuilder.DropTable(name: "reviews");

            migrationBuilder.DropColumn(name: "average_rating", table: "books");

            migrationBuilder.DropColumn(name: "review_count", table: "books");

            migrationBuilder.AlterColumn<string>(
                name: "languages",
                table: "books",
                type: "character varying(20)",
                maxLength: 20,
                nullable: true,
                oldClrType: typeof(string),
                oldType: "character varying(50)",
                oldMaxLength: 50,
                oldNullable: true);

            migrationBuilder.AlterColumn<string>(
                name: "isbn",
                table: "books",
                type: "character varying(20)",
                maxLength: 20,
                nullable: true,
                oldClrType: typeof(string),
                oldType: "character varying(100)",
                oldMaxLength: 100,
                oldNullable: true);
        }
    }
}