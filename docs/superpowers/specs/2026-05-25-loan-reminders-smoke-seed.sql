-- ============================================================
-- SMOKE TEST SEED: Loan Due-Date Reminders (Task 18)
-- ============================================================
-- Tujuan: Membuat 4 skenario Active loan untuk memverifikasi
-- SendDueReminderH3Async / H1 / Overdue + cap 14 hari.
--
-- Cara pakai:
--   1. Edit variabel di blok "PARAMETERS" di bawah:
--        - target user_id (harus is_privileged = false)
--        - 4 book_id yang available_stock > 0 (atau lewati cek stok manual)
--   2. Bersihkan tabel reminder sebelumnya (opsional, tapi disarankan)
--   3. Jalankan file ini di psql/pgAdmin
--   4. Restart API (dengan _interval = 15s sementara) lalu cek tabel
--      loan_reminders + notifications
-- ============================================================

-- ---------- PRECHECK ----------
-- Lihat kandidat user non-privileged
SELECT id, full_name, email, is_privileged
FROM users
WHERE is_privileged = false
ORDER BY id
LIMIT 10;

-- Lihat kandidat book yang stoknya cukup
SELECT id, title, available_stock, total_stock
FROM books
WHERE available_stock > 0
ORDER BY id
LIMIT 10;

-- ---------- CLEANUP (opsional) ----------
-- Hapus reminder & notifikasi lama supaya log baru bersih
TRUNCATE TABLE loan_reminders RESTART IDENTITY;
DELETE FROM notifications WHERE type IN ('LoanReminderH3', 'LoanReminderH1', 'LoanOverdue');

-- ============================================================
-- PARAMETERS — GANTI 4 ANGKA DI BAWAH SEBELUM EKSEKUSI
-- ============================================================
-- Cara termudah: pakai DO block dengan variabel.
DO $$
DECLARE
    v_user_id    INT := 1;   -- TODO: ganti ke user_id non-privileged
    v_book_id_1  INT := 1;   -- skenario H-3
    v_book_id_2  INT := 2;   -- skenario H-1
    v_book_id_3  INT := 3;   -- skenario Overdue 3 hari
    v_book_id_4  INT := 4;   -- skenario Overdue 20 hari (di luar cap)
    v_loan_id_1  INT;
    v_loan_id_2  INT;
    v_loan_id_3  INT;
    v_loan_id_4  INT;
BEGIN
    -- Skenario 1: H-3 (DueDate = NOW + 2 hari → masuk window 0..3 hari)
    INSERT INTO loans (user_id, book_id, borrow_date, due_date, status, extension_count, reminder_sent)
    VALUES (v_user_id, v_book_id_1, NOW() - INTERVAL '5 days', NOW() + INTERVAL '2 days', 'Active', 0, true)
    RETURNING id INTO v_loan_id_1;

    -- Skenario 2: H-1 (DueDate = NOW + 12 jam → masuk window 0..1 hari, juga H-3)
    INSERT INTO loans (user_id, book_id, borrow_date, due_date, status, extension_count, reminder_sent)
    VALUES (v_user_id, v_book_id_2, NOW() - INTERVAL '6 days', NOW() + INTERVAL '12 hours', 'Active', 0, true)
    RETURNING id INTO v_loan_id_2;

    -- Skenario 3: Overdue 3 hari (DueDate = NOW - 3 hari, masih dalam cap 14 hari)
    INSERT INTO loans (user_id, book_id, borrow_date, due_date, status, extension_count, reminder_sent)
    VALUES (v_user_id, v_book_id_3, NOW() - INTERVAL '10 days', NOW() - INTERVAL '3 days', 'Active', 0, true)
    RETURNING id INTO v_loan_id_3;

    -- Skenario 4: Overdue 20 hari (di LUAR cap 14 hari → TIDAK boleh kena reminder)
    INSERT INTO loans (user_id, book_id, borrow_date, due_date, status, extension_count, reminder_sent)
    VALUES (v_user_id, v_book_id_4, NOW() - INTERVAL '27 days', NOW() - INTERVAL '20 days', 'Active', 0, true)
    RETURNING id INTO v_loan_id_4;

    RAISE NOTICE 'Seed selesai. Loan IDs: H3=%, H1=%, Overdue3d=%, Overdue20d=%',
        v_loan_id_1, v_loan_id_2, v_loan_id_3, v_loan_id_4;
END $$;

-- ============================================================
-- VERIFIKASI PRA-JOB — pastikan 4 baris tercipta
-- ============================================================
SELECT id, user_id, book_id, due_date, status
FROM loans
WHERE status = 'Active'
ORDER BY id DESC
LIMIT 4;

-- ============================================================
-- (Setelah job jalan ≥1 cycle) — cek hasil
-- ============================================================
-- Reminder yang terkirim:
--   - Loan H3 → 1 row (H3)
--   - Loan H1 → 2 rows (H3 + H1) karena 12 jam ≤ 1 hari ≤ 3 hari
--   - Loan Overdue 3d → 1 row (Overdue)
--   - Loan Overdue 20d → 0 row (di luar cap)
SELECT lr.id, lr.loan_id, lr.type, lr.due_date_snapshot, lr.sent_at
FROM loan_reminders lr
ORDER BY lr.loan_id, lr.type;

-- Notifikasi user:
SELECT id, user_id, type, title, is_read, created_at
FROM notifications
WHERE type IN ('LoanReminderH3', 'LoanReminderH1', 'LoanOverdue')
ORDER BY id;

-- ============================================================
-- IDEMPOTENCY CHECK
-- ============================================================
-- Setelah job jalan ulang, count harus TETAP sama. Jalankan ulang query di
-- atas dan bandingkan jumlah baris.

-- ============================================================
-- (Opsional) Skenario extension: simulasikan DueDate maju setelah
-- extension approve, lalu seed ulang masuk window H-3 untuk
-- memastikan reminder baru terkirim (snapshot beda).
-- ============================================================
-- UPDATE loans SET due_date = NOW() + INTERVAL '9 days' WHERE id = <loan_h3_id>;
-- -- tunggu 1 cycle → tidak ada reminder baru (di luar window 3 hari)
-- UPDATE loans SET due_date = NOW() + INTERVAL '2 days' WHERE id = <loan_h3_id>;
-- -- tunggu 1 cycle → muncul row H3 BARU dengan due_date_snapshot berbeda

-- ============================================================
-- CLEANUP setelah selesai test
-- ============================================================
-- DELETE FROM loans WHERE id IN (<4 ids di atas>);
-- TRUNCATE TABLE loan_reminders RESTART IDENTITY;
-- DELETE FROM notifications WHERE type IN ('LoanReminderH3', 'LoanReminderH1', 'LoanOverdue');
