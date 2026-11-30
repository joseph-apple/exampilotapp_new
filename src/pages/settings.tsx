import { useState } from 'react';
import { useLocation } from 'wouter';
import { AlertCircle, CheckCircle2, KeyRound } from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { SUBJECTS } from '@/lib/constants';

const YEAR_GROUPS = ['Year 7', 'Year 8', 'Year 9', 'Year 10', 'Year 11', 'Year 12', 'Year 13', 'Other'];

export default function Settings() {
  const { user, updateUser } = useAuth();
  const [, setLocation] = useLocation();
  const [displayName, setDisplayName] = useState(user?.displayName ?? '');
  const [yearGroup, setYearGroup] = useState(user?.yearGroup ?? '');
  const [subjects, setSubjects] = useState<string[]>(user?.subjects ?? []);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  const toggleSubject = (subject: string) => {
    setSubjects(current => current.includes(subject)
      ? current.filter(item => item !== subject)
      : [...current, subject]);
    setSaved(false);
  };

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setSaved(false);

    if (!displayName.trim()) {
      setError('Please enter your name.');
      return;
    }
    if (!yearGroup) {
      setError('Please select your year group.');
      return;
    }
    if (subjects.length === 0) {
      setError('Please select at least one subject.');
      return;
    }

    setSaving(true);
    try {
      await updateUser({ displayName: displayName.trim(), yearGroup, subjects });
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save your profile. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-8 max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Settings</h1>
        <p className="mt-1 text-muted-foreground">
          Update your study profile. Profile details are saved in this browser and associated with your Auth0 account on this device.
        </p>
      </div>

      <form onSubmit={save} className="max-w-xl space-y-6">
        <div className="space-y-2">
          <Label htmlFor="display-name">Name</Label>
          <Input id="display-name" value={displayName} onChange={event => { setDisplayName(event.target.value); setSaved(false); }} required />
        </div>

        <div className="space-y-2">
          <Label htmlFor="year-group">Year group</Label>
          <select
            id="year-group"
            className="h-10 w-full rounded-md border bg-white px-3 text-sm"
            value={yearGroup}
            onChange={event => { setYearGroup(event.target.value); setSaved(false); }}
            required
          >
            <option value="">Select your year group</option>
            {YEAR_GROUPS.map(year => <option key={year} value={year}>{year}</option>)}
          </select>
        </div>

        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">Subjects</legend>
          <p className="text-sm text-muted-foreground">Choose at least one subject.</p>
          <div className="max-h-72 overflow-y-auto rounded-md border p-2">
            {SUBJECTS.ALL.map(subject => (
              <label key={subject} className="flex cursor-pointer items-center gap-2 p-2 text-sm">
                <input
                  type="checkbox"
                  checked={subjects.includes(subject)}
                  onChange={() => toggleSubject(subject)}
                  className="h-4 w-4"
                />
                {subject}
              </label>
            ))}
          </div>
        </fieldset>

        {error && (
          <div role="alert" className="flex gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0" />{error}
          </div>
        )}
        {saved && (
          <p role="status" className="flex items-center gap-2 text-sm text-green-700">
            <CheckCircle2 className="h-4 w-4" />Profile saved on this device.
          </p>
        )}

        <Button type="submit" disabled={saving}>
          {saving ? 'Saving…' : 'Save profile'}
        </Button>
      </form>

      <section className="max-w-xl border-t pt-6 space-y-3">
        <div>
          <h2 className="text-xl font-semibold">Password</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Passwords are managed securely by Auth0. Continue to the Auth0 sign-in page and choose “Forgot password?”.
          </p>
        </div>
        <Button type="button" variant="outline" onClick={() => setLocation('/reset-password')}>
          <KeyRound className="mr-2 h-4 w-4" />Reset password
        </Button>
      </section>
    </div>
  );
}
