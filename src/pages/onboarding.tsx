import { useState, useEffect, useRef } from 'react';
import { useLocation } from 'wouter';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { SUBJECTS } from '@/lib/constants';
import { useAuth } from '@/hooks/use-auth';
import { Checkbox } from '@/components/ui/checkbox';
import { useSendVerificationCode, useVerifyCode } from '@/lib/api';
import { AlertCircle, Eye, EyeOff, CheckCircle2, ChevronRight } from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';

// Logo served from public/assets/
const logoPath = '/assets/exampilot-logo.png';

const MONTHS = ['Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];

const performanceData = MONTHS.map((month, i) => ({
  month,
  without: Math.round(42 + i * 2),
  with: Math.round(44 + i * 6),
}));

function Confetti() {
  const pieces = Array.from({ length: 60 }, (_, i) => ({
    id: i,
    color: ['#3b82f6', '#1d4ed8', '#60a5fa', '#93c5fd', '#bfdbfe', '#ffffff', '#fbbf24'][i % 7],
    left: `${Math.random() * 100}%`,
    delay: `${Math.random() * 1.5}s`,
    duration: `${2 + Math.random() * 2}s`,
    size: `${6 + Math.random() * 8}px`,
  }));

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-50">
      {pieces.map(p => (
        <div
          key={p.id}
          className="absolute top-0 confetti-piece"
          style={{
            left: p.left,
            width: p.size,
            height: p.size,
            backgroundColor: p.color,
            borderRadius: p.id % 3 === 0 ? '50%' : '2px',
            animationDelay: p.delay,
            animationDuration: p.duration,
          }}
        />
      ))}
    </div>
  );
}

