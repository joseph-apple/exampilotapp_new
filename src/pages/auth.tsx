import { useEffect, useState } from 'react';
import { useLocation } from 'wouter';
import { AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/hooks/use-auth';
import { SUBJECTS } from '@/lib/constants';

type Mode = 'signin' | 'signup';

export default function Auth() {
  const { user, isLoading, login, signup } = useAuth();
  const [, setLocation] = useLocation();
  const [mode, setMode] = useState<Mode>('signin');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [yearGroup, setYearGroup] = useState('');
  const [subjects, setSubjects] = useState<string[]>(['English Language', 'English Literature', 'Mathematics']);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isLoading && user) setLocation('/dashboard');
  }, [isLoading, user, setLocation]);

  const toggleSubject = (subject: string) => {
    setSubjects(current => current.includes(subject)
      ? current.filter(item => item !== subject)
      : [...current, subject]);
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');

    if (mode === 'signup') {
      if (!displayName.trim()) { setError('Please enter your name.'); return; }
      if (!yearGroup) { setError('Please select your year group.'); return; }
      if (subjects.length === 0) { setError('Please select at least one subject.'); return; }
    }

    setLoading(true);
    try {
      if (mode === 'signup') {
        await signup({ displayName: displayName.trim(), yearGroup, subjects }, email);
      } else {
        await login();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start Auth0 login. Please try again.');
      setLoading(false);
    }
  };

  if (isLoading) return <div className="min-h-screen flex items-center justify-center">Loading...</div>;

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#f5f6fa] p-6">
      <div className="w-full max-w-md rounded-2xl border bg-white p-8 shadow-sm">
        <h1 className="text-3xl font-bold text-[#0f1724]">
          {mode === 'signup' ? 'Create your account' : 'Welcome back'}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {mode === 'signup'
            ? 'Choose your study profile, then continue securely with Auth0.'
            : 'Sign in securely with Auth0 to continue to ExamPilot.'}
        </p>

        <form onSubmit={submit} className="mt-6 space-y-4">
          {mode === 'signup' && <>
            <div className="space-y-2">
              <Label>Your name</Label>
              <Input value={displayName} onChange={event => setDisplayName(event.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label>Email address (optional)</Label>
              <Input type="email" autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Year group</Label>
              <select className="h-10 w-full rounded-md border bg-white px-3 text-sm" value={yearGroup} onChange={event => setYearGroup(event.target.value)} required>
                <option value="">Select your year group</option>
                {['Year 7', 'Year 8', 'Year 9', 'Year 10', 'Year 11', 'Year 12', 'Year 13', 'Other'].map(year => <option key={year} value={year}>{year}</option>)}
              </select>
            </div>
            <div className="space-y-2">
              <Label>Subjects</Label>
              <div className="max-h-52 overflow-y-auto rounded-md border p-2">
                {SUBJECTS.ALL.map(subject => (
                  <label key={subject} className="flex items-center gap-2 p-2 text-sm">
                    <input type="checkbox" checked={subjects.includes(subject)} onChange={() => toggleSubject(subject)} />
                    {subject}
                  </label>
                ))}
              </div>
            </div>
          </>}

          {error && <div className="flex gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"><AlertCircle className="h-4 w-4 shrink-0" />{error}</div>}

          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? 'Connecting to Auth0…' : mode === 'signup' ? 'Continue to sign up' : 'Sign in with Auth0'}
          </Button>
        </form>

        <div className="mt-6 text-center text-sm">
          {mode === 'signup' ? (
            <p className="text-muted-foreground">Already have an account? <button type="button" className="text-blue-600 hover:underline" onClick={() => { setError(''); setMode('signin'); }}>Sign in</button></p>
          ) : (
            <p className="text-muted-foreground">Don't have an account? <button type="button" className="text-blue-600 hover:underline" onClick={() => { setError(''); setMode('signup'); }}>Create one</button></p>
          )}
        </div>
      </div>
    </div>
  );
}
