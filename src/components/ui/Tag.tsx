type TagProps = {
  name: string;
  hue: number;
  size?: "sm" | "md";
  selected?: boolean;
};

export function Tag({ name, hue, size = "sm", selected = true }: TagProps) {
  const sizeClasses =
    size === "md" ? "text-sm px-[18px] py-[9px]" : "text-xs px-[11px] py-1";

  return (
    <span
      className={`inline-flex items-center rounded-full font-medium ${sizeClasses} ${
        size === "md" ? "border-[1.5px]" : ""
      }`}
      style={{
        background: `oklch(92% 0.03 ${hue})`,
        color: `oklch(35% 0.09 ${hue})`,
        borderColor: size === "md" ? `oklch(78% 0.06 ${hue})` : undefined,
        opacity: selected ? 1 : 0.55,
      }}
    >
      {name}
    </span>
  );
}
