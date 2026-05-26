interface Props {
  label: string;
}

export default function PageBanner({ label }: Props) {
  return (
    <div
      className="relative py-7 px-8 border-b border-hairline z-[5]"
      style={{ background: 'rgba(200,155,123,0.04)' }}
    >
      <div className="max-w-[1240px] mx-auto">
        <span className="font-mono text-[10px] tracking-[3px] text-accent uppercase">
          ◦ {label}
        </span>
      </div>
    </div>
  );
}
