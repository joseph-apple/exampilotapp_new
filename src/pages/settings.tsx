import { useState } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function Settings() {
  const { user, updateUser } = useAuth();
  const [displayName, setDisplayName] = useState(user?.displayName ?? '');
  const [yearGroup, setYearGroup] = useState(user?.yearGroup ?? '');
  const [saved, setSaved] = useState(false);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    await updateUser({ displayName: displayName.trim(), yearGroup });
    setSaved(true);
  };

  return (
    <div className="p-8 max-w-3xl mx-auto space-y-6">
      <h1 className="text-3xl font-bold">Settings</h1>
      <p className="text-muted-foreground">Your profile is stored in this browser and associated with your Auth0 account on this device.</p>
      <form onSubmit={save} className="max-w-md space-y-4">
        <div className="space-y-2"><Label>Name</Label><Input value={displayName} onChange={event => setDisplayName(event.target.value)} required /></div>
        <div className="space-y-2"><Label>Year group</Label><Input value={yearGroup} onChange={event => setYearGroup(event.target.value)} /></div>
        {saved && <p className="text-sm text-green-700">Profile saved on this device.</p>}
        <Button type="submit">Save profile</Button>
      </form>
    </div>
  );
}
