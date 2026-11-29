import type { InputHTMLAttributes, LabelHTMLAttributes } from "react";

type FieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  hint?: React.ReactNode;
  labelProps?: LabelHTMLAttributes<HTMLLabelElement>;
};

export function Field({ label, hint, id, labelProps, className = "", ...props }: FieldProps) {
  const inputId = id ?? label.toLowerCase().replace(/\s+/g, "-");

  return (
    <div>
      <div className="flex items-baseline justify-between mb-2">
        <label htmlFor={inputId} className="text-[13px] font-medium text-ink-soft" {...labelProps}>
          {label}
        </label>
        {hint}
      </div>
      <input
        id={inputId}
        className={`w-full bg-panel border border-border-strong rounded-xl px-4 py-3.5 text-[15px] text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-sage/40 ${className}`}
        {...props}
      />
    </div>
  );
}
