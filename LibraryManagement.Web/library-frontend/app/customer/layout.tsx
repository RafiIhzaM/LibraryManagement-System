export default function CustomerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    // Fragment kosong ini sudah cukup untuk memberitahu Next.js
    // bahwa ini adalah layout yang sah
    <>
      {children}
    </>
  );
}