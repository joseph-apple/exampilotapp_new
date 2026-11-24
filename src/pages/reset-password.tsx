import { useAuth } from '@/hooks/use-auth';
import { Button } from '@/components/ui/button';

export default function ResetPasswordPage() {
  const { login } = useAuth();

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#f5f6fa] p-6">
      <div className="w-full max-w-md rounded-2xl border bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-bold text-[#0f1724]">Reset your password</h1>
        <p className="mt-2 text-sm text-muted-foreground">Password recovery is managed securely by Auth0. Continue to the Auth0 sign-in page and choose “Forgot password?”.</p>
        <Button className="mt-6 w-full" onClick={() => void login()}>Continue to Auth0</Button>
      </div>
    </div>
  );
}
