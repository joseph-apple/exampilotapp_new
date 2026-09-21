import { Switch, Route, Router as WouterRouter } from 'wouter';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import { AuthProvider } from '@/hooks/use-auth';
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

function Router() {
  return (
    <Switch>
      <Route path="/" component={Auth} />
      <Route path="/auth" component={Auth} />
      <Route path="/onboarding" component={Onboarding} />
      <Route path="/reset-password" component={ResetPasswordPage} />
      <Route path="/dashboard">
        <SidebarLayout><Dashboard /></SidebarLayout>
      </Route>
      <Route path="/calendar">
        <SidebarLayout><Calendar /></SidebarLayout>
      </Route>
      <Route path="/notes">
        <SidebarLayout><Notes /></SidebarLayout>
      </Route>
      <Route path="/past-papers">
        <SidebarLayout><PastPapers /></SidebarLayout>
      </Route>
      <Route path="/timers">
        <SidebarLayout><Timers /></SidebarLayout>
      </Route>
      <Route path="/settings">
        <SidebarLayout><Settings /></SidebarLayout>
      </Route>
      <Route path="/export">
        <SidebarLayout><Export /></SidebarLayout>
      </Route>
      <Route path="/achievements">
        <SidebarLayout><Achievements /></SidebarLayout>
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
