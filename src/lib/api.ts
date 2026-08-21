/**
 * Minimal fetch-based hooks that replace the generated @workspace/api-client-react
 * hooks used by auth.tsx and onboarding.tsx.
 *
 * These mimic the TanStack Query mutation API surface used in those files:
 *   const m = useSendVerificationCode();
 *   await m.mutateAsync({ data: { email } });
 *   m.mutate({ data: { email } }, { onSuccess, onError });
 *   m.isPending
 *
 * The send-verification endpoint returns a signed HMAC token that must be passed
 * back to verify-code — this keeps the API stateless (no server-side OTP store).
 */

import { useState, useCallback, useRef } from "react";

// Shape the server error into an object that matches how the pages read it:
//   (err as { response?: { data?: { error?: string } } })?.response?.data?.error
function makeApiError(errorText: string, raw: Record<string, unknown>): Error {
  const err = Object.assign(new Error(errorText), {
    response: { data: raw },
  });
  return err;
}

type MutationOptions<TData> = {
  onSuccess?: (data: TData) => void;
  onError?: (err: Error) => void;
};

function useMutation<TInput, TData>(
  mutationFn: (input: TInput) => Promise<TData>
) {
  const [isPending, setIsPending] = useState(false);
  const [data, setData] = useState<TData | null>(null);
  const [error, setError] = useState<Error | null>(null);
  // Keep stable ref to avoid stale closures
  const fnRef = useRef(mutationFn);
  fnRef.current = mutationFn;

  const mutateAsync = useCallback(async (input: TInput): Promise<TData> => {
    setIsPending(true);
    setError(null);
    try {
      const result = await fnRef.current(input);
      setData(result);
      return result;
    } catch (err) {
      setError(err as Error);
      throw err;
    } finally {
      setIsPending(false);
    }
  }, []);

  const mutate = useCallback(
    (input: TInput, options?: MutationOptions<TData>) => {
      mutateAsync(input).then(options?.onSuccess).catch(options?.onError);
    },
    [mutateAsync]
  );

  return { isPending, data, error, mutateAsync, mutate };
}

// ── Send verification code ────────────────────────────────────────────────────

type SendVerificationInput = { data: { email: string } };
type SendVerificationResult = {
  success: boolean;
  /** Signed HMAC token — store this and pass it to useVerifyCode */
  token: string;
  /** Present when no email service is configured (dev mode) */
  devCode?: string;
  message?: string;
};

export function useSendVerificationCode() {
  return useMutation(async ({ data }: SendVerificationInput): Promise<SendVerificationResult> => {
    const res = await fetch("/api/auth/send-verification", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const json = await res.json().catch(() => ({})) as Record<string, unknown>;
    if (!res.ok) {
      throw makeApiError(
        (json.error as string) ?? "Failed to send verification code.",
        json
      );
    }
    return json as SendVerificationResult;
  });
}

// ── Verify code ───────────────────────────────────────────────────────────────

type VerifyCodeInput = {
  data: {
    email: string;
    code: string;
    /** The token returned by useSendVerificationCode */
    token: string;
  };
};
type VerifyCodeResult = { success: boolean; valid: boolean; message?: string };

export function useVerifyCode() {
  return useMutation(async ({ data }: VerifyCodeInput): Promise<VerifyCodeResult> => {
    const res = await fetch("/api/auth/verify-code", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const json = await res.json().catch(() => ({})) as Record<string, unknown>;
    if (!res.ok) {
      throw makeApiError(
        (json.error as string) ?? "Invalid verification code.",
        json
      );
    }
    return json as VerifyCodeResult;
  });
}
