interface Props {
  children: React.ReactNode;
  pulse?: boolean;
  className?: string;
}

export default function EyebrowBadge({ children, pulse = false, className = '' }: Props) {
  return (
    <div
      className={`inline-flex items-center gap-2.5 px-3.5 py-1.5 border border-hairline rounded-full font-mono text-[10px] tracking-[2.5px] text-accent uppercase ${className}`}
    >
      {pulse && (
        <span
          className="w-1.5 h-1.5 bg-accent rounded-full"
          style={{
            boxShadow: '0 0 12px #C89B7B',
            animation: 'pulse 2s ease-in-out infinite',
          }}
        />
      )}
      {children}
    </div>
  );
}
