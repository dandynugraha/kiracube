// Bintang SVG (bukan emoji) — amber untuk terisi, abu untuk kosong.
import Icon from "./Icon";

export default function Stars({
  count,
  max = 3,
  className = "h-4 w-4",
}: {
  count: number;
  max?: number;
  className?: string;
}) {
  return (
    <span aria-label={`${count} dari ${max} bintang`} className="inline-flex gap-0.5">
      {Array.from({ length: max }, (_, i) => (
        <Icon
          key={i}
          name="star"
          filled={i < count}
          className={`${className} ${i < count ? "text-amber" : "text-[#D8D8DC]"}`}
        />
      ))}
    </span>
  );
}
