export function AnsweredBadge({ className = "" }: { className?: string }) {
  return (
    <span
      className={`shrink-0 text-xs text-sage-text border border-sage/50 px-3 py-1 rounded-full ${className}`}
    >
      ✓ Answered
    </span>
  );
}
