import Link from "next/link";
import { AuthCard } from "@/components/auth/AuthCard";
import { Field } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { login } from "@/lib/actions/auth";

// searchParams is a Promise here because this version of Next.js makes
// route params/search params async on Server Components (they used to be
// plain props).
export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; message?: string }>;
}) {
  const { error, message } = await searchParams;

  return (
    <AuthCard
      blobColor="oklch(94% 0.03 150 / 0.5)"
      title="Welcome back"
      subtitle="Sign in to return to your prayers."
      footer={
        <>
          New to Faithful?{" "}
          <Link href="/signup" className="text-sage-text">
            Create an account
          </Link>
        </>
      }
    >
      {error && <p className="text-sm text-red-600">{error}</p>}
      {message && <p className="text-sm text-sage-text">{message}</p>}
      {/* display: contents so the <form> wrapper doesn't disrupt AuthCard's flex gap layout */}
      <form action={login} className="contents">
        <Field label="Email" type="email" name="email" placeholder="you@example.com" autoComplete="email" required />
        <Field
          label="Password"
          type="password"
          name="password"
          placeholder="••••••••••"
          autoComplete="current-password"
          required
          hint={
            <Link href="#" className="text-xs text-sage-text">
              Forgot password?
            </Link>
          }
        />
        <Button type="submit" className="mt-2.5">
          Log in
        </Button>
      </form>
    </AuthCard>
  );
}
