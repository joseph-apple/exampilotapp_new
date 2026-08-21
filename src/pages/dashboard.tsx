import React from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { useExamData } from "@/hooks/use-exam-data";
import { format, differenceInDays, isAfter, startOfDay } from "date-fns";
import { Calendar, Clock, FileCheck2, BookOpen } from "lucide-react";
import { useLocation } from 'wouter';

function fmtHours(seconds: number): string {
  const h = seconds / 3600;
  if (h < 0.1) return '0 hrs';
  if (h < 10) return `${h.toFixed(1)} hrs`;
  return `${Math.round(h)} hrs`;
}

export default function Dashboard() {
  const { user } = useAuth();
  const { exams, papers, sessions } = useExamData();
  const [, setLocation] = useLocation();

  if (!user) return null;

  const today = startOfDay(new Date());
  const upcomingExams = [...exams]
    .filter(e => isAfter(new Date(e.date), today) || format(new Date(e.date), 'yyyy-MM-dd') === format(today, 'yyyy-MM-dd'))
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .slice(0, 3);

  const totalSessions = sessions.length;
  const totalSeconds = sessions.reduce((sum, s) => sum + s.durationSeconds, 0);

  const secondsBySubject: Record<string, number> = {};
  for (const s of sessions) {
    secondsBySubject[s.subject] = (secondsBySubject[s.subject] ?? 0) + s.durationSeconds;
  }
  const maxSubjectSeconds = Math.max(1, ...Object.values(secondsBySubject));
  const displaySubjects = user.subjects.slice(0, 5);

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-end justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Welcome back, {user.displayName}!</h1>
          <p className="text-muted-foreground mt-1">{format(new Date(), 'EEEE, do MMMM yyyy')}</p>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" onClick={() => setLocation('/timers')}>Start Timer</Button>
          <Button onClick={() => setLocation('/past-papers')}>Log Past Paper</Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6 flex items-center gap-4">
            <div className="p-3 bg-primary/10 rounded-lg text-primary"><BookOpen className="w-6 h-6" /></div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Study Sessions</p>
              <h3 className="text-2xl font-bold">{totalSessions}</h3>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6 flex items-center gap-4">
            <div className="p-3 bg-primary/10 rounded-lg text-primary"><Clock className="w-6 h-6" /></div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Hours Studied</p>
              <h3 className="text-2xl font-bold">{fmtHours(totalSeconds)}</h3>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6 flex items-center gap-4">
            <div className="p-3 bg-primary/10 rounded-lg text-primary"><FileCheck2 className="w-6 h-6" /></div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Papers Completed</p>
              <h3 className="text-2xl font-bold">{papers.length}</h3>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6 flex items-center gap-4">
            <div className="p-3 bg-primary/10 rounded-lg text-primary"><Calendar className="w-6 h-6" /></div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Upcoming Exams</p>
              <h3 className="text-2xl font-bold">{upcomingExams.length}</h3>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="col-span-2 space-y-4">
          <h2 className="text-xl font-bold">Subject Progress</h2>
          <Card>
            <CardContent className="p-6 space-y-6">
              {displaySubjects.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">Add subjects in Settings to track your progress.</p>
              ) : totalSessions === 0 ? (
                <div className="text-center py-4 space-y-2">
                  <p className="text-sm text-muted-foreground">No study sessions logged yet.</p>
                  <Button variant="link" className="text-sm" onClick={() => setLocation('/timers')}>
                    Start a timer to track your revision time
                  </Button>
                </div>
              ) : (
                displaySubjects.map(subject => {
                  const subjectSecs = secondsBySubject[subject] ?? 0;
                  const barWidth = maxSubjectSeconds > 0 ? (subjectSecs / maxSubjectSeconds) * 100 : 0;
                  return (
                    <div key={subject} className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="font-medium">{subject}</span>
                        <span className="text-muted-foreground">{fmtHours(subjectSecs)}</span>
                      </div>
                      <div className="h-2 w-full bg-secondary rounded-full overflow-hidden">
                        <div className="h-full bg-primary rounded-full transition-all duration-700" style={{ width: `${barWidth}%` }} />
                      </div>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <h2 className="text-xl font-bold">Upcoming Exams</h2>
          <div className="space-y-4">
            {upcomingExams.length === 0 ? (
              <Card>
                <CardContent className="p-6 text-center text-muted-foreground py-12">
                  <p>No upcoming exams logged.</p>
                  <Button variant="link" className="mt-2" onClick={() => setLocation('/calendar')}>Add an exam</Button>
                </CardContent>
              </Card>
            ) : (
              upcomingExams.map(exam => {
                const days = differenceInDays(new Date(exam.date), today);
                return (
                  <Card key={exam.id}>
                    <CardContent className="p-4 flex gap-4 items-center">
                      <div className="flex flex-col items-center justify-center p-3 bg-secondary rounded-lg min-w-16">
                        <span className="text-xs font-semibold uppercase text-muted-foreground">{format(new Date(exam.date), 'MMM')}</span>
                        <span className="text-xl font-bold">{format(new Date(exam.date), 'dd')}</span>
                      </div>
                      <div className="flex-1">
                        <h4 className="font-bold text-sm leading-tight">{exam.subject}</h4>
                        <p className="text-xs text-muted-foreground mt-1">{exam.title} • {exam.time}</p>
                      </div>
                      <div className="text-right">
                        <span className={`text-sm font-bold ${days < 7 ? 'text-destructive' : 'text-primary'}`}>
                          {days === 0 ? 'Today' : `${days}d`}
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
