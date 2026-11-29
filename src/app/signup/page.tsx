import Link from "next/link";
import { AuthCard } from "@/components/auth/AuthCard";
import { Field } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { signup } from "@/lib/actions/auth";

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <AuthCard
      blobColor="oklch(93% 0.03 75 / 0.45)"
      title="Begin your journal"
      subtitle="A quiet place to keep and follow your prayers."
      footer={
        <>
          Already have an account?{" "}
          <Link href="/login" className="text-sage-text">
            Log in
          </Link>
        </>
      }
    >
      {error && <p className="text-sm text-red-600">{error}</p>}
      <form action={signup} className="contents">
        <Field label="Name" type="text" name="name" placeholder="Your name" autoComplete="name" required />
        <Field label="Email" type="email" name="email" placeholder="you@example.com" autoComplete="email" required />
        <div>
          <Field
            label="Password"
            type="password"
            name="password"
            placeholder="••••••••••"
            autoComplete="new-password"
            minLength={8}
            required
          />
          <div className="text-xs text-muted-soft mt-1.5">At least 8 characters.</div>
        </div>
        <Button type="submit" className="mt-2.5">
          Create account
        </Button>
      </form>
    </AuthCard>
  );
}
