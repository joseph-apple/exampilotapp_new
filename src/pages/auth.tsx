import { useAuth } from '@/hooks/use-auth';
import { useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useState, useEffect, useRef } from 'react';
import { useToast } from '@/hooks/use-toast';
import { Eye, EyeOff, AlertCircle, CheckCircle2, ChevronLeft, Mail } from 'lucide-react';
import { SUBJECTS } from '@/lib/constants';
import { useSendVerificationCode, useVerifyCode } from '@/lib/api';

// Logo served from public/assets/
const logoPath = '/assets/logo.png';

const YEAR_GROUPS = ['Year 10', 'Year 11', 'Year 12', 'Year 13'];
const ALL_SUBJECTS = Object.values(SUBJECTS).flat();

type Mode =
  | 'signin'
  | 'reg-info' | 'reg-year' | 'reg-subjects'
  | 'forgot-email' | 'forgot-otp' | 'forgot-newpw';

export default function Auth() {
  const { login, user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const sendCodeMutation = useSendVerificationCode();
  const verifyCodeMutation = useVerifyCode();

  // ── Sign-in ──────────────────────────────────────────────────────────
  const [mode, setMode] = useState<Mode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // ── Registration ─────────────────────────────────────────────────────
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirm, setRegConfirm] = useState('');
  const [showRegPw, setShowRegPw] = useState(false);
  const [regError, setRegError] = useState('');
  const [regYear, setRegYear] = useState('');
  const [regSubjects, setRegSubjects] = useState<string[]>([]);
  const [subjectSearch, setSubjectSearch] = useState('');

  // ── Forgot password ──────────────────────────────────────────────────
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotError, setForgotError] = useState('');
  const [forgotDevCode, setForgotDevCode] = useState('');
  const [forgotToken, setForgotToken] = useState('');
  const [forgotCode, setForgotCode] = useState(['', '', '', '', '', '']);
  const codeRefs = useRef<Array<HTMLInputElement | null>>([]);
  const [forgotNewPw, setForgotNewPw] = useState('');
  const [forgotConfirm, setForgotConfirm] = useState('');
  const [showNewPw, setShowNewPw] = useState(false);

  useEffect(() => {
    if (user) setLocation('/dashboard');
  }, [user, setLocation]);

  // ── Sign in handler ──────────────────────────────────────────────────
  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);
    try {
      const storedUsers: Array<{
        id: string; email: string; displayName: string; yearGroup: string;
        yearGroupSetAt?: string; subjects: string[]; avatar?: string; password: string;
      }> = JSON.parse(window.localStorage.getItem('exampilot_all_users') || '[]');
      const found = storedUsers.find(
        u => u.email.toLowerCase() === email.toLowerCase().trim() && u.password === password,
      );
      if (found) {
        const { password: _pw, ...safe } = found;
        login({ yearGroupSetAt: new Date().toISOString(), ...safe });
        setLocation('/dashboard');
      } else {
        const emailExists = storedUsers.some(
          u => u.email.toLowerCase() === email.toLowerCase().trim(),
        );
        setError(
          emailExists
            ? 'Incorrect password. Please try again.'
            : 'No account found with that email address.',
        );
      }
    } catch {
      toast({ title: 'Something went wrong', description: 'Please try again.', variant: 'destructive' });
    } finally {
      setIsLoading(false);
    }
  };

  // ── Registration handlers ────────────────────────────────────────────
  const handleContinueInfo = () => {
    setRegError('');
    if (!regName.trim()) { setRegError('Please enter your name.'); return; }
    if (!regEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(regEmail)) {
      setRegError('Please enter a valid email address.'); return;
    }
    if (regPassword.length < 6) { setRegError('Password must be at least 6 characters.'); return; }
    if (regPassword !== regConfirm) { setRegError('Passwords do not match.'); return; }
    const existing = JSON.parse(window.localStorage.getItem('exampilot_all_users') || '[]');
    if (existing.some((u: { email: string }) => u.email.toLowerCase() === regEmail.toLowerCase())) {
      setRegError('An account with that email already exists. Sign in instead.'); return;
    }
    setMode('reg-year');
  };

  const handleFinish = () => {
    if (regSubjects.length === 0) { setRegError('Please select at least one subject.'); return; }
    const newUser = {
      id: Date.now().toString(),
      email: regEmail,
      displayName: regName.trim(),
      yearGroup: regYear,
      subjects: regSubjects,
      yearGroupSetAt: new Date().toISOString(),
    };
    const allUsers = JSON.parse(window.localStorage.getItem('exampilot_all_users') || '[]');
    window.localStorage.setItem(
      'exampilot_all_users',
      JSON.stringify([...allUsers, { ...newUser, password: regPassword }]),
    );
    window.localStorage.setItem('exampilot_onboarding_done', 'true');
    login(newUser);
    setLocation('/dashboard');
  };

  const toggleSubject = (s: string) =>
    setRegSubjects(prev => prev.includes(s) ? prev.filter(x => x !== s) : [...prev, s]);

  const filteredSubjects = subjectSearch
    ? ALL_SUBJECTS.filter(s => s.toLowerCase().includes(subjectSearch.toLowerCase()))
    : ALL_SUBJECTS;

  // ── Forgot password handlers ─────────────────────────────────────────
  const handleSendResetCode = async () => {
    setForgotError('');
    if (!forgotEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(forgotEmail)) {
      setForgotError('Please enter a valid email address.'); return;
    }
    const allUsers = JSON.parse(window.localStorage.getItem('exampilot_all_users') || '[]');
    const exists = allUsers.some(
      (u: { email: string }) => u.email.toLowerCase() === forgotEmail.toLowerCase().trim(),
    );
    if (!exists) {
      setForgotError('No account found with that email address.'); return;
    }
    try {
      const res = await sendCodeMutation.mutateAsync({ data: { email: forgotEmail.trim() } });
      if (res.token) setForgotToken(res.token);
      const devCode = res.devCode;
      if (devCode) setForgotDevCode(devCode);
      setForgotCode(['', '', '', '', '', '']);
      setMode('forgot-otp');
      setTimeout(() => codeRefs.current[0]?.focus(), 100);
    } catch {
      setForgotError('Failed to send reset code. Please try again.');
    }
  };

  const handleCodeInput = (index: number, value: string) => {
    const digit = value.replace(/\D/g, '').slice(-1);
    const next = [...forgotCode];
    next[index] = digit;
    setForgotCode(next);
    if (digit && index < 5) codeRefs.current[index + 1]?.focus();
  };

  const handleCodeKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !forgotCode[index] && index > 0) {
      codeRefs.current[index - 1]?.focus();
    }
  };

  const handleVerifyResetCode = async () => {
    setForgotError('');
    const code = forgotCode.join('');
    if (code.length < 6) { setForgotError('Please enter the full 6-digit code.'); return; }
    try {
      await verifyCodeMutation.mutateAsync({ data: { email: forgotEmail.trim(), code, token: forgotToken } });
      setForgotNewPw('');
      setForgotConfirm('');
      setMode('forgot-newpw');
    } catch {
      setForgotError('Incorrect code. Please check and try again.');
    }
  };

  const handleSetNewPassword = () => {
    setForgotError('');
    if (forgotNewPw.length < 6) { setForgotError('Password must be at least 6 characters.'); return; }
    if (forgotNewPw !== forgotConfirm) { setForgotError('Passwords do not match.'); return; }
    const allUsers: Array<{ email: string; password: string }> =
      JSON.parse(window.localStorage.getItem('exampilot_all_users') || '[]');
    const updated = allUsers.map(u =>
      u.email.toLowerCase() === forgotEmail.toLowerCase() ? { ...u, password: forgotNewPw } : u,
    );
    window.localStorage.setItem('exampilot_all_users', JSON.stringify(updated));
    toast({ title: 'Password updated', description: 'You can now sign in with your new password.' });
    setMode('signin');
    setForgotEmail('');
    setForgotCode(['', '', '', '', '', '']);
    setForgotDevCode('');
  };

  // ── Right panel renderer ─────────────────────────────────────────────
  const renderRight = () => {
    if (mode === 'signin') return (
      <div className="w-full max-w-sm space-y-8">
        <div>
          <h2 className="text-2xl font-bold text-[#0f1724]">Welcome back</h2>
          <p className="text-muted-foreground text-sm mt-1">Sign in to your account to continue</p>
        </div>
        <form onSubmit={handleSignIn} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">Email address</Label>
            <Input id="email" type="email" autoComplete="email" placeholder="you@example.com"
              value={email} onChange={e => { setEmail(e.target.value); setError(''); }}
              required className="h-11 bg-white" />
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="password">Password</Label>
              <button type="button"
                onClick={() => { setForgotEmail(email); setForgotError(''); setForgotDevCode(''); setMode('forgot-email'); }}
                className="text-xs text-blue-600 hover:text-blue-700 hover:underline">
                Forgot password?
              </button>
            </div>
            <div className="relative">
              <Input id="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password"
                placeholder="Enter your password" value={password}
                onChange={e => { setPassword(e.target.value); setError(''); }}
                required className="h-11 bg-white pr-10" />
              <button type="button" tabIndex={-1} onClick={() => setShowPassword(v => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
          {error && (
            <div className="flex items-center gap-2 text-sm text-destructive bg-destructive/10 border border-destructive/20 rounded-lg px-3 py-2.5">
              <AlertCircle className="w-4 h-4 shrink-0" />{error}
            </div>
          )}
          <Button type="submit" className="w-full h-11 bg-[#0f1724] hover:bg-[#1a2740] text-white" disabled={isLoading}>
            {isLoading ? 'Signing in…' : 'Sign in'}
          </Button>
        </form>
        <p className="text-center text-sm text-muted-foreground">
          Don't have an account?{' '}
          <button onClick={() => { setMode('reg-info'); setRegError(''); }}
            className="text-blue-600 hover:text-blue-700 font-medium hover:underline">
            Create one free
          </button>
        </p>
      </div>
    );

    if (mode === 'forgot-email') return (
      <div className="w-full max-w-sm space-y-6">
        <button onClick={() => setMode('signin')}
          className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors">
          <ChevronLeft className="w-4 h-4" /> Back to sign in
        </button>
        <div>
          <h2 className="text-2xl font-bold text-[#0f1724]">Reset your password</h2>
          <p className="text-muted-foreground text-sm mt-1">Enter the email address on your account. We'll send you a code to reset your password.</p>
        </div>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Email address</Label>
            <Input type="email" placeholder="you@example.com" autoFocus
              value={forgotEmail} onChange={e => { setForgotEmail(e.target.value); setForgotError(''); }}
              className="h-11 bg-white"
              onKeyDown={e => e.key === 'Enter' && handleSendResetCode()} />
          </div>
          {forgotError && (
            <div className="flex items-center gap-2 text-sm text-destructive bg-destructive/10 border border-destructive/20 rounded-lg px-3 py-2.5">
              <AlertCircle className="w-4 h-4 shrink-0" />{forgotError}
            </div>
          )}
          <Button className="w-full h-11 bg-[#0f1724] hover:bg-[#1a2740] text-white gap-2"
            onClick={handleSendResetCode} disabled={sendCodeMutation.isPending}>
            <Mail className="w-4 h-4" />
            {sendCodeMutation.isPending ? 'Sending…' : 'Send reset code'}
          </Button>
        </div>
      </div>
    );

    if (mode === 'forgot-otp') return (
      <div className="w-full max-w-sm space-y-6">
        <button onClick={() => { setMode('forgot-email'); setForgotError(''); }}
          className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors">
          <ChevronLeft className="w-4 h-4" /> Back
        </button>
        <div>
          <h2 className="text-2xl font-bold text-[#0f1724]">Enter your code</h2>
          <p className="text-muted-foreground text-sm mt-1">A 6-digit code was sent to <strong>{forgotEmail}</strong>.</p>
        </div>

        {forgotDevCode && (
          <div className="flex items-center gap-2 text-sm bg-amber-50 border border-amber-200 text-amber-800 rounded-lg px-3 py-2.5">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            Dev mode — your code is: <strong className="font-mono">{forgotDevCode}</strong>
          </div>
        )}

        <div className="space-y-4">
          <div className="flex gap-2 justify-center">
            {forgotCode.map((digit, i) => (
              <input key={i}
                ref={el => { codeRefs.current[i] = el; }}
                type="text" inputMode="numeric" maxLength={1} value={digit}
                onChange={e => handleCodeInput(i, e.target.value)}
                onKeyDown={e => handleCodeKeyDown(i, e)}
                onPaste={e => {
                  const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
                  if (pasted.length === 6) {
                    setForgotCode(pasted.split(''));
                    codeRefs.current[5]?.focus();
                    e.preventDefault();
                  }
                }}
                className="w-11 h-14 text-center text-xl font-mono font-bold border-2 rounded-xl bg-white focus:border-primary focus:outline-none transition-colors"
              />
            ))}
          </div>

          {forgotError && (
            <div className="flex items-center gap-2 text-sm text-destructive bg-destructive/10 border border-destructive/20 rounded-lg px-3 py-2.5">
              <AlertCircle className="w-4 h-4 shrink-0" />{forgotError}
            </div>
          )}

          <Button className="w-full h-11 bg-[#0f1724] hover:bg-[#1a2740] text-white"
            onClick={handleVerifyResetCode}
            disabled={verifyCodeMutation.isPending || forgotCode.join('').length < 6}>
            {verifyCodeMutation.isPending ? 'Verifying…' : 'Verify code'}
          </Button>

          <p className="text-center text-sm text-muted-foreground">
            Didn't get a code?{' '}
            <button onClick={() => { setForgotCode(['','','','','','']); handleSendResetCode(); }}
              className="text-blue-600 hover:text-blue-700 hover:underline font-medium"
              disabled={sendCodeMutation.isPending}>
              Resend
            </button>
          </p>
        </div>
      </div>
    );

    if (mode === 'forgot-newpw') return (
      <div className="w-full max-w-sm space-y-6">
        <div className="flex items-center justify-center w-12 h-12 rounded-full bg-green-100 mx-auto">
          <CheckCircle2 className="w-6 h-6 text-green-600" />
        </div>
        <div className="text-center">
          <h2 className="text-2xl font-bold text-[#0f1724]">Identity verified</h2>
          <p className="text-muted-foreground text-sm mt-1">Choose a new password for your account.</p>
        </div>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>New password</Label>
            <div className="relative">
              <Input type={showNewPw ? 'text' : 'password'} placeholder="At least 6 characters"
                value={forgotNewPw} onChange={e => { setForgotNewPw(e.target.value); setForgotError(''); }}
                className="h-11 bg-white pr-10" autoFocus />
              <button type="button" tabIndex={-1} onClick={() => setShowNewPw(v => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                {showNewPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
          <div className="space-y-2">
            <Label>Confirm new password</Label>
            <Input type="password" placeholder="Re-enter your new password"
              value={forgotConfirm} onChange={e => { setForgotConfirm(e.target.value); setForgotError(''); }}
              className="h-11 bg-white"
              onKeyDown={e => e.key === 'Enter' && handleSetNewPassword()} />
          </div>
          {forgotError && (
            <div className="flex items-center gap-2 text-sm text-destructive bg-destructive/10 border border-destructive/20 rounded-lg px-3 py-2.5">
              <AlertCircle className="w-4 h-4 shrink-0" />{forgotError}
            </div>
          )}
          <Button className="w-full h-11 bg-[#0f1724] hover:bg-[#1a2740] text-white"
            onClick={handleSetNewPassword} disabled={!forgotNewPw || !forgotConfirm}>
            Set new password
          </Button>
        </div>
      </div>
    );

    if (mode === 'reg-info') return (
      <div className="w-full max-w-sm space-y-6">
        <button onClick={() => setMode('signin')}
          className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors">
          <ChevronLeft className="w-4 h-4" /> Back to sign in
        </button>
        <div>
          <h2 className="text-2xl font-bold text-[#0f1724]">Create your account</h2>
          <p className="text-muted-foreground text-sm mt-1">Step 1 of 3 — Your details</p>
        </div>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Your name</Label>
            <Input placeholder="e.g. Alex" value={regName} maxLength={25}
              onChange={e => { setRegName(e.target.value); setRegError(''); }} className="h-11 bg-white" autoFocus />
            <p className="text-xs text-muted-foreground text-right">{regName.length}/25</p>
          </div>
          <div className="space-y-2">
            <Label>Email address</Label>
            <Input type="email" placeholder="you@example.com" value={regEmail}
              onChange={e => { setRegEmail(e.target.value); setRegError(''); }} className="h-11 bg-white" />
          </div>
          <div className="space-y-2">
            <Label>Password</Label>
            <div className="relative">
              <Input type={showRegPw ? 'text' : 'password'} placeholder="At least 6 characters"
                value={regPassword} onChange={e => { setRegPassword(e.target.value); setRegError(''); }}
                className="h-11 bg-white pr-10" />
              <button type="button" tabIndex={-1} onClick={() => setShowRegPw(v => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                {showRegPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
          <div className="space-y-2">
            <Label>Confirm password</Label>
            <Input type="password" placeholder="Re-enter your password" value={regConfirm}
              onChange={e => { setRegConfirm(e.target.value); setRegError(''); }} className="h-11 bg-white" />
          </div>
          {regError && (
            <div className="flex items-center gap-2 text-sm text-destructive bg-destructive/10 border border-destructive/20 rounded-lg px-3 py-2.5">
              <AlertCircle className="w-4 h-4 shrink-0" />{regError}
            </div>
          )}
          <Button className="w-full h-11 bg-[#0f1724] hover:bg-[#1a2740] text-white" onClick={handleContinueInfo}>
            Continue
          </Button>
        </div>
        <p className="text-center text-sm text-muted-foreground">
          Already have an account?{' '}
          <button onClick={() => setMode('signin')} className="text-blue-600 hover:text-blue-700 font-medium hover:underline">
            Sign in
          </button>
        </p>
      </div>
    );

    if (mode === 'reg-year') return (
      <div className="w-full max-w-sm space-y-6">
        <button onClick={() => { setMode('reg-info'); setRegError(''); }}
          className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors">
          <ChevronLeft className="w-4 h-4" /> Back
        </button>
        <div>
          <h2 className="text-2xl font-bold text-[#0f1724]">Your year group</h2>
          <p className="text-muted-foreground text-sm mt-1">Step 2 of 3</p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {YEAR_GROUPS.map(yr => (
            <button key={yr} onClick={() => setRegYear(yr)}
              className={`py-4 rounded-xl border-2 font-semibold transition-all text-center ${
                regYear === yr ? 'border-primary bg-primary/10 text-primary' : 'border-border hover:border-primary/50'
              }`}>
              {yr}
            </button>
          ))}
        </div>
        {regError && <p className="text-sm text-destructive text-center">{regError}</p>}
        <Button className="w-full h-11 bg-[#0f1724] hover:bg-[#1a2740] text-white" disabled={!regYear}
          onClick={() => { if (regYear) { setRegError(''); setMode('reg-subjects'); } else setRegError('Please select your year group.'); }}>
          Next
        </Button>
      </div>
    );

    if (mode === 'reg-subjects') return (
      <div className="w-full max-w-sm space-y-4">
        <button onClick={() => { setMode('reg-year'); setRegError(''); }}
          className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors">
          <ChevronLeft className="w-4 h-4" /> Back
        </button>
        <div>
          <h2 className="text-2xl font-bold text-[#0f1724]">Your subjects</h2>
          <p className="text-muted-foreground text-sm mt-1">Step 3 of 3 — Select all that apply</p>
        </div>
        <Input placeholder="Search subjects…" value={subjectSearch}
          onChange={e => setSubjectSearch(e.target.value)} className="bg-white" />
        <div className="h-64 overflow-y-auto border rounded-lg p-3 space-y-1 bg-white">
          {filteredSubjects.map(s => (
            <button key={s} onClick={() => toggleSubject(s)}
              className={`w-full text-left px-3 py-2 rounded-md text-sm transition-colors flex items-center gap-2 ${
                regSubjects.includes(s) ? 'bg-primary/10 text-primary font-medium' : 'hover:bg-muted'
              }`}>
              <div className={`w-4 h-4 rounded border-2 shrink-0 flex items-center justify-center transition-colors ${
                regSubjects.includes(s) ? 'border-primary bg-primary' : 'border-border'
              }`}>
                {regSubjects.includes(s) && <CheckCircle2 className="w-3 h-3 text-white" />}
              </div>
              {s}
            </button>
          ))}
        </div>
        {regSubjects.length > 0 && (
          <p className="text-xs text-muted-foreground">{regSubjects.length} subject{regSubjects.length !== 1 ? 's' : ''} selected</p>
        )}
        {regError && (
          <div className="flex items-center gap-2 text-sm text-destructive bg-destructive/10 border border-destructive/20 rounded-lg px-3 py-2.5">
            <AlertCircle className="w-4 h-4 shrink-0" />{regError}
          </div>
        )}
        <Button className="w-full h-11 bg-[#0f1724] hover:bg-[#1a2740] text-white"
          onClick={handleFinish} disabled={regSubjects.length === 0}>
          Create Account
        </Button>
      </div>
    );

    return null;
  };

  return (
    <div className="min-h-screen flex">
      {/* Left panel */}
      <div className="hidden lg:flex lg:w-[45%] bg-[#0f1724] flex-col justify-between p-12 text-white">
        <div className="flex items-center gap-3">
          <img src={logoPath} alt="ExamPilot" className="w-10 h-10 rounded-xl object-cover" />
          <span className="text-xl font-semibold tracking-tight">ExamPilot</span>
        </div>
        <div className="space-y-8">
          <div className="space-y-4">
            <h1 className="text-4xl font-bold leading-tight">Smarter revision,<br />better results.</h1>
            <p className="text-white/60 text-lg leading-relaxed">
              Plan your revision, track your progress, and walk into every exam with confidence.
            </p>
          </div>
          <div className="space-y-5">
            <p className="text-white/50 text-sm">Students using ExamPilot see real results</p>
            <svg viewBox="0 0 260 115" className="w-full max-w-xs" fill="none" aria-hidden="true">
              <line x1="28" y1="96" x2="28" y2="6" stroke="#6b7280" strokeWidth="1.2" />
              <path d="M24,11 L28,4 L32,11" stroke="#6b7280" strokeWidth="1.2" strokeLinejoin="round" />
              <line x1="28" y1="96" x2="252" y2="96" stroke="#6b7280" strokeWidth="1.2" />
              <path d="M247,91 L254,96 L247,101" stroke="#6b7280" strokeWidth="1.2" strokeLinejoin="round" />
              <line x1="24" y1="72" x2="32" y2="72" stroke="#6b7280" strokeWidth="0.8" />
              <line x1="24" y1="48" x2="32" y2="48" stroke="#6b7280" strokeWidth="0.8" />
              <line x1="24" y1="24" x2="32" y2="24" stroke="#6b7280" strokeWidth="0.8" />
              <line x1="95"  y1="92" x2="95"  y2="100" stroke="#6b7280" strokeWidth="0.8" />
              <line x1="163" y1="92" x2="163" y2="100" stroke="#6b7280" strokeWidth="0.8" />
              <line x1="231" y1="92" x2="231" y2="100" stroke="#6b7280" strokeWidth="0.8" />
              <text x="248" y="111" fontSize="7.5" fill="#9ca3af" textAnchor="end">Time</text>
              <text x="12" y="8" fontSize="7.5" fill="#9ca3af" textAnchor="middle" dominantBaseline="middle" transform="rotate(-90,12,50)">Results</text>
              <path d="M28,93 C90,88 155,80 250,68" stroke="#6b7280" strokeWidth="1.8" strokeLinecap="round" />
              <path d="M28,93 C90,68 155,30 250,10" stroke="#3b82f6" strokeWidth="2.8" strokeLinecap="round" />
            </svg>
            <div className="flex gap-6">
              <div className="flex items-center gap-2">
                <div className="w-5 h-0.5 bg-blue-400 rounded-full" />
                <span className="text-xs text-white/60">With ExamPilot</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-5 h-0.5 bg-gray-500 rounded-full" />
                <span className="text-xs text-white/40">Without</span>
              </div>
            </div>
          </div>
        </div>
        <p className="text-white/30 text-sm">"Recommended by Teachers, Trusted by Parents, Loved by Students"</p>
      </div>

      {/* Right panel */}
      <div className="flex-1 flex items-center justify-center p-8 bg-[#f5f6fa]">
        {renderRight()}
      </div>
    </div>
  );
}
