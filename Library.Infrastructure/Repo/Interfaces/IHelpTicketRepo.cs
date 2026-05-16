using Library.Infrastructure.Models;

namespace Library.Infrastructure.Repo.Interfaces
{
    public interface IHelpTicketRepo
    {
        Task<HelpTicket?> GetActiveTicketByUserAsync(int userId);
        Task<List<HelpTicket>> GetTicketsByUserAsync(int userId);
        Task<HelpTicket> CreateTicketAsync(int userId, string subject, string firstMessage);

        Task<HelpTicket?> GetTicketByIdAsync(int ticketId);
        Task<List<TicketMessage>> GetMessagesByTicketIdAsync(int ticketId);
        Task<List<TicketMessage>> GetNewMessagesByTicketIdAsync(int ticketId, DateTime since);
        Task<TicketMessage> SendMessageAsync(int ticketId, int senderId, string senderRole, string message);

        Task<List<HelpTicket>> GetAllTicketsAsync();
        Task<int> GetUnreadCountAsync(int adminId);
        Task<int> GetCustomerUnreadCountAsync(int userId);
        Task MarkCustomerReadAsync(int userId);
        Task CloseTicketAsync(int ticketId);
        Task AssignAdminAsync(int ticketId, int adminId);
        Task<int> DeleteExpiredTicketsAsync(DateTime cutoff);
    }
}
