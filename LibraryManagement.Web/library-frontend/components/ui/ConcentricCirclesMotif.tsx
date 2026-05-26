interface Props {
  size?: number;
  className?: string;
  variant?: 'logo' | 'decorative' | 'identity';
}

export default function ConcentricCirclesMotif({
  size = 480,
  className = '',
  variant = 'decorative',
}: Props) {
  const rings =
    variant === 'logo'
      ? [
          { r: 13, o: 0.4 },
          { r: 9, o: 0.6 },
          { r: 5, o: 0.8 },
        ]
      : variant === 'identity'
        ? [
            { r: 118, o: 0.4 },
            { r: 90, o: 0.5 },
            { r: 60, o: 0.6 },
            { r: 30, o: 0.7 },
          ]
        : [
            { r: 230, o: 0.4 },
            { r: 180, o: 0.4 },
            { r: 130, o: 0.4 },
            { r: 80, o: 0.4 },
            { r: 40, o: 0.4 },
          ];

  const viewBox =
    variant === 'logo'
      ? '0 0 28 28'
      : variant === 'identity'
        ? '0 0 240 240'
        : '0 0 480 480';
  const cx = variant === 'logo' ? 14 : variant === 'identity' ? 120 : 240;
  const cy = cx;
  const dotR = variant === 'logo' ? 2 : variant === 'identity' ? 8 : 6;

  return (
    <svg
      width={size}
      height={size}
      viewBox={viewBox}
      className={className}
      aria-hidden="true"
    >
      {rings.map((ring, i) => (
        <circle
          key={i}
          cx={cx}
          cy={cy}
          r={ring.r}
          fill="none"
          stroke="#C89B7B"
          strokeWidth={variant === 'logo' ? 0.5 : 0.6}
          opacity={ring.o}
        />
      ))}
      {variant === 'identity' && (
        <>
          <line
            x1={cx}
            y1={0}
            x2={cx}
            y2={cy * 2}
            stroke="#C89B7B"
            strokeWidth={0.3}
            opacity={0.3}
          />
          <line
            x1={0}
            y1={cy}
            x2={cx * 2}
            y2={cy}
            stroke="#C89B7B"
            strokeWidth={0.3}
            opacity={0.3}
          />
        </>
      )}
      <circle cx={cx} cy={cy} r={dotR} fill="#C89B7B" />
    </svg>
  );
}
