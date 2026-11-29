import { Card } from "@/components/ui/Card";

type StatCardProps = {
  label: string;
  children: React.ReactNode;
};

export function StatCard({ label, children }: StatCardProps) {
  return (
    <Card className="p-6">
      <div className="text-[13px] text-muted mb-3">{label}</div>
      <div className="font-serif text-[34px] text-ink-strong">{children}</div>
    </Card>
  );
}
