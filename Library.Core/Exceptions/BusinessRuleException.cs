namespace Library.Core.Exceptions
{
    // Dilempar oleh layer Repo/Service untuk pelanggaran aturan bisnis
    // yang aman ditampilkan ke user (mis. "Stok habis", "Sudah dipinjam").
    // Controller menerjemahkan ini ke HTTP 400 BadRequest.
    public class BusinessRuleException : Exception
    {
        public BusinessRuleException(string message) : base(message) { }
        public BusinessRuleException(string message, Exception inner) : base(message, inner) { }
    }
}
