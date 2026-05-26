using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Library.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddEditorPickFields : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTime>(
                name: "editor_pick_until",
                table: "books",
                type: "timestamp without time zone",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "is_editor_pick",
                table: "books",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.CreateIndex(
                name: "ix_books_editor_pick",
                table: "books",
                columns: new[] { "is_editor_pick", "editor_pick_until" },
                filter: "is_editor_pick = TRUE");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "ix_books_editor_pick",
                table: "books");

            migrationBuilder.DropColumn(
                name: "editor_pick_until",
                table: "books");

            migrationBuilder.DropColumn(
                name: "is_editor_pick",
                table: "books");
        }
    }
}
