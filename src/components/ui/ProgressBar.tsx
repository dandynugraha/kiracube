export default function ProgressBar({
  value,
  label,
  right,
}: {
  value: number; // 0-100
  label?: string;
  right?: string;
}) {
  return (
    <div className="w-full">
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#EFE8F0]">
        <div
          className="h-full rounded-full bg-gradient-to-r from-teal to-[#3FB8B8] transition-all duration-500"
          style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
        />
      </div>
      {(label || right) && (
        <div className="mt-1 flex justify-between font-[family-name:var(--font-display)] text-[11px] font-bold text-muted">
          <span>{label}</span>
          <span className="text-teal">{right}</span>
        </div>
      )}
    </div>
  );
}
