import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useExamData } from "@/hooks/use-exam-data";
import { useAuth } from "@/hooks/use-auth";
import { FileCheck2, Plus, Trash2 } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

const BOARDS = ['AQA', 'Edexcel', 'OCR', 'WJEC', 'Cambridge', 'Other'];
const GRADES = ['9', '8', '7', '6', '5', '4', '3', '2', '1', 'U', 'A*', 'A', 'B', 'C', 'D', 'E'];

export default function PastPapers() {
  const { papers, addPaper, deletePaper } = useExamData();
  const { user } = useAuth();

  const [dialog, setDialog] = useState(false);
  const [subject, setSubject] = useState('');
  const [title, setTitle] = useState('');
  const [board, setBoard] = useState('AQA');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [score, setScore] = useState('');
  const [grade, setGrade] = useState('');
  const [formError, setFormError] = useState('');

  const [chartSubject, setChartSubject] = useState('');

  const subjects = user?.subjects || [];
  const chartSubjects = [...new Set(papers.map(p => p.subject))];

  const filteredPapers = chartSubject
    ? papers.filter(p => p.subject === chartSubject)
    : papers;

  const averageScore = filteredPapers.length
    ? Math.round(filteredPapers.reduce((acc, p) => acc + parseInt(p.score || '0'), 0) / filteredPapers.length)
    : 0;

  const chartData = [...filteredPapers]
    .sort((a, b) => new Date(a.dateAttempted).getTime() - new Date(b.dateAttempted).getTime())
    .map(p => ({ name: p.title, score: parseInt(p.score || '0') }));

  const openDialog = () => {
    setSubject(subjects[0] || '');
    setTitle('');
    setBoard('AQA');
    setDate(new Date().toISOString().slice(0, 10));
    setScore('');
    setGrade('');
    setFormError('');
    setDialog(true);
  };

  const handleSave = () => {
    if (!subject || !title.trim() || !score || !grade) {
      setFormError('Please fill in all required fields.');
      return;
    }
    const num = parseInt(score);
    if (isNaN(num) || num < 0 || num > 100) {
      setFormError('Score must be a number between 0 and 100.');
      return;
    }
    addPaper({
      id: Date.now().toString(),
      subject,
      title: title.trim(),
      board,
      dateAttempted: date,
      score: num.toString(),
      grade,
    });
    setDialog(false);
  };

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-8 animate-in fade-in">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Past Papers</h1>
        <Button className="gap-2" onClick={openDialog}><Plus className="w-4 h-4" /> Log Paper</Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardContent className="p-6">
            <p className="text-sm font-medium text-muted-foreground">Total Logged</p>
            <h3 className="text-3xl font-bold">{papers.length}</h3>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <p className="text-sm font-medium text-muted-foreground">
              Average Score{chartSubject ? ` — ${chartSubject}` : ''}
            </p>
            <h3 className="text-3xl font-bold">{filteredPapers.length ? `${averageScore}%` : '—'}</h3>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <p className="text-sm font-medium text-muted-foreground">Recent Grade</p>
            <h3 className="text-3xl font-bold">{papers.length ? papers[papers.length - 1].grade : '—'}</h3>
          </CardContent>
        </Card>
      </div>

      {papers.length > 0 && (
        <Card>
          <CardHeader>
            <div className="flex items-start justify-between flex-wrap gap-4">
              <CardTitle>Score Progression</CardTitle>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => setChartSubject('')}
                  className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
                    chartSubject === ''
                      ? 'bg-primary text-primary-foreground border-primary'
                      : 'bg-background border-border hover:border-primary/50 text-foreground'
                  }`}
                >All</button>
                {chartSubjects.map(s => (
                  <button
                    key={s}
                    onClick={() => setChartSubject(s)}
                    className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
                      chartSubject === s
                        ? 'bg-primary text-primary-foreground border-primary'
                        : 'bg-background border-border hover:border-primary/50 text-foreground'
                    }`}
                  >{s}</button>
                ))}
              </div>
            </div>
          </CardHeader>
          <CardContent className="h-[300px]">
            {chartData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-muted-foreground">
                No papers logged for {chartSubject} yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <XAxis dataKey="name" hide />
                  <YAxis domain={[0, 100]} />
                  <Tooltip />
                  <Line type="monotone" dataKey="score" stroke="hsl(var(--primary))" strokeWidth={3} dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader><CardTitle>Log History</CardTitle></CardHeader>
        <CardContent>
          {papers.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground flex flex-col items-center">
              <FileCheck2 className="w-12 h-12 mb-4 opacity-20" />
              <p>No past papers logged yet.</p>
              <p className="text-sm mt-1">Click <strong>Log Paper</strong> to add your first one.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-muted-foreground uppercase bg-muted/50 border-b">
                  <tr>
                    <th className="px-4 py-3">Subject</th>
                    <th className="px-4 py-3">Paper</th>
                    <th className="px-4 py-3">Board</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Score</th>
                    <th className="px-4 py-3">Grade</th>
                    <th className="px-4 py-3"></th>
                  </tr>
                </thead>
                <tbody>
                  {papers.map(paper => (
                    <tr key={paper.id} className="border-b">
                      <td className="px-4 py-3 font-medium">{paper.subject}</td>
                      <td className="px-4 py-3 text-muted-foreground">{paper.title}</td>
                      <td className="px-4 py-3 text-muted-foreground">{paper.board}</td>
                      <td className="px-4 py-3">{new Date(paper.dateAttempted).toLocaleDateString('en-GB')}</td>
                      <td className="px-4 py-3">{paper.score}%</td>
                      <td className="px-4 py-3 font-bold">{paper.grade}</td>
                      <td className="px-4 py-3">
                        <Button variant="ghost" size="icon" onClick={() => deletePaper(paper.id)}
                          className="text-destructive/60 hover:text-destructive hover:bg-destructive/10">
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialog} onOpenChange={setDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Log Past Paper</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Subject *</Label>
              {subjects.length > 0 ? (
                <Select value={subject} onValueChange={setSubject}>
                  <SelectTrigger><SelectValue placeholder="Select subject" /></SelectTrigger>
                  <SelectContent>
                    {subjects.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                  </SelectContent>
                </Select>
              ) : (
                <Input placeholder="e.g. Mathematics" value={subject} onChange={e => setSubject(e.target.value)} />
              )}
            </div>
            <div className="space-y-2">
              <Label>Paper title *</Label>
              <Input placeholder="e.g. Paper 1 Higher 2023" value={title} onChange={e => setTitle(e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Exam board</Label>
                <Select value={board} onValueChange={setBoard}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {BOARDS.map(b => <SelectItem key={b} value={b}>{b}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Date attempted</Label>
                <Input type="date" value={date} onChange={e => setDate(e.target.value)} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Score (%) *</Label>
                <Input type="number" min="0" max="100" placeholder="0–100" value={score} onChange={e => setScore(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Grade *</Label>
                <Select value={grade} onValueChange={setGrade}>
                  <SelectTrigger><SelectValue placeholder="Grade" /></SelectTrigger>
                  <SelectContent side="right">
                    {GRADES.map(g => <SelectItem key={g} value={g}>{g}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            {formError && <p className="text-sm text-destructive">{formError}</p>}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialog(false)}>Cancel</Button>
            <Button onClick={handleSave}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
