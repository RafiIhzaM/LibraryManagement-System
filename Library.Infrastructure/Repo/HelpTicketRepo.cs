using Library.Infrastructure.Models;
using Library.Infrastructure.Repo.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace Library.Infrastructure.Repo
{
    public class HelpTicketRepo : IHelpTicketRepo
    {
        private readonly LibraryDbContext _context;

        public HelpTicketRepo(LibraryDbContext context) => _context = context;

        public async Task<HelpTicket?> GetActiveTicketByUserAsync(int userId)
        {
            return await _context.HelpTickets
                .AsNoTracking()
                .Include(t => t.AssignedAdmin)
                .FirstOrDefaultAsync(t => t.UserId == userId &&
                    (t.Status == "Open" || t.Status == "Replied"));
        }

        public async Task<List<HelpTicket>> GetTicketsByUserAsync(int userId)
        {
            return await _context.HelpTickets
                .AsNoTracking()
                .Include(t => t.AssignedAdmin)
                .Where(t => t.UserId == userId)
                .OrderByDescending(t => t.UpdatedAt)
                .ToListAsync();
        }

        public async Task<HelpTicket> CreateTicketAsync(int userId, string subject, string firstMessage)
        {
            var ticket = new HelpTicket
            {
                UserId = userId,
                Subject = subject,
                Status = "Open",
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };

            _context.HelpTickets.Add(ticket);
            await _context.SaveChangesAsync();

            _context.TicketMessages.Add(new TicketMessage
            {
                HelpTicketId = ticket.Id,
                SenderId = userId,
                SenderRole = "Customer",
                Message = firstMessage,
                CreatedAt = DateTime.UtcNow
            });

            await _context.SaveChangesAsync();
            return ticket;
        }

        public async Task<HelpTicket?> GetTicketByIdAsync(int ticketId)
        {
            return await _context.HelpTickets
                .AsNoTracking()
                .Include(t => t.User)
                .Include(t => t.AssignedAdmin)
                .FirstOrDefaultAsync(t => t.Id == ticketId);
        }

        public async Task<List<TicketMessage>> GetMessagesByTicketIdAsync(int ticketId)
        {
            return await _context.TicketMessages
                .AsNoTracking()
                .Include(m => m.Sender)
                .Where(m => m.HelpTicketId == ticketId)
                .OrderBy(m => m.CreatedAt)
                .ToListAsync();
        }

        public async Task<List<TicketMessage>> GetNewMessagesByTicketIdAsync(int ticketId, DateTime since)
        {
            return await _context.TicketMessages
                .AsNoTracking()
                .Include(m => m.Sender)
                .Where(m => m.HelpTicketId == ticketId && m.CreatedAt > since)
                .OrderBy(m => m.CreatedAt)
                .ToListAsync();
        }

        public async Task<TicketMessage> SendMessageAsync(int ticketId, int senderId, string senderRole, string message)
        {
            var msg = new TicketMessage
            {
                HelpTicketId = ticketId,
                SenderId = senderId,
                SenderRole = senderRole,
                Message = message,
                CreatedAt = DateTime.UtcNow
            };
            _context.TicketMessages.Add(msg);

            var ticket = await _context.HelpTickets.FindAsync(ticketId);
            if (ticket != null)
            {
                ticket.UpdatedAt = DateTime.UtcNow;
                if (senderRole == "Admin")
                    ticket.Status = "Replied";
                else if (senderRole == "Customer" && ticket.Status == "Replied")
                    ticket.Status = "Open";
            }

            await _context.SaveChangesAsync();
            await _context.Entry(msg).Reference(m => m.Sender).LoadAsync();
            return msg;
        }

        public async Task<List<HelpTicket>> GetAllTicketsAsync()
        {
            return await _context.HelpTickets
                .AsNoTracking()
                .Include(t => t.User)
                .Include(t => t.AssignedAdmin)
                .OrderByDescending(t => t.UpdatedAt)
                .ToListAsync();
        }

        public async Task<int> GetUnreadCountAsync()
        {
            return await _context.HelpTickets.CountAsync(t => t.Status == "Open");
        }

        public async Task<int> GetCustomerUnreadCountAsync(int userId)
        {
            return await _context.HelpTickets.CountAsync(t => t.UserId == userId && t.Status == "Replied");
        }

        public async Task CloseTicketAsync(int ticketId)
        {
            var ticket = await _context.HelpTickets.FindAsync(ticketId);
            if (ticket == null) return;
            ticket.Status = "Closed";
            ticket.UpdatedAt = DateTime.UtcNow;
            await _context.SaveChangesAsync();
        }

        public async Task AssignAdminAsync(int ticketId, int adminId)
        {
            var ticket = await _context.HelpTickets.FindAsync(ticketId);
            if (ticket == null || ticket.AssignedAdminId != null) return;
            ticket.AssignedAdminId = adminId;
            ticket.UpdatedAt = DateTime.UtcNow;
            await _context.SaveChangesAsync();
        }

        public async Task<int> DeleteExpiredTicketsAsync(DateTime cutoff)
        {
            var expired = await _context.HelpTickets
                .Where(t => t.Status == "Closed" && t.UpdatedAt < cutoff)
                .ToListAsync();

            if (expired.Count == 0) return 0;

            _context.HelpTickets.RemoveRange(expired);
            await _context.SaveChangesAsync();
            return expired.Count;
        }
    }
}