export default function Onboarding() {
  // Steps: 1=Create account, 2=Year group, 3=Subjects, 4=Graph, 5=Welcome
  const [step, setStep] = useState(1);
  const [, setLocation] = useLocation();
  const { login, user } = useAuth();

  const [yearGroup, setYearGroup] = useState('');
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>([
    'English Language', 'English Literature', 'Mathematics', 'Combined Science',
  ]);
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [otp, setOtp] = useState('');
  const [showOtp, setShowOtp] = useState(false);
  const [devCode, setDevCode] = useState('');
  const [otpToken, setOtpToken] = useState('');
  const [formError, setFormError] = useState('');
  const [subjectSearch, setSubjectSearch] = useState('');
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);
  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', '']);

  // Pending user to login after onboarding completes
  const [pendingUser, setPendingUser] = useState<{
    id: string; email: string; displayName: string; yearGroup: string; subjects: string[];
  } | null>(null);

  const sendCodeMutation = useSendVerificationCode();
  const verifyCodeMutation = useVerifyCode();

  useEffect(() => {
    if (user) { setLocation('/dashboard'); return; }
    const done = window.localStorage.getItem('exampilot_onboarding_done');
    if (done) { setLocation('/auth'); }
  }, [user, setLocation]);

  const handleNext = () => { setFormError(''); setStep(s => s + 1); };

  const CORE_SUBJECTS = ['English Language', 'English Literature', 'Mathematics'];

  const toggleSubject = (subject: string) => {
    if (CORE_SUBJECTS.includes(subject)) return;
    if (subject === 'Combined Science') {
      setSelectedSubjects(prev => [
        ...prev.filter(s => !['Biology', 'Chemistry', 'Physics'].includes(s)),
        'Combined Science',
      ]);
      return;
    }
    if (['Biology', 'Chemistry', 'Physics'].includes(subject)) {
      setSelectedSubjects(prev => {
        const next = prev.filter(s => s !== 'Combined Science');
        return next.includes(subject) ? next.filter(s => s !== subject) : [...next, subject];
      });
      return;
    }
    setSelectedSubjects(prev =>
      prev.includes(subject) ? prev.filter(s => s !== subject) : [...prev, subject],
    );
  };

  const handleOtpDigit = (idx: number, val: string) => {
    if (!/^\d?$/.test(val)) return;
    const next = [...otpDigits];
    next[idx] = val;
    setOtpDigits(next);
    setOtp(next.join(''));
    if (val && idx < 5) otpRefs.current[idx + 1]?.focus();
  };

  const handleOtpKeyDown = (idx: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpDigits[idx] && idx > 0) {
      otpRefs.current[idx - 1]?.focus();
    }
  };

  const handleAccountCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!showOtp) {
      if (!displayName.trim()) { setFormError('Please enter your display name.'); return; }
      if (password.length < 8) { setFormError('Password must be at least 8 characters.'); return; }
      if (password !== confirmPassword) { setFormError('Passwords do not match.'); return; }

      const existing = JSON.parse(window.localStorage.getItem('exampilot_all_users') || '[]');
      if (existing.some((u: { email: string }) => u.email.toLowerCase() === email.toLowerCase())) {
        setFormError('An account with that email already exists. Sign in instead.');
        return;
      }

      sendCodeMutation.mutate({ data: { email } }, {
        onSuccess: (res) => {
          setShowOtp(true);
          if (res.token) setOtpToken(res.token);
          if (res.devCode) setDevCode(res.devCode);
        },
        onError: (err: unknown) => {
          const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
          setFormError(msg || 'Failed to send verification code. Please check your email address.');
        },
      });
    } else {
      const code = otpDigits.join('');
      if (code.length < 6) { setFormError('Please enter all 6 digits of your verification code.'); return; }

      verifyCodeMutation.mutate({ data: { email, code, token: otpToken } }, {
        onSuccess: (res) => {
          if (res.valid) {
            const newUser = {
              id: Date.now().toString(),
              email,
              displayName: displayName.trim(),
              yearGroup: '',
              subjects: [],
              yearGroupSetAt: new Date().toISOString(),
            };
            // Save user with placeholder year/subjects — updated after next steps
            const allUsers = JSON.parse(window.localStorage.getItem('exampilot_all_users') || '[]');
            window.localStorage.setItem(
              'exampilot_all_users',
              JSON.stringify([...allUsers, { ...newUser, password }]),
            );
            setPendingUser(newUser);
            handleNext(); // go to year selection
          }
        },
        onError: (err: unknown) => {
          const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
          setFormError(msg || 'Invalid or expired code. Please try again.');
        },
      });
    }
  };

  // Called once subjects are confirmed — save everything and log in
  const finishOnboarding = () => {
    if (!pendingUser) return;
    const fullUser = {
      ...pendingUser,
      yearGroup,
      subjects: selectedSubjects,
      yearGroupSetAt: new Date().toISOString(),
    };

    // Update the stored user record
    const allUsers: Array<{ id: string; email: string; password: string }> = JSON.parse(
      window.localStorage.getItem('exampilot_all_users') || '[]',
    );
    const updated = allUsers.map(u => u.id === fullUser.id ? { ...u, ...fullUser } : u);
    window.localStorage.setItem('exampilot_all_users', JSON.stringify(updated));

    login(fullUser);
    window.localStorage.setItem('exampilot_onboarding_done', 'true');
    handleNext(); // go to graph
  };

  const filteredSubjects = (subjects: string[]) =>
    subjectSearch
      ? subjects.filter(s => s.toLowerCase().includes(subjectSearch.toLowerCase()))
      : subjects;

  const renderStep = () => {
    switch (step) {

      // ── STEP 1: Create account ────────────────────────────────────────
      case 1:
        return (
          <div className="space-y-6 max-w-md mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500 w-full">
            <div className="text-center space-y-2">
              <h1 className="text-3xl font-bold text-[#0f1724]">
                {showOtp ? 'Check your email' : 'Create your account'}
              </h1>
              <p className="text-muted-foreground text-sm">
                {showOtp
                  ? `We sent a 6-digit code to ${email}`
                  : 'Get started with ExamPilot — it only takes a minute.'}
              </p>
            </div>

            <Card className="shadow-md border-0">
              <CardContent className="pt-6 pb-6">
                <form onSubmit={handleAccountCreate} className="space-y-4">
                  {!showOtp ? (
                    <>
                      <div className="space-y-2">
                        <Label htmlFor="displayName">Your name</Label>
                        <Input
                          id="displayName"
                          placeholder="e.g. Alex"
                          value={displayName}
                          maxLength={25}
                          onChange={e => { setDisplayName(e.target.value); setFormError(''); }}
                          required
                          className="h-11"
                        />
                        <p className="text-xs text-muted-foreground text-right">{displayName.length}/25</p>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="email">Email address</Label>
                        <Input
                          id="email"
                          type="email"
                          placeholder="you@example.com"
                          value={email}
                          onChange={e => { setEmail(e.target.value); setFormError(''); }}
                          required
                          className="h-11"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="password">Password</Label>
                        <div className="relative">
                          <Input
                            id="password"
                            type={showPassword ? 'text' : 'password'}
                            placeholder="At least 8 characters"
                            value={password}
                            onChange={e => { setPassword(e.target.value); setFormError(''); }}
                            required
                            className="h-11 pr-10"
                          />
                          <button
                            type="button"
                            tabIndex={-1}
                            onClick={() => setShowPassword(v => !v)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                          >
                            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="confirmPassword">Confirm password</Label>
                        <Input
                          id="confirmPassword"
                          type="password"
                          placeholder="Re-enter your password"
                          value={confirmPassword}
                          onChange={e => { setConfirmPassword(e.target.value); setFormError(''); }}
                          required
                          className="h-11"
                        />
                      </div>

                      {formError && (
                        <div className="flex items-center gap-2 text-sm text-destructive bg-destructive/10 border border-destructive/20 rounded-lg px-3 py-2.5">
                          <AlertCircle className="w-4 h-4 shrink-0" />
                          {formError}
                        </div>
                      )}

                      <Button
                        type="submit"
                        className="w-full h-11 bg-[#0f1724] hover:bg-[#1a2740] text-white"
                        disabled={sendCodeMutation.isPending}
                      >
                        {sendCodeMutation.isPending ? 'Checking email...' : 'Create Account'}
                      </Button>
                    </>
                  ) : (
                    <>
                      <div className="space-y-3">
                        <Label>Verification code</Label>
                        <div className="flex gap-2 justify-center">
                          {otpDigits.map((digit, i) => (
                            <input
                              key={i}
                              ref={el => { otpRefs.current[i] = el; }}
                              type="text"
                              inputMode="numeric"
                              maxLength={1}
                              value={digit}
                              onChange={e => handleOtpDigit(i, e.target.value)}
                              onKeyDown={e => handleOtpKeyDown(i, e)}
                              onPaste={i === 0 ? (e) => {
                                const text = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
                                const digits = text.split('');
                                const next = ['', '', '', '', '', ''];
                                digits.forEach((d, idx) => { next[idx] = d; });
                                setOtpDigits(next);
                                setOtp(next.join(''));
                                e.preventDefault();
                              } : undefined}
                              className="w-11 h-14 text-center text-xl font-bold border-2 rounded-xl bg-background focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all"
                            />
                          ))}
                        </div>
                        <p className="text-xs text-center text-muted-foreground">
                          Didn't receive it?{' '}
                          <button
                            type="button"
                            className="text-blue-600 hover:underline"
                            onClick={() => { setShowOtp(false); setOtpDigits(['', '', '', '', '', '']); setOtp(''); setDevCode(''); setFormError(''); }}
                          >
                            Go back and resend
                          </button>
                        </p>
                        {devCode && (
                          <div className="flex items-center gap-2 text-xs text-blue-700 bg-blue-50 border border-blue-200 rounded-lg px-3 py-2.5">
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                            Your verification code is: <span className="font-mono font-bold tracking-widest">{devCode}</span>
                          </div>
                        )}
                      </div>

                      {formError && (
                        <div className="flex items-center gap-2 text-sm text-destructive bg-destructive/10 border border-destructive/20 rounded-lg px-3 py-2.5">
                          <AlertCircle className="w-4 h-4 shrink-0" />
                          {formError}
                        </div>
                      )}

                      <Button
                        type="submit"
                        className="w-full h-11 bg-[#0f1724] hover:bg-[#1a2740] text-white"
                        disabled={verifyCodeMutation.isPending || otp.length < 6}
                      >
                        {verifyCodeMutation.isPending ? 'Verifying...' : 'Verify & Continue'}
                      </Button>
                    </>
                  )}
                </form>
              </CardContent>
            </Card>

            <p className="text-center text-sm text-muted-foreground">
              Already have an account?{' '}
              <button
                onClick={() => setLocation('/auth')}
                className="text-blue-600 hover:text-blue-700 font-medium hover:underline"
              >
                Sign in
              </button>
            </p>
          </div>
        );

      // ── STEP 2: Year group ────────────────────────────────────────────
      case 2:
        return (
          <div className="space-y-8 max-w-lg mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="text-center space-y-2">
              <p className="text-sm font-medium text-blue-600 uppercase tracking-widest">Almost there</p>
              <h1 className="text-3xl font-bold text-[#0f1724]">What year are you in?</h1>
              <p className="text-muted-foreground">This helps us tailor your revision timeline and content.</p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              {[
                { label: 'Year 10', sub: 'GCSE — 2 years to go' },
                { label: 'Year 11', sub: 'GCSE — exams this year' },
                { label: 'Year 12', sub: 'A-Level — 2 years to go' },
                { label: 'Year 13', sub: 'A-Level — exams this year' },
              ].map(({ label, sub }) => (
                <button
                  key={label}
                  onClick={() => { setYearGroup(label); setTimeout(handleNext, 250); }}
                  className={`group relative p-6 rounded-2xl border-2 text-left transition-all duration-200 bg-white shadow-sm hover:shadow-md hover:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-400 ${
                    yearGroup === label ? 'border-blue-500 ring-2 ring-blue-200 bg-blue-50' : 'border-border'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-xl font-bold text-[#0f1724]">{label}</p>
                      <p className="text-sm text-muted-foreground mt-1">{sub}</p>
                    </div>
                    <ChevronRight className="w-5 h-5 text-muted-foreground group-hover:text-blue-500 transition-colors mt-0.5" />
                  </div>
                </button>
              ))}
            </div>
          </div>
        );

      // ── STEP 3: Subjects ──────────────────────────────────────────────
      case 3:
        return (
          <div className="space-y-6 max-w-3xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500 w-full">
            <div className="text-center space-y-2">
              <p className="text-sm font-medium text-blue-600 uppercase tracking-widest">Almost there</p>
              <h1 className="text-3xl font-bold text-[#0f1724]">Which subjects do you study?</h1>
              <p className="text-muted-foreground">Select everything you're taking exams for this year.</p>
            </div>

            <Input
              placeholder="Search subjects..."
              value={subjectSearch}
              onChange={e => setSubjectSearch(e.target.value)}
              className="bg-white max-w-sm mx-auto"
            />

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-h-[46vh] overflow-y-auto p-1 pr-2">
              {Object.entries(SUBJECTS).map(([category, subjects]) => {
                const visible = filteredSubjects(subjects);
                if (!visible.length) return null;
                return (
                  <div key={category} className="space-y-2">
                    <h4 className="font-semibold text-xs text-muted-foreground uppercase tracking-widest">{category}</h4>
                    <div className="space-y-1.5">
                      {visible.map(subject => {
                        const isCore = CORE_SUBJECTS.includes(subject);
                        const checked = selectedSubjects.includes(subject);
                        return (
                          <label
                            key={subject}
                            className={`flex items-center gap-2.5 px-3 py-2 rounded-lg cursor-pointer transition-colors ${
                              isCore ? 'opacity-70 cursor-not-allowed' : 'hover:bg-blue-50'
                            } ${checked && !isCore ? 'bg-blue-50' : ''}`}
                          >
                            <Checkbox
                              id={subject}
                              checked={checked}
                              disabled={isCore}
                              onCheckedChange={() => toggleSubject(subject)}
                              className="shrink-0"
                            />
                            <span className="text-sm leading-none select-none">
                              {subject}
                              {isCore && <span className="ml-1.5 text-[10px] text-blue-500 font-medium">required</span>}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between border-t pt-4">
              <span className="text-sm text-muted-foreground">
                <span className="font-semibold text-foreground">{selectedSubjects.length}</span> subjects selected
              </span>
              <Button onClick={finishOnboarding} className="bg-[#0f1724] hover:bg-[#1a2740]">
                Continue
              </Button>
            </div>
          </div>
        );

      // ── STEP 4: Performance graph ─────────────────────────────────────
      case 4:
        return (
          <div className="space-y-8 max-w-xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500 text-center w-full">
            <div className="space-y-2">
              <h1 className="text-2xl font-bold text-[#0f1724]">Students using ExamPilot improve over time</h1>
              <p className="text-muted-foreground text-sm">Here's what consistent, planned revision can look like.</p>
            </div>

            <Card className="shadow-md border-0">
              <CardContent className="pt-6 pb-4 px-4">
                <ResponsiveContainer width="100%" height={200}>
                  <AreaChart data={performanceData} margin={{ top: 4, right: 4, bottom: 0, left: -24 }}>
                    <defs>
                      <linearGradient id="colorWith" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.2} />
                        <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="colorWithout" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#9ca3af" stopOpacity={0.15} />
                        <stop offset="95%" stopColor="#9ca3af" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="month" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
                    <YAxis hide domain={[30, 105]} />
                    <Tooltip
                      contentStyle={{ borderRadius: 8, fontSize: 12, border: '1px solid #e5e7eb', padding: '6px 10px' }}
                      formatter={(val: number, name: string) => [
                        `${val}%`,
                        name === 'with' ? 'With ExamPilot' : 'Without ExamPilot',
                      ]}
                    />
                    <Legend
                      formatter={(value) => value === 'with' ? 'With ExamPilot' : 'Without ExamPilot'}
                      wrapperStyle={{ fontSize: 12, paddingTop: 10 }}
                    />
                    <Area type="monotone" dataKey="without" stroke="#9ca3af" strokeWidth={2} fill="url(#colorWithout)" dot={false} />
                    <Area type="monotone" dataKey="with" stroke="#3b82f6" strokeWidth={2.5} fill="url(#colorWith)" dot={false} />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Button
              size="lg"
              className="w-full bg-[#0f1724] hover:bg-[#1a2740] text-white h-12 text-base"
              onClick={handleNext}
            >
              Go to Dashboard
            </Button>
          </div>
        );

      // ── STEP 5: Welcome ───────────────────────────────────────────────
      case 5:
        return (
          <>
            <Confetti />
            <div className="space-y-8 max-w-lg mx-auto animate-in zoom-in duration-700 text-center">
              <img src={logoPath} alt="ExamPilot" className="w-24 h-24 mx-auto rounded-3xl shadow-2xl shadow-blue-900/30" />
              <div className="space-y-3">
                <h1 className="text-4xl font-bold text-[#0f1724]">Welcome to ExamPilot!</h1>
                <p className="text-xl text-muted-foreground leading-relaxed">
                  Recommended by Teachers.<br />Trusted by Parents.<br />Loved by Students.
                </p>
              </div>
              <Button
                size="lg"
                className="px-12 text-lg rounded-full bg-[#0f1724] hover:bg-[#1a2740] h-14 shadow-xl shadow-blue-900/20"
                onClick={() => setLocation('/dashboard')}
              >
                Go to Dashboard
              </Button>
            </div>
          </>
        );

      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-[#f5f6fa] flex flex-col">
      <header className="flex items-center justify-between px-6 py-4">
        <div className="flex items-center gap-2.5">
          <img src={logoPath} alt="ExamPilot" className="w-8 h-8 rounded-lg" />
          <span className="font-semibold text-[#0f1724]">ExamPilot</span>
        </div>
        {step === 1 && (
          <button
            onClick={() => setLocation('/auth')}
            className="text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            Already have an account? <span className="text-blue-600 font-medium">Sign in</span>
          </button>
        )}
      </header>

      <div className="flex-1 flex flex-col items-center justify-start pt-6 pb-4 px-4 overflow-y-auto min-h-0">
        {renderStep()}
      </div>

      {/* Progress dots — only during setup steps 2–3 */}
      {step >= 2 && step <= 3 && (
        <div className="pb-8 flex justify-center gap-2">
          {[2, 3].map(i => (
            <div
              key={i}
              className={`rounded-full transition-all duration-300 ${
                i === step ? 'w-6 h-1.5 bg-blue-600' : i < step ? 'w-1.5 h-1.5 bg-blue-300' : 'w-1.5 h-1.5 bg-gray-300'
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
