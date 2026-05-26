interface Props {
  title: string;
  className?: string;
}

export default function BookCoverFallback({ title, className = '' }: Props) {
  const firstWord = title.split(' ')[0];
  return (
    <div
      className={`bg-mockup-cover w-full h-full flex items-center justify-center ${className}`}
    >
      <span className="font-serif italic text-ink-3 text-2xl opacity-50 text-center px-4">
        {firstWord}
      </span>
    </div>
  );
}
