type AuthCardProps = {
  blobColor: string;
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer: React.ReactNode;
};

export function AuthCard({ blobColor, title, subtitle, children, footer }: AuthCardProps) {
  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-[1400px] min-h-[780px] rounded-[28px] overflow-hidden bg-surface border border-border-strong shadow-[0_24px_60px_rgba(0,0,0,0.08)] relative flex items-center justify-center">
        <div
          className="absolute -top-40 left-1/2 -translate-x-1/2 w-[640px] h-[640px] rounded-full z-0"
          style={{ background: blobColor }}
        />

        <div className="relative z-10 w-full max-w-[400px] py-12 px-6">
          <div className="text-center mb-10">
            <div className="font-serif text-2xl mb-1">Faithful</div>
            <div className="font-serif text-3xl mt-5 text-ink-strong">{title}</div>
            <div className="text-[15px] text-muted mt-2">{subtitle}</div>
          </div>

          <div className="flex flex-col gap-[18px]">{children}</div>

          <div className="text-center text-sm text-muted mt-7">{footer}</div>
        </div>
      </div>
    </div>
  );
}
