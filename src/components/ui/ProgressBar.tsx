export default function ProgressBar({
  value,
  label,
  right,
  accent = "var(--color-teal)",
}: {
  value: number; // 0-100
  label?: string;
  right?: string;
  accent?: string;
}) {
  return (
    <div className="w-full">
      <div className="h-[5px] w-full overflow-hidden rounded-full bg-[#E3E3E8]">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${Math.min(100, Math.max(0, value))}%`, background: accent }}
        />
      </div>
      {(label || right) && (
        <div className="mt-1.5 flex justify-between text-[12px] font-medium text-secondary">
          <span>{label}</span>
          <span>{right}</span>
        </div>
      )}
    </div>
  );
}
