import { useState, useRef, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { useAuth } from '@/hooks/use-auth';
import { useLocation } from 'wouter';
import { Eye, EyeOff, CheckCircle2, Camera } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';

export default function Settings() {
  const { user, updateUser, logout } = useAuth();
  const [, setLocation] = useLocation();

  if (!user) return null;

  return <SettingsInner user={user} updateUser={updateUser} logout={logout} setLocation={setLocation} />;
}

function SettingsInner({
  user,
  updateUser,
  logout,
  setLocation,
}: {
  user: NonNullable<ReturnType<typeof useAuth>['user']>;
  updateUser: ReturnType<typeof useAuth>['updateUser'];
  logout: ReturnType<typeof useAuth>['logout'];
  setLocation: (to: string) => void;
}) {
  const [showChangePw, setShowChangePw] = useState(false);
  const [changePwCurrent, setChangePwCurrent] = useState('');
  const [changePwNew, setChangePwNew] = useState('');
  const [changePwConfirm, setChangePwConfirm] = useState('');
  const [changePwError, setChangePwError] = useState('');
  const [changePwOk, setChangePwOk] = useState(false);
  const [showCurPw, setShowCurPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);

  const [cropSrc, setCropSrc] = useState<string | null>(null);
  const [cropZoom, setCropZoom] = useState(1);
  const [cropRotate, setCropRotate] = useState(0);
  const cropCanvasRef = useRef<HTMLCanvasElement>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!cropSrc || !cropCanvasRef.current) return;
    const canvas = cropCanvasRef.current;
    const SIZE = 280;
    canvas.width = SIZE;
    canvas.height = SIZE;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const img = new Image();
    img.onload = () => {
      ctx.clearRect(0, 0, SIZE, SIZE);
      ctx.save();
      ctx.beginPath();
      ctx.arc(SIZE / 2, SIZE / 2, SIZE / 2, 0, Math.PI * 2);
      ctx.clip();
      ctx.translate(SIZE / 2, SIZE / 2);
      ctx.rotate((cropRotate * Math.PI) / 180);
      ctx.scale(cropZoom, cropZoom);
      const scale = Math.max(SIZE / img.width, SIZE / img.height);
      const w = img.width * scale;
      const h = img.height * scale;
      ctx.drawImage(img, -w / 2, -h / 2, w, h);
      ctx.restore();
    };
    img.src = cropSrc;
  }, [cropSrc, cropZoom, cropRotate]);

  const handleAvatarFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      setCropSrc(ev.target?.result as string);
      setCropZoom(1);
      setCropRotate(0);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSaveCrop = () => {
    if (!cropCanvasRef.current) return;
    const dataUrl = cropCanvasRef.current.toDataURL('image/jpeg', 0.88);
    updateUser({ avatar: dataUrl });
    setCropSrc(null);
  };

  const handleChangePassword = async () => {
    setChangePwError('');
    setChangePwOk(false);

    if (!changePwCurrent && !isSupabaseConfigured) {
      if (!changePwCurrent || !changePwNew || !changePwConfirm) {
        setChangePwError('All fields are required.');
        return;
      }
    }

    if (changePwNew.length < 6) {
      setChangePwError('New password must be at least 6 characters.');
      return;
    }

    if (changePwNew !== changePwConfirm) {
      setChangePwError('New passwords do not match.');
      return;
    }

    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.auth.updateUser({ password: changePwNew });
      if (error) {
        setChangePwError(error.message);
        return;
      }
      setChangePwOk(true);
      setChangePwCurrent('');
      setChangePwNew('');
      setChangePwConfirm('');
      setTimeout(() => {
        setShowChangePw(false);
        setChangePwOk(false);
      }, 1500);
      return;
    }

    const allUsers: Array<{ id: string; password: string }> = JSON.parse(
      localStorage.getItem('exampilot_all_users') || '[]',
    );
    const idx = allUsers.findIndex(u => u.id === user.id && u.password === changePwCurrent);
    if (idx === -1) {
      setChangePwError('Current password is incorrect.');
      return;
    }
    allUsers[idx].password = changePwNew;
    localStorage.setItem('exampilot_all_users', JSON.stringify(allUsers));
    setChangePwOk(true);
    setChangePwCurrent('');
    setChangePwNew('');
    setChangePwConfirm('');
    setTimeout(() => {
      setShowChangePw(false);
      setChangePwOk(false);
    }, 1500);
  };

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-8 animate-in fade-in">
      <h1 className="text-3xl font-bold">Settings</h1>

      <div className="grid gap-8">
        <Card>
          <CardHeader><CardTitle>Profile</CardTitle></CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center gap-6">
              <div className="relative shrink-0">
                <div className="w-20 h-20 rounded-full bg-primary/10 border-2 border-muted overflow-hidden flex items-center justify-center">
                  {user.avatar ? (
                    <img src={user.avatar} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-2xl font-bold text-primary">
                      {user.displayName.charAt(0).toUpperCase()}
                    </span>
                  )}
                </div>
                <button
                  onClick={() => avatarInputRef.current?.click()}
                  className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-md hover:bg-primary/90 transition-colors"
                  title="Upload photo"
                >
                  <Camera className="w-3.5 h-3.5" />
                </button>
              </div>
              <div>
                <p className="font-medium text-sm">Profile photo</p>
                <p className="text-xs text-muted-foreground mt-0.5">JPG, PNG or WebP</p>
                <input ref={avatarInputRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarFile} />
                <div className="flex gap-2 mt-2">
                  <Button variant="outline" size="sm" onClick={() => avatarInputRef.current?.click()}>Upload Photo</Button>
                  {user.avatar && (
                    <Button variant="ghost" size="sm" className="text-muted-foreground"
                      onClick={() => updateUser({ avatar: undefined })}>Remove</Button>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Display Name</Label>
              <Input value={user.displayName} maxLength={25}
                onChange={e => updateUser({ displayName: e.target.value })} />
              <p className="text-xs text-muted-foreground text-right">{user.displayName.length}/25</p>
            </div>

            <div className="space-y-2">
              <Label>Year Group</Label>
              <Input value={user.yearGroup}
                onChange={e => updateUser({ yearGroup: e.target.value, yearGroupSetAt: new Date().toISOString() })} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Account</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <Button variant="outline" className="w-full sm:w-auto"
              onClick={() => { setShowChangePw(true); setChangePwError(''); setChangePwOk(false); setChangePwCurrent(''); setChangePwNew(''); setChangePwConfirm(''); }}>
              Change Password
            </Button>
            <div className="pt-4 border-t flex flex-col sm:flex-row gap-4">
              <Button variant="secondary" onClick={async () => { await logout(); setLocation('/auth'); }}>Sign Out</Button>
              <Button variant="destructive"
                onClick={() => {
                  if (confirm('Are you sure? This permanently deletes all your data and cannot be undone.')) {
                    window.localStorage.clear();
                    window.location.href = '/';
                  }
                }}>
                Clear All Data
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <Dialog open={!!cropSrc} onOpenChange={open => { if (!open) setCropSrc(null); }}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Crop Photo</DialogTitle></DialogHeader>
          <div className="space-y-6 py-2">
            <div className="flex justify-center">
              <canvas ref={cropCanvasRef} className="rounded-full border-2 border-muted" style={{ width: 280, height: 280 }} />
            </div>
            <div className="space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-xs text-muted-foreground">Zoom</Label>
                  <span className="text-xs text-muted-foreground">{cropZoom.toFixed(1)}×</span>
                </div>
                <input type="range" min="0.5" max="3" step="0.05" value={cropZoom}
                  onChange={e => setCropZoom(parseFloat(e.target.value))} className="w-full accent-primary" />
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-xs text-muted-foreground">Rotate</Label>
                  <span className="text-xs text-muted-foreground">{cropRotate}°</span>
                </div>
                <input type="range" min="0" max="360" step="1" value={cropRotate}
                  onChange={e => setCropRotate(parseInt(e.target.value))} className="w-full accent-primary" />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCropSrc(null)}>Cancel</Button>
            <Button onClick={handleSaveCrop}>Save Photo</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showChangePw} onOpenChange={setShowChangePw}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Change Password</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            {!isSupabaseConfigured && (
              <div className="space-y-2">
                <Label>Current password</Label>
                <div className="relative">
                  <Input type={showCurPw ? 'text' : 'password'} value={changePwCurrent}
                    onChange={e => setChangePwCurrent(e.target.value)} placeholder="Enter current password" className="pr-10" />
                  <button type="button" onClick={() => setShowCurPw(v => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                    {showCurPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}
            <div className="space-y-2">
              <Label>New password</Label>
              <div className="relative">
                <Input type={showNewPw ? 'text' : 'password'} value={changePwNew}
                  onChange={e => setChangePwNew(e.target.value)} placeholder="At least 6 characters" className="pr-10" />
                <button type="button" onClick={() => setShowNewPw(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                  {showNewPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Confirm new password</Label>
              <Input type="password" value={changePwConfirm}
                onChange={e => setChangePwConfirm(e.target.value)} placeholder="Re-enter new password" />
            </div>
            {changePwError && <p className="text-sm text-destructive">{changePwError}</p>}
            {changePwOk && (
              <div className="flex items-center gap-2 text-sm text-green-600">
                <CheckCircle2 className="w-4 h-4" /> Password changed successfully!
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowChangePw(false)}>Cancel</Button>
            <Button onClick={handleChangePassword} disabled={changePwOk}>Change Password</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
