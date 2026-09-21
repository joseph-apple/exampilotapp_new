import { useEffect, useState } from 'react';
import { useLocation } from 'wouter';
import { supabase } from '@/lib/supabase';

export default function Settings() {
  const [, setLocation] = useLocation();
  const [error, setError] = useState('');

  useEffect(() => {
    if (!supabase) setError('Supabase is not configured.');
  }, []);

  return <div className="p-8 max-w-3xl mx-auto space-y-6"><h1 className="text-3xl font-bold">Settings</h1>{error && <p className="text-sm text-red-600">{error}</p>}<p className="text-muted-foreground">Your profile and account settings are managed securely through Supabase.</p><button className="text-blue-600 hover:underline" onClick={() => setLocation('/reset-password')}>Set a new password</button></div>;
}
