import { useMemo } from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { useExamData } from "@/hooks/use-exam-data";
import { format, parseISO, startOfDay } from "date-fns";
import { Download } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, LineChart, Line, Tooltip, CartesianGrid } from "recharts";

function fmtHours(s: number) {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h === 0 && m === 0) return '0m';
  if (h === 0) return `${m}m`;
  return `${h}h ${m}m`;
}

export default function Export() {
  const { user } = useAuth();
  const { papers, sessions, notes } = useExamData();

  const stats = useMemo(() => {
    const totalSeconds = sessions.reduce((a, s) => a + s.durationSeconds, 0);

    const sessionDates = sessions.map(s => startOfDay(parseISO(s.date)).getTime());
    const uniqueDays = [...new Set(sessionDates)].sort((a, b) => a - b);
    let streak = 0;
    if (uniqueDays.length > 0) {
      streak = 1;
      const today = startOfDay(new Date()).getTime();
      const yesterday = today - 86400000;
      const last = uniqueDays[uniqueDays.length - 1];
      if (last !== today && last !== yesterday) {
        streak = 0;
      } else {
        let i = uniqueDays.length - 1;
        while (i > 0) {
          if (uniqueDays[i] - uniqueDays[i - 1] === 86400000) { streak++; i--; }
          else break;
        }
      }
    }

    const subjectScores: Record<string, number[]> = {};
    for (const p of papers) {
      const s = parseFloat(p.score);
      if (!isNaN(s)) { subjectScores[p.subject] = [...(subjectScores[p.subject] || []), s]; }
    }
    let bestSubject = '—';
    let bestAvg = 0;
    for (const [sub, scores] of Object.entries(subjectScores)) {
      const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
      if (avg > bestAvg) { bestAvg = avg; bestSubject = sub; }
    }

    const perSubject = Object.entries(subjectScores).map(([subject, scores]) => ({
      subject,
      avg: Math.round(scores.reduce((a, b) => a + b, 0) / scores.length),
      count: scores.length,
    })).sort((a, b) => b.avg - a.avg);

    const trendData = papers
      .filter(p => !isNaN(parseFloat(p.score)))
      .sort((a, b) => a.dateAttempted.localeCompare(b.dateAttempted))
      .map(p => ({
        date: format(parseISO(p.dateAttempted), 'd MMM'),
        score: parseFloat(p.score),
        subject: p.subject,
      }));

    const barData = perSubject.map(s => ({ name: s.subject.substring(0, 10), avg: s.avg }));

    return { totalSeconds, streak, bestSubject, bestAvg: Math.round(bestAvg), perSubject, trendData, barData };
  }, [papers, sessions]);

  if (!user) return null;

  const avgScore = papers.length
    ? Math.round(papers.reduce((a, b) => a + parseFloat(b.score || '0'), 0) / papers.length)
    : 0;

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-8 animate-in fade-in">
      <div className="flex justify-between items-center no-print">
        <h1 className="text-3xl font-bold">Export Report</h1>
        <Button onClick={() => window.print()} className="gap-2">
          <Download className="w-4 h-4" /> Download PDF
        </Button>
      </div>

      <div className="print-content bg-white text-black p-10 shadow-lg rounded-xl border border-gray-200">
        <div className="flex justify-between items-end border-b pb-6 mb-8">
          <div>
            <div className="text-2xl font-black tracking-tighter mb-1">ExamPilot</div>
            <h2 className="text-3xl font-bold text-gray-900">{user.displayName}</h2>
            <p className="text-gray-500">{user.yearGroup} · {user.email}</p>
          </div>
          <div className="text-right">
            <p className="text-sm font-semibold text-gray-500 uppercase">Generated</p>
            <p className="font-medium">{format(new Date(), 'dd MMM yyyy')}</p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-6 mb-6">
          <div className="p-4 bg-gray-50 rounded-lg">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Papers Completed</p>
            <p className="text-3xl font-bold mt-1">{papers.length}</p>
          </div>
          <div className="p-4 bg-gray-50 rounded-lg">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Avg Score</p>
            <p className="text-3xl font-bold mt-1">{papers.length ? `${avgScore}%` : '—'}</p>
          </div>
          <div className="p-4 bg-blue-50 rounded-lg">
            <p className="text-xs font-semibold text-blue-600 uppercase tracking-wide">Best Subject</p>
            <p className="text-xl font-bold mt-1 text-blue-700 leading-tight">{stats.bestSubject}</p>
            {stats.bestSubject !== '—' && <p className="text-sm text-blue-500 mt-0.5">{stats.bestAvg}% avg</p>}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-6 mb-10">
          <div className="p-4 bg-green-50 rounded-lg">
            <p className="text-xs font-semibold text-green-600 uppercase tracking-wide">Total Revision Time</p>
            <p className="text-3xl font-bold mt-1 text-green-700">{fmtHours(stats.totalSeconds)}</p>
          </div>
          <div className="p-4 bg-orange-50 rounded-lg">
            <p className="text-xs font-semibold text-orange-600 uppercase tracking-wide">Study Streak</p>
            <p className="text-3xl font-bold mt-1 text-orange-700">{stats.streak} day{stats.streak !== 1 ? 's' : ''}</p>
          </div>
          <div className="p-4 bg-gray-50 rounded-lg">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Notes Created</p>
            <p className="text-3xl font-bold mt-1">{notes.length}</p>
          </div>
        </div>

        {stats.trendData.length >= 2 && (
          <div className="mb-10">
            <h3 className="text-lg font-bold mb-4 text-gray-800">Score Trend Over Time</h3>
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={stats.trendData} margin={{ top: 5, right: 10, bottom: 5, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} tickFormatter={v => `${v}%`} />
                  <Tooltip formatter={(v: number) => [`${v}%`, 'Score']} />
                  <Line type="monotone" dataKey="score" stroke="#3b82f6" strokeWidth={2} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {stats.barData.length > 0 && (
          <div className="mb-10">
            <h3 className="text-lg font-bold mb-4 text-gray-800">Subject Performance</h3>
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.barData} margin={{ top: 5, right: 10, bottom: 5, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} tickFormatter={v => `${v}%`} />
                  <Tooltip formatter={(v: number) => [`${v}%`, 'Avg Score']} />
                  <Bar dataKey="avg" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {stats.perSubject.length > 0 && (
          <div>
            <h3 className="text-lg font-bold mb-4 text-gray-800">Per-Subject Breakdown</h3>
            <table className="w-full text-left text-sm">
              <thead className="border-b-2 border-gray-800">
                <tr>
                  <th className="py-2.5 font-semibold text-gray-600 uppercase text-xs tracking-wide">Subject</th>
                  <th className="py-2.5 font-semibold text-gray-600 uppercase text-xs tracking-wide text-center">Papers</th>
                  <th className="py-2.5 font-semibold text-gray-600 uppercase text-xs tracking-wide text-right">Avg Score</th>
                </tr>
              </thead>
              <tbody>
                {stats.perSubject.map(s => (
                  <tr key={s.subject} className="border-b border-gray-100">
                    <td className="py-2.5 font-medium">{s.subject}</td>
                    <td className="py-2.5 text-center text-gray-600">{s.count}</td>
                    <td className="py-2.5 text-right font-bold">{s.avg}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {papers.length === 0 && sessions.length === 0 && (
          <p className="text-gray-400 text-center py-8">No data yet — start revising and tracking papers to see your report!</p>
        )}
      </div>

      <style dangerouslySetInnerHTML={{__html: `
        @media print {
          body * { visibility: hidden; }
          .print-content, .print-content * { visibility: visible; }
          .print-content { position: absolute; left: 0; top: 0; width: 100%; border: none !important; box-shadow: none !important; }
          .no-print { display: none; }
        }
      `}} />
    </div>
  );
}
