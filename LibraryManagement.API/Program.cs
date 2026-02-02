using Library.Infrastructure.Models;
using Library.Infrastructure.Repo;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

// Add services to the container.
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowNextJs",
        policy =>
        {
            policy.WithOrigins("http://localhost:3000") // URL Frontend Next.js nanti
                  .AllowAnyHeader()
                  .AllowAnyMethod();
        });
});

builder.Services.AddControllers();
// Learn more about configuring Swagger/OpenAPI at https://aka.ms/aspnetcore/swashbuckle
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();
builder.Services.AddDbContext<LibraryDbContext>(options =>
    options.UseNpgsql(builder.Configuration.GetConnectionString("LibraryConnection")));

builder.Services.AddScoped<CategoriesRepo>();
builder.Services.AddScoped<PublisherRepo>();
builder.Services.AddScoped<BookRepo>();
builder.Services.AddScoped<AuthorRepo>();
builder.Services.AddScoped<GenreRepo>();

var app = builder.Build();

app.UseCors("AllowNextJs");

//folder wwwroot bisa diakses publik
app.UseStaticFiles();

//Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
app.UseSwaggerUI();
}

//app.UseHttpsRedirection();

app.UseAuthorization();

app.MapControllers();

app.Run();
