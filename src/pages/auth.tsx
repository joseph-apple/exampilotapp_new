import { useEffect, useState } from 'react';
import { useLocation } from 'wouter';
import { AlertCircle, CheckCircle2, Eye, EyeOff, Mail } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/hooks/use-auth';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';

export default function Auth() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [mode, setMode] = useState<'signin' | 'signup' | 'forgot'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [yearGroup, setYearGroup] = useState('Year 10');
  const [subjects, setSubjects] = useState('English Language, English Literature, Mathematics');
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) setLocation('/dashboard');
  }, [user, setLocation]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setMessage('');

    if (!isSupabaseConfigured || !supabase) {
      setError('Supabase is not configured. Check the Vercel environment variables and redeploy.');
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    setLoading(true);

    try {
      if (mode === 'forgot') {
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(normalizedEmail, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (resetError) throw resetError;
        setMessage('If an account exists for that email, a password reset link has been sent.');
        return;
      }

      if (mode === 'signup') {
        if (!displayName.trim()) throw new Error('Please enter your name.');
        if (password.length < 8) throw new Error('Password must be at least 8 characters.');
        if (password !== confirmPassword) throw new Error('Passwords do not match.');

        const { data, error: signUpError } = await supabase.auth.signUp({
          email: normalizedEmail,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth`,
            data: {
              display_name: displayName.trim(),
              year_group: yearGroup,
              subjects: subjects.split(',').map(subject => subject.trim()).filter(Boolean),
            },
          },
        });
        if (signUpError) throw signUpError;

        if (data.session) {
          setMessage('Account created. You are now signed in.');
          setLocation('/dashboard');
        } else {
          setMessage('Account created. Check your email to confirm your account, then sign in.');
          setMode('signin');
        }
        return;
      }

      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: normalizedEmail,
        password,
      });
      if (signInError) throw signInError;
      setLocation('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  const title = mode === 'signup' ? 'Create your account' : mode === 'forgot' ? 'Reset your password' : 'Welcome back';

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#f5f6fa] p-6">
      <div className="w-full max-w-md rounded-2xl border bg-white p-8 shadow-sm">
        <h1 className="text-3xl font-bold text-[#0f1724]">{title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {mode === 'signup' ? 'Your password is handled securely by Supabase.' : mode === 'forgot' ? 'We will email you a secure reset link.' : 'Sign in to continue to ExamPilot.'}
        </p>

        <form onSubmit={submit} className="mt-6 space-y-4">
          {mode === 'signup' && <>
            <div className="space-y-2"><Label>Your name</Label><Input value={displayName} onChange={e => setDisplayName(e.target.value)} required /></div>
            <div className="space-y-2"><Label>Year group</Label><select className="h-10 w-full rounded-md border bg-white px-3 text-sm" value={yearGroup} onChange={e => setYearGroup(e.target.value)}>{['Year 10', 'Year 11', 'Year 12', 'Year 13'].map(year => <option key={year}>{year}</option>)}</select></div>
            <div className="space-y-2"><Label>Subjects</Label><Input value={subjects} onChange={e => setSubjects(e.target.value)} placeholder="Separate subjects with commas" /></div>
          </>}

          <div className="space-y-2"><Label>Email address</Label><Input type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} required /></div>

          {mode !== 'forgot' && <>
            <div className="space-y-2"><Label>{mode === 'signup' ? 'Password' : 'Password'}</Label><div className="relative"><Input type={showPassword ? 'text' : 'password'} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} value={password} onChange={e => setPassword(e.target.value)} required className="pr-10" /><button type="button" onClick={() => setShowPassword(value => !value)} className="absolute right-3 top-1/2 -translate-y-1/2"><Eye className="h-4 w-4" /></button></div></div>
            {mode === 'signup' && <div className="space-y-2"><Label>Confirm password</Label><Input type="password" autoComplete="new-password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} required /></div>}
          </>}

          {error && <div className="flex gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"><AlertCircle className="h-4 w-4 shrink-0" />{error}</div>}
          {message && <div className="flex gap-2 rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700"><CheckCircle2 className="h-4 w-4 shrink-0" />{message}</div>}

          <Button type="submit" className="w-full bg-[#0f1724] text-white" disabled={loading}>
            {loading ? 'Please wait…' : mode === 'signup' ? 'Create account' : mode === 'forgot' ? <><Mail className="mr-2 h-4 w-4" />Send reset link</> : 'Sign in'}
          </Button>
        </form>

        <div className="mt-6 space-y-2 text-center text-sm">
          {mode === 'signin' && <button className="text-blue-600 hover:underline" onClick={() => { setMode('forgot'); setError(''); setMessage(''); }}>Forgot password?</button>}
          {mode === 'forgot' && <button className="text-blue-600 hover:underline" onClick={() => { setMode('signin'); setError(''); setMessage(''); }}>Back to sign in</button>}
          {mode !== 'forgot' && <p className="text-muted-foreground">{mode === 'signin' ? "Don't have an account?" : 'Already have an account?'}{' '}<button className="text-blue-600 hover:underline" onClick={() => { setMode(mode === 'signin' ? 'signup' : 'signin'); setError(''); setMessage(''); }}>{mode === 'signin' ? 'Create one' : 'Sign in'}</button></p>}
        </div>
      </div>
    </div>
  );
}
