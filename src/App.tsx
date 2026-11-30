import { useEffect } from 'react';
import { Switch, Route, Router as WouterRouter, useLocation } from 'wouter';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import { AuthProvider, useAuth } from '@/hooks/use-auth';
import { TimerProvider } from '@/context/timer-context';
import { SidebarLayout } from '@/components/layout/sidebar-layout';

import Auth from '@/pages/auth';
import Onboarding from '@/pages/onboarding';
import ResetPasswordPage from '@/pages/reset-password';
import Dashboard from '@/pages/dashboard';
import Calendar from '@/pages/calendar';
import Notes from '@/pages/notes';
import PastPapers from '@/pages/past-papers';
import Timers from '@/pages/timers';
import Settings from '@/pages/settings';
import Export from '@/pages/export';
import Achievements from '@/pages/achievements';

const queryClient = new QueryClient();

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (!isLoading && !user) setLocation('/auth');
  }, [isLoading, user, setLocation]);

  if (isLoading) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  }

  if (!user) return null;
  return <>{children}</>;
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={Auth} />
      <Route path="/auth" component={Auth} />
      <Route path="/onboarding" component={Onboarding} />
      <Route path="/reset-password" component={ResetPasswordPage} />
      <Route path="/dashboard">
        <ProtectedRoute><SidebarLayout><Dashboard /></SidebarLayout></ProtectedRoute>
      </Route>
      <Route path="/calendar">
        <ProtectedRoute><SidebarLayout><Calendar /></SidebarLayout></ProtectedRoute>
      </Route>
      <Route path="/notes">
        <ProtectedRoute><SidebarLayout><Notes /></SidebarLayout></ProtectedRoute>
      </Route>
      <Route path="/past-papers">
        <ProtectedRoute><SidebarLayout><PastPapers /></SidebarLayout></ProtectedRoute>
      </Route>
      <Route path="/timers">
        <ProtectedRoute><SidebarLayout><Timers /></SidebarLayout></ProtectedRoute>
      </Route>
      <Route path="/settings">
        <ProtectedRoute><SidebarLayout><Settings /></SidebarLayout></ProtectedRoute>
      </Route>
      <Route path="/export">
        <ProtectedRoute><SidebarLayout><Export /></SidebarLayout></ProtectedRoute>
      </Route>
      <Route path="/achievements">
        <ProtectedRoute><SidebarLayout><Achievements /></SidebarLayout></ProtectedRoute>
      </Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AuthProvider>
          <TimerProvider>
            <WouterRouter base="">
              <Router />
            </WouterRouter>
            <Toaster />
          </TimerProvider>
        </AuthProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
