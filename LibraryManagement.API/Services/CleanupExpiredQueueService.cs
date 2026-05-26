using Library.Infrastructure.Repositories;

namespace LibraryManagement.API.Services
{
    /// <summary>
    /// Menjalankan dua tugas latar belakang untuk siklus Pending:
    /// 1. Auto-cancel Pending loan yang sudah > 7 hari tidak diambil (+ apply penalti + proses antrian)
    /// 2. Kirim email reminder H-2 sebelum Pending hangus
    /// </summary>
    public class PendingLoanLifecycleService : BackgroundService
    {
        private readonly IServiceProvider _services;
        private readonly ILogger<PendingLoanLifecycleService> _logger;
        private readonly TimeSpan _interval = TimeSpan.FromHours(1);

        public PendingLoanLifecycleService(IServiceProvider services, ILogger<PendingLoanLifecycleService> logger)
        {
            _services = services;
            _logger = logger;
        }

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            while (!stoppingToken.IsCancellationRequested)
            {
                try
                {
                    await RunAsync();
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Error dalam PendingLoanLifecycleService.");
                }
                await Task.Delay(_interval, stoppingToken);
            }
        }

        private async Task RunAsync()
        {
            using var scope = _services.CreateScope();
            var loanRepo = scope.ServiceProvider.GetRequiredService<ILoanRepo>();

            var cancelled = await loanRepo.AutoCancelExpiredPendingLoansAsync();
            if (cancelled > 0)
                _logger.LogInformation("Auto-cancel {Count} Pending loan yang kedaluwarsa.", cancelled);

            var reminded = await loanRepo.SendPendingReminderEmailsAsync();
            if (reminded > 0)
                _logger.LogInformation("Terkirim {Count} email reminder H-2.", reminded);

            var resumed = await loanRepo.AutoExpirePostponedLoansAsync();
            if (resumed > 0)
                _logger.LogInformation("Auto-resume {Count} Postponed loan ke Pending.", resumed);

            var h3 = await loanRepo.SendDueReminderH3Async();
            if (h3 > 0)
                _logger.LogInformation("Dikirim {Count} reminder H-3.", h3);

            var h1 = await loanRepo.SendDueReminderH1Async();
            if (h1 > 0)
                _logger.LogInformation("Dikirim {Count} reminder H-1.", h1);

            var od = await loanRepo.SendOverdueRemindersAsync();
            if (od > 0)
                _logger.LogInformation("Dikirim {Count} reminder Overdue.", od);
        }
    }
}
