import React from 'react';

interface Props {
  num?: string;
  title: React.ReactNode;
  sub?: string;
  size?: 'lg' | 'md' | 'sm';
  className?: string;
}

const SIZE_MAP: Record<NonNullable<Props['size']>, string> = {
  lg: 'text-5xl',
  md: 'text-3xl md:text-4xl',
  sm: 'text-2xl md:text-3xl',
};

export default function SectionHeader({ title, sub, size = 'lg', className = '' }: Props) {
  return (
    <div className={`mb-10 md:mb-12 ${className}`}>
      <h2 className={`font-serif ${SIZE_MAP[size]} leading-[1.1] font-medium tracking-tightest max-w-[700px]`}>
        {title}
      </h2>
      {sub && <div className="text-ink-2 text-sm md:text-base mt-3">{sub}</div>}
    </div>
  );
}
