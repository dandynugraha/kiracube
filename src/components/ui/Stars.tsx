export default function Stars({ count, max = 3 }: { count: number; max?: number }) {
  return (
    <span aria-label={`${count} dari ${max} bintang`} className="tracking-wide">
      {Array.from({ length: max }, (_, i) => (
        <span key={i} className={i < count ? "" : "opacity-25 grayscale"}>
          ⭐
        </span>
      ))}
    </span>
  );
}
