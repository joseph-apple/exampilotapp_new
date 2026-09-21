import { useEffect, useState } from 'react';
import { useLocation } from 'wouter';
import { AlertCircle, CheckCircle2, Eye, EyeOff, Mail } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/hooks/use-auth';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { SUBJECTS } from '@/lib/constants';

type Mode = 'signin' | 'signup' | 'forgot';

export default function Auth() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [mode, setMode] = useState<Mode>('signin');
  const [signupStep, setSignupStep] = useState<1 | 2>(1);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [yearGroup, setYearGroup] = useState('');
  const [subjects, setSubjects] = useState<string[]>(['English Language', 'English Literature', 'Mathematics']);
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) setLocation('/dashboard');
  }, [user, setLocation]);

  const clearMessages = () => { setError(''); setMessage(''); };
  const changeMode = (nextMode: Mode) => { setMode(nextMode); setSignupStep(1); clearMessages(); };
  const toggleSubject = (subject: string) => setSubjects(current => current.includes(subject) ? current.filter(item => item !== subject) : [...current, subject]);

  const validateDetails = () => {
    if (!displayName.trim()) return 'Please enter your name.';
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return 'Please enter a valid email address.';
    if (password.length < 8) return 'Password must be at least 8 characters.';
    if (password !== confirmPassword) return 'Passwords do not match.';
    return '';
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    clearMessages();

    if (mode === 'signup' && signupStep === 1) {
      const validationError = validateDetails();
      if (validationError) { setError(validationError); return; }
      setSignupStep(2);
      return;
    }

    if (mode === 'signup' && (!yearGroup || subjects.length === 0)) {
      setError(!yearGroup ? 'Please select your year group.' : 'Please select at least one subject.');
      return;
    }

    if (!isSupabaseConfigured || !supabase) {
      setError('Supabase is not configured. Check the Vercel environment variables and redeploy.');
      return;
    }

    setLoading(true);
    const normalizedEmail = email.trim().toLowerCase();
    try {
      if (mode === 'forgot') {
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(normalizedEmail, { redirectTo: `${window.location.origin}/reset-password` });
        if (resetError) throw resetError;
        setMessage('If an account exists for that email, a password reset link has been sent.');
        return;
      }
      if (mode === 'signup') {
        const { data, error: signUpError } = await supabase.auth.signUp({ email: normalizedEmail, password, options: { emailRedirectTo: `${window.location.origin}/auth`, data: { display_name: displayName.trim(), year_group: yearGroup, subjects } } });
        if (signUpError) throw signUpError;
        if (data.session) setLocation('/dashboard');
        else { setMessage('Account created. Check your email to confirm your account, then sign in.'); changeMode('signin'); }
        return;
      }
      const { error: signInError } = await supabase.auth.signInWithPassword({ email: normalizedEmail, password });
      if (signInError) throw signInError;
      setLocation('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally { setLoading(false); }
  };

  const title = mode === 'signup' ? (signupStep === 1 ? 'Create your account' : 'Choose your subjects') : mode === 'forgot' ? 'Reset your password' : 'Welcome back';

  return <div className="min-h-screen flex items-center justify-center bg-[#f5f6fa] p-6"><div className="w-full max-w-md rounded-2xl border bg-white p-8 shadow-sm">
    <h1 className="text-3xl font-bold text-[#0f1724]">{title}</h1>
    {mode === 'signup' && <p className="mt-2 text-sm text-muted-foreground">Step {signupStep} of 2</p>}
    {mode !== 'signup' && <p className="mt-2 text-sm text-muted-foreground">{mode === 'forgot' ? 'We will email you a secure reset link.' : 'Sign in to continue to ExamPilot.'}</p>}
    <form onSubmit={submit} className="mt-6 space-y-4">
      {mode === 'signup' && signupStep === 1 && <>
        <div className="space-y-2"><Label>Your name</Label><Input value={displayName} onChange={e => setDisplayName(e.target.value)} required /></div>
        <div className="space-y-2"><Label>Email address</Label><Input type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} required /></div>
        <div className="space-y-2"><Label>Password</Label><div className="relative"><Input type={showPassword ? 'text' : 'password'} autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} required className="pr-10" /><button type="button" onClick={() => setShowPassword(value => !value)} className="absolute right-3 top-1/2 -translate-y-1/2"><Eye className="h-4 w-4" /></button></div></div>
        <div className="space-y-2"><Label>Confirm password</Label><Input type="password" autoComplete="new-password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} required /></div>
      </>}
      {mode === 'signup' && signupStep === 2 && <>
        <div className="space-y-2"><Label>Year group</Label><select className="h-10 w-full rounded-md border bg-white px-3 text-sm" value={yearGroup} onChange={e => setYearGroup(e.target.value)}><option value="">Select your year group</option>{['Year 10', 'Year 11', 'Year 12', 'Year 13'].map(year => <option key={year}>{year}</option>)}</select></div>
        <div className="space-y-2"><Label>Subjects</Label><div className="max-h-72 overflow-y-auto rounded-md border p-2">{SUBJECTS.ALL.map(subject => <label key={subject} className="flex items-center gap-2 rounded px-2 py-1.5 text-sm hover:bg-slate-50"><input type="checkbox" checked={subjects.includes(subject)} onChange={() => toggleSubject(subject)} />{subject}</label>)}</div><p className="text-xs text-muted-foreground">{subjects.length} selected</p></div>
      </>}
      {mode === 'signin' && <><div className="space-y-2"><Label>Email address</Label><Input type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} required /></div><div className="space-y-2"><div className="flex justify-between"><Label>Password</Label><button type="button" onClick={() => changeMode('forgot')} className="text-xs text-blue-600 hover:underline">Forgot password?</button></div><Input type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} required /></div></>}
      {mode === 'forgot' && <div className="space-y-2"><Label>Email address</Label><Input type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} required /></div>}
      {error && <div className="flex gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"><AlertCircle className="h-4 w-4 shrink-0" />{error}</div>}
      {message && <div className="flex gap-2 rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700"><CheckCircle2 className="h-4 w-4 shrink-0" />{message}</div>}
      <div className="flex gap-2">{mode === 'signup' && signupStep === 2 && <Button type="button" variant="outline" className="flex-1" onClick={() => { setSignupStep(1); clearMessages(); }}>Back</Button>}<Button type="submit" className="flex-1 bg-[#0f1724] text-white" disabled={loading}>{loading ? 'Please wait…' : mode === 'signup' ? (signupStep === 1 ? 'Continue' : 'Create account') : mode === 'forgot' ? <><Mail className="mr-2 h-4 w-4" />Send reset link</> : 'Sign in'}</Button></div>
    </form>
    <div className="mt-6 text-center text-sm">{mode === 'forgot' ? <button className="text-blue-600 hover:underline" onClick={() => changeMode('signin')}>Back to sign in</button> : <p className="text-muted-foreground">{mode === 'signin' ? "Don't have an account?" : 'Already have an account?'}{' '}<button className="text-blue-600 hover:underline" onClick={() => changeMode(mode === 'signin' ? 'signup' : 'signin')}>{mode === 'signin' ? 'Create one' : 'Sign in'}</button></p>}</div>
  </div></div>;
}
