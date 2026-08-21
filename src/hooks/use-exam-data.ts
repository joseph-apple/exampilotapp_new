import { useLocalStorage } from './use-local-storage';

export type StudySession = {
  id: string;
  subject: string;
  durationSeconds: number;
  date: string;
  type: 'pomodoro' | 'countdown' | 'stopwatch';
};

export type EventType = 'exam' | 'revision' | 'free' | 'other';

export type Exam = {
  id: string;
  subject: string;
  title: string;
  board: string;
  date: string; // YYYY-MM-DD
  time: string;
  type?: EventType;
  notes?: string;
  recurrence?: 'none' | 'daily' | 'weekly' | 'monthly';
  recurrenceEnd?: string; // YYYY-MM-DD — last date for recurring events
};

export type PastPaper = {
  id: string;
  subject: string;
  title: string;
  board: string;
  dateAttempted: string;
  score: string;
  grade: string;
  notes?: string;
};

export type Note = {
  id: string;
  name: string;
  subject: string;
  dateAdded: string;
  contentType: 'text' | 'file';
  content: string; // text or base64
  fileName?: string;
};

export function useExamData() {
  const [exams, setExams] = useLocalStorage<Exam[]>('exampilot_exams', []);
  const [papers, setPapers] = useLocalStorage<PastPaper[]>('exampilot_papers', []);
  const [notes, setNotes] = useLocalStorage<Note[]>('exampilot_notes', []);
  const [sessions, setSessions] = useLocalStorage<StudySession[]>('exampilot_sessions', []);

  const addExam = (exam: Exam) => setExams([...exams, exam]);
  const updateExam = (id: string, updates: Partial<Exam>) =>
    setExams(exams.map(e => e.id === id ? { ...e, ...updates } : e));
  const deleteExam = (id: string) => setExams(exams.filter(e => e.id !== id));

  const addPaper = (paper: PastPaper) => setPapers([...papers, paper]);
  const deletePaper = (id: string) => setPapers(papers.filter(p => p.id !== id));

  const addNote = (note: Note) => setNotes([...notes, note]);
  const updateNote = (id: string, updates: Partial<Note>) =>
    setNotes(notes.map(n => n.id === id ? { ...n, ...updates } : n));
  const deleteNote = (id: string) => setNotes(notes.filter(n => n.id !== id));

  const addSession = (session: StudySession) => setSessions(prev => [...prev, session]);
  const clearSessions = () => setSessions([]);

  return {
    exams, addExam, updateExam, deleteExam,
    papers, addPaper, deletePaper,
    notes, addNote, updateNote, deleteNote,
    sessions, addSession, clearSessions,
  };
}
