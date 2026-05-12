using Library.Infrastructure.Repo.Interfaces;

namespace LibraryManagement.API.Services
{
    public class TicketCleanupService : BackgroundService
    {
        private readonly IServiceScopeFactory _scopeFactory;
        private readonly ILogger<TicketCleanupService> _logger;
        private static readonly TimeSpan RunInterval = TimeSpan.FromHours(24);
        private static readonly TimeSpan StartupDelay = TimeSpan.FromMinutes(2);

        public TicketCleanupService(IServiceScopeFactory scopeFactory, ILogger<TicketCleanupService> logger)
        {
            _scopeFactory = scopeFactory;
            _logger = logger;
        }

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            // Beri waktu aplikasi selesai startup sebelum cleanup pertama
            await Task.Delay(StartupDelay, stoppingToken);

            while (!stoppingToken.IsCancellationRequested)
            {
                await RunCleanup();
                await Task.Delay(RunInterval, stoppingToken);
            }
        }

        private async Task RunCleanup()
        {
            try
            {
                using var scope = _scopeFactory.CreateScope();
                var repo = scope.ServiceProvider.GetRequiredService<IHelpTicketRepo>();

                var cutoff = DateTime.UtcNow.AddMonths(-6);
                var deleted = await repo.DeleteExpiredTicketsAsync(cutoff);

                if (deleted > 0)
                    _logger.LogInformation(
                        "TicketCleanup: {Count} tiket kadaluarsa (ditutup sebelum {Cutoff:yyyy-MM-dd}) berhasil dihapus.",
                        deleted, cutoff);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "TicketCleanup: gagal menjalankan pembersihan tiket kadaluarsa.");
            }
        }
    }
}
