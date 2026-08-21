import { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import {
  ChevronLeft, ChevronRight, Plus, Download, CalendarDays, List, LayoutGrid, Columns,
} from "lucide-react";
import {
  format, addMonths, subMonths, startOfMonth, endOfMonth,
  eachDayOfInterval, isSameMonth, isSameDay, startOfWeek, endOfWeek,
  addWeeks, subWeeks, addDays, subDays, startOfDay, parseISO,
  isAfter, isBefore, isToday, addYears,
} from "date-fns";
import { useExamData, type EventType, type Exam } from "@/hooks/use-exam-data";
import { useAuth } from "@/hooks/use-auth";

type CalendarView = 'month' | 'week' | 'day' | 'agenda';
type EventColor = { bg: string; text: string; dot: string; border: string };

const EVENT_COLORS: Record<EventType, EventColor> = {
  exam:     { bg: 'bg-red-100 dark:bg-red-900/30',     text: 'text-red-700 dark:text-red-300',     dot: 'bg-red-500',    border: 'border-red-300 dark:border-red-700' },
  revision: { bg: 'bg-blue-100 dark:bg-blue-900/30',   text: 'text-blue-700 dark:text-blue-300',   dot: 'bg-blue-500',   border: 'border-blue-300 dark:border-blue-700' },
  free:     { bg: 'bg-green-100 dark:bg-green-900/30', text: 'text-green-700 dark:text-green-300', dot: 'bg-green-500',  border: 'border-green-300 dark:border-green-700' },
  other:    { bg: 'bg-purple-100 dark:bg-purple-900/30',text: 'text-purple-700 dark:text-purple-300',dot: 'bg-purple-500',border: 'border-purple-300 dark:border-purple-700' },
};

const EVENT_TYPE_LABEL: Record<EventType, string> = {
  exam: 'Exam',
  revision: 'Revision Session',
  free: 'Scheduled Free Time',
  other: 'Other',
};

const RECURRENCE_LABEL: Record<string, string> = {
  none: 'No repeat',
  daily: 'Every day',
  weekly: 'Every week',
  monthly: 'Every month',
};

function eventOccursOnDate(event: Exam, day: Date): boolean {
  const eventStart = startOfDay(parseISO(event.date));
  const dayStart = startOfDay(day);
  if (isBefore(dayStart, eventStart)) return false;
  const endDate = event.recurrenceEnd ? startOfDay(parseISO(event.recurrenceEnd)) : null;
  if (endDate && isAfter(dayStart, endDate)) return false;
  if (!event.recurrence || event.recurrence === 'none') return isSameDay(dayStart, eventStart);
  if (event.recurrence === 'daily') return true;
  if (event.recurrence === 'weekly') return dayStart.getDay() === eventStart.getDay();
  if (event.recurrence === 'monthly') return dayStart.getDate() === eventStart.getDate();
  return false;
}

function getEventsForDay(exams: Exam[], day: Date): Exam[] {
  return exams.filter(e => eventOccursOnDate(e, day));
}

function exportICS(exams: Exam[]) {
  const now = format(new Date(), "yyyyMMdd'T'HHmmss'Z'");
  const lines: string[] = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//ExamPilot//EN', 'CALSCALE:GREGORIAN'];
  for (const e of exams) {
    const dateStr = format(parseISO(e.date), 'yyyyMMdd');
    lines.push('BEGIN:VEVENT', `UID:${e.id}@exampilot`, `DTSTAMP:${now}`,
      `DTSTART;VALUE=DATE:${dateStr}`, `DTEND;VALUE=DATE:${dateStr}`,
      `SUMMARY:${(e.subject + (e.title ? ' – ' + e.title : '')).replace(/\n/g, ' ')}`,
      `CATEGORIES:${EVENT_TYPE_LABEL[e.type ?? 'exam']}`);
    if (e.notes) lines.push(`DESCRIPTION:${e.notes.replace(/\n/g, '\\n')}`);
    lines.push('END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = 'exampilot-calendar.ics';
  document.body.appendChild(a); a.click();
  document.body.removeChild(a); URL.revokeObjectURL(url);
}

export default function Calendar() {
  const [view, setView] = useState<CalendarView>('month');
  const [currentDate, setCurrentDate] = useState(new Date());
  const { exams, addExam, updateExam, deleteExam } = useExamData();
  const { user } = useAuth();
  const subjects = user?.subjects || [];

  const [dialog, setDialog] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [evType, setEvType] = useState<EventType>('exam');
  const [subject, setSubject] = useState('');
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [time, setTime] = useState('');
  const [notes, setNotes] = useState('');
  const [recurrence, setRecurrence] = useState<'none' | 'daily' | 'weekly' | 'monthly'>('none');
  const [recurrenceEnd, setRecurrenceEnd] = useState('');
  const [formError, setFormError] = useState('');

  const openCreate = (defaultDate?: string) => {
    setEditingId(null);
    setEvType('exam');
    setSubject(subjects[0] ?? '');
    setTitle('');
    setDate(defaultDate || new Date().toISOString().slice(0, 10));
    setTime('');
    setNotes('');
    setRecurrence('none');
    setRecurrenceEnd('');
    setFormError('');
    setDialog(true);
  };

  const openEdit = (ev: Exam, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setEditingId(ev.id);
    setEvType(ev.type ?? 'exam');
    setSubject(ev.subject);
    setTitle(ev.title || '');
    setDate(ev.date);
    setTime(ev.time || '');
    setNotes(ev.notes || '');
    setRecurrence((ev.recurrence as 'none' | 'daily' | 'weekly' | 'monthly') || 'none');
    setRecurrenceEnd(ev.recurrenceEnd || '');
    setFormError('');
    setDialog(true);
  };

  const handleSave = () => {
    const isFree = evType === 'free';
    if (!isFree && !subject.trim()) { setFormError('Subject is required.'); return; }
    if (!date) { setFormError('Date is required.'); return; }
    const payload: Partial<Exam> = {
      subject: subject.trim(),
      title: title.trim(),
      board: '',
      date,
      time,
      type: evType,
      notes,
      recurrence: recurrence !== 'none' ? recurrence : undefined,
      recurrenceEnd: (recurrence !== 'none' && recurrenceEnd) ? recurrenceEnd : undefined,
    };
    if (editingId) {
      updateExam(editingId, payload);
    } else {
      addExam({ id: Date.now().toString(), ...payload } as Exam);
    }
    setDialog(false);
  };

  const handleDelete = () => {
    if (editingId) {
      deleteExam(editingId);
      setDialog(false);
    }
  };

  const goBack = () => {
    if (view === 'month') setCurrentDate(subMonths(currentDate, 1));
    else if (view === 'week') setCurrentDate(subWeeks(currentDate, 1));
    else if (view === 'day') setCurrentDate(subDays(currentDate, 1));
    else setCurrentDate(subDays(currentDate, 7));
  };
  const goForward = () => {
    if (view === 'month') setCurrentDate(addMonths(currentDate, 1));
    else if (view === 'week') setCurrentDate(addWeeks(currentDate, 1));
    else if (view === 'day') setCurrentDate(addDays(currentDate, 1));
    else setCurrentDate(addDays(currentDate, 7));
  };
  const goToday = () => setCurrentDate(new Date());

  const headerLabel = useMemo(() => {
    if (view === 'month') return format(currentDate, 'MMMM yyyy');
    if (view === 'week') {
      const wStart = startOfWeek(currentDate, { weekStartsOn: 1 });
      const wEnd = endOfWeek(currentDate, { weekStartsOn: 1 });
      if (format(wStart, 'MMM') === format(wEnd, 'MMM'))
        return `${format(wStart, 'd')}–${format(wEnd, 'd MMM yyyy')}`;
      return `${format(wStart, 'd MMM')} – ${format(wEnd, 'd MMM yyyy')}`;
    }
    if (view === 'day') return format(currentDate, 'EEEE d MMMM yyyy');
    return 'Agenda';
  }, [view, currentDate]);

  const monthDays = useMemo(() => {
    const start = startOfWeek(startOfMonth(currentDate), { weekStartsOn: 1 });
    const end = endOfWeek(endOfMonth(currentDate), { weekStartsOn: 1 });
    return eachDayOfInterval({ start, end });
  }, [currentDate]);

  const weekDays = useMemo(() => {
    const start = startOfWeek(currentDate, { weekStartsOn: 1 });
    return Array.from({ length: 7 }, (_, i) => addDays(start, i));
  }, [currentDate]);

  const agendaDays = useMemo(() => {
    const days: { date: Date; events: Exam[] }[] = [];
    const cap = addYears(currentDate, 1);
    let d = startOfDay(currentDate);
    while (isBefore(d, cap) && days.length < 200) {
      const evs = getEventsForDay(exams, d);
      if (evs.length) days.push({ date: d, events: evs });
      d = addDays(d, 1);
    }
    return days;
  }, [currentDate, exams]);

  function EventChip({ ev, compact = false }: { ev: Exam; compact?: boolean }) {
    const t = ev.type ?? 'exam';
    const c = EVENT_COLORS[t];
    return (
      <button
        onClick={e => openEdit(ev, e)}
        title={`${ev.subject}${ev.title ? ' – ' + ev.title : ''}`}
        className={`w-full text-left text-xs px-1.5 py-0.5 rounded truncate transition-opacity hover:opacity-80 ${c.bg} ${c.text} ${compact ? 'text-[11px]' : ''}`}
      >
        {ev.recurrence && ev.recurrence !== 'none' && <span className="mr-0.5 opacity-60">↻</span>}
        {ev.subject || '—'}
      </button>
    );
  }

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-6 animate-in fade-in">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <h1 className="text-3xl font-bold">Calendar</h1>
        <div className="flex gap-2 flex-wrap">
          <Button variant="outline" className="gap-2" onClick={() => exportICS(exams)}>
            <Download className="w-4 h-4" /> Export .ics
          </Button>
          <Button className="gap-2" onClick={() => openCreate()}>
            <Plus className="w-4 h-4" /> Add Event
          </Button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div className="flex rounded-lg border bg-muted/40 p-1 gap-0.5">
          {([
            { id: 'month', icon: LayoutGrid, label: 'Month' },
            { id: 'week',  icon: Columns,    label: 'Week' },
            { id: 'day',   icon: CalendarDays, label: 'Day' },
            { id: 'agenda',icon: List,        label: 'Agenda' },
          ] as const).map(v => (
            <button
              key={v.id}
              onClick={() => setView(v.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                view === v.id ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <v.icon className="w-3.5 h-3.5" />
              {v.label}
            </button>
          ))}
        </div>

        {view !== 'agenda' && (
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={goToday}>Today</Button>
            <Button variant="outline" size="icon" onClick={goBack}><ChevronLeft className="w-4 h-4" /></Button>
            <span className="text-sm font-semibold min-w-[160px] text-center">{headerLabel}</span>
            <Button variant="outline" size="icon" onClick={goForward}><ChevronRight className="w-4 h-4" /></Button>
          </div>
        )}
      </div>

      <div className="flex items-center gap-5 text-xs flex-wrap">
        {(Object.entries(EVENT_TYPE_LABEL) as [EventType, string][]).map(([type, label]) => (
          <div key={type} className="flex items-center gap-1.5">
            <div className={`w-2 h-2 rounded-full ${EVENT_COLORS[type].dot}`} />
            <span className="text-muted-foreground">{label}</span>
          </div>
        ))}
        <span className="text-muted-foreground ml-1">· Click any event to edit</span>
      </div>

      {view === 'month' && (
        <Card>
          <CardContent className="p-0 overflow-hidden rounded-lg">
            <div className="grid grid-cols-7 bg-muted/30 border-b">
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => (
                <div key={d} className="p-2 text-center text-xs font-semibold text-muted-foreground">{d}</div>
              ))}
            </div>
            <div className="grid grid-cols-7">
              {monthDays.map((day, idx) => {
                const dayEvents = getEventsForDay(exams, day);
                const today = isToday(day);
                return (
                  <div
                    key={idx}
                    onClick={() => openCreate(format(day, 'yyyy-MM-dd'))}
                    className={`min-h-[5.5rem] p-1.5 border-r border-b cursor-pointer hover:bg-muted/30 transition-colors ${
                      !isSameMonth(day, currentDate) ? 'opacity-40 bg-muted/10' : ''
                    }`}
                  >
                    <div className={`w-6 h-6 flex items-center justify-center rounded-full text-xs font-medium mb-1 ${
                      today ? 'bg-primary text-primary-foreground' : 'text-foreground'
                    }`}>
                      {format(day, 'd')}
                    </div>
                    <div className="space-y-0.5">
                      {dayEvents.slice(0, 3).map(ev => <EventChip key={ev.id} ev={ev} compact />)}
                      {dayEvents.length > 3 && (
                        <p className="text-[10px] text-muted-foreground pl-1">+{dayEvents.length - 3} more</p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {view === 'week' && (
        <Card>
          <CardContent className="p-0 overflow-hidden rounded-lg">
            <div className="grid grid-cols-7 border-b">
              {weekDays.map((day, i) => {
                const today = isToday(day);
                return (
                  <div key={i} className="p-2 text-center border-r last:border-r-0">
                    <p className="text-xs text-muted-foreground">{format(day, 'EEE')}</p>
                    <div className={`w-7 h-7 rounded-full flex items-center justify-center text-sm font-semibold mx-auto mt-0.5 ${
                      today ? 'bg-primary text-primary-foreground' : ''
                    }`}>
                      {format(day, 'd')}
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="grid grid-cols-7">
              {weekDays.map((day, i) => {
                const dayEvents = getEventsForDay(exams, day);
                return (
                  <div
                    key={i}
                    onClick={() => openCreate(format(day, 'yyyy-MM-dd'))}
                    className="min-h-[12rem] p-1.5 border-r last:border-r-0 cursor-pointer hover:bg-muted/20 transition-colors space-y-0.5"
                  >
                    {dayEvents.map(ev => <EventChip key={ev.id} ev={ev} compact />)}
                    {dayEvents.length === 0 && (
                      <p className="text-[10px] text-muted-foreground/40 text-center pt-4">—</p>
                    )}
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {view === 'day' && (
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg">{format(currentDate, 'EEEE, d MMMM yyyy')}</CardTitle>
              <Button size="sm" variant="outline" className="gap-1" onClick={() => openCreate(format(currentDate, 'yyyy-MM-dd'))}>
                <Plus className="w-3.5 h-3.5" /> Add
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {(() => {
              const dayEvents = getEventsForDay(exams, currentDate);
              if (!dayEvents.length) return (
                <div className="text-center py-10 text-muted-foreground">
                  <CalendarDays className="w-10 h-10 opacity-20 mx-auto mb-3" />
                  <p className="text-sm">No events on this day.</p>
                  <Button size="sm" variant="outline" className="mt-3 gap-1" onClick={() => openCreate(format(currentDate, 'yyyy-MM-dd'))}>
                    <Plus className="w-3.5 h-3.5" /> Add event
                  </Button>
                </div>
              );
              return (
                <div className="space-y-3">
                  {dayEvents.map(ev => {
                    const t = ev.type ?? 'exam'; const c = EVENT_COLORS[t];
                    return (
                      <button
                        key={ev.id}
                        onClick={() => openEdit(ev)}
                        className={`w-full text-left p-4 rounded-lg border transition-colors hover:opacity-80 ${c.bg} ${c.border}`}
                      >
                        <div className={`flex items-center gap-2 text-xs font-semibold mb-1 ${c.text}`}>
                          <div className={`w-2 h-2 rounded-full ${c.dot}`} />
                          {EVENT_TYPE_LABEL[t]}
                          {ev.time && <span className="ml-auto font-normal">{ev.time}</span>}
                          {ev.recurrence && ev.recurrence !== 'none' && (
                            <Badge variant="outline" className="text-[10px] h-4 px-1">{RECURRENCE_LABEL[ev.recurrence]}</Badge>
                          )}
                        </div>
                        <p className="font-semibold text-sm">{ev.subject || '—'}</p>
                        {ev.title && <p className="text-xs text-muted-foreground mt-0.5">{ev.title}</p>}
                        {ev.notes && <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{ev.notes}</p>}
                      </button>
                    );
                  })}
                </div>
              );
            })()}
          </CardContent>
        </Card>
      )}

      {view === 'agenda' && (
        <div className="space-y-1">
          {agendaDays.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center text-muted-foreground">
                <List className="w-10 h-10 opacity-20 mx-auto mb-3" />
                <p className="text-sm">No upcoming events.</p>
                <Button size="sm" variant="outline" className="mt-3 gap-1" onClick={() => openCreate()}>
                  <Plus className="w-3.5 h-3.5" /> Add event
                </Button>
              </CardContent>
            </Card>
          ) : (
            agendaDays.map(({ date: d, events }) => (
              <div key={d.toISOString()} className="flex gap-4">
                <div className="w-24 shrink-0 pt-3 text-right">
                  <p className={`text-xs font-semibold ${isToday(d) ? 'text-primary' : 'text-muted-foreground'}`}>
                    {format(d, 'EEE d MMM')}
                  </p>
                </div>
                <div className="flex-1 space-y-1.5 py-1">
                  {events.map(ev => {
                    const t = ev.type ?? 'exam'; const c = EVENT_COLORS[t];
                    return (
                      <button
                        key={ev.id}
                        onClick={() => openEdit(ev)}
                        className={`w-full text-left px-3 py-2 rounded-lg border flex items-center gap-3 transition-opacity hover:opacity-80 ${c.bg} ${c.border}`}
                      >
                        <div className={`w-2 h-2 rounded-full shrink-0 ${c.dot}`} />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className={`text-xs font-semibold ${c.text}`}>{EVENT_TYPE_LABEL[t]}</span>
                            {ev.recurrence && ev.recurrence !== 'none' && (
                              <span className="text-[10px] text-muted-foreground">↻ {RECURRENCE_LABEL[ev.recurrence]}</span>
                            )}
                          </div>
                          <p className="text-sm font-medium truncate">{ev.subject || '—'}</p>
                          {ev.title && <p className="text-xs text-muted-foreground truncate">{ev.title}</p>}
                        </div>
                        {ev.time && <span className="text-xs text-muted-foreground shrink-0">{ev.time}</span>}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      <Dialog open={dialog} onOpenChange={setDialog}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingId ? 'Edit Event' : 'Add Event'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Event type</Label>
              <div className="grid grid-cols-2 gap-2">
                {(Object.entries(EVENT_TYPE_LABEL) as [EventType, string][]).map(([type, label]) => {
                  const c = EVENT_COLORS[type];
                  return (
                    <button
                      key={type}
                      onClick={() => setEvType(type)}
                      className={`px-3 py-2 rounded-lg text-sm font-medium border-2 transition-all ${
                        evType === type
                          ? `${c.bg} ${c.text} border-current`
                          : 'border-border hover:border-muted-foreground'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <Label className={evType === 'free' ? 'text-muted-foreground' : ''}>
                {evType === 'free' ? 'Activity (optional)' : 'Subject *'}
              </Label>
              {evType !== 'free' && subjects.length > 0 ? (
                <Select value={subject} onValueChange={setSubject}>
                  <SelectTrigger><SelectValue placeholder="Select subject" /></SelectTrigger>
                  <SelectContent>
                    {subjects.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                  </SelectContent>
                </Select>
              ) : (
                <Input
                  placeholder={evType === 'free' ? 'e.g. Family Walk or Lunch Break' : 'e.g. Mathematics'}
                  value={subject}
                  onChange={e => setSubject(e.target.value)}
                />
              )}
            </div>

            <div className="space-y-2">
              <Label>Title / description</Label>
              <Input
                placeholder={evType === 'free' ? 'e.g. 2 hours at the park' : 'e.g. Paper 1 Higher 2024'}
                value={title}
                onChange={e => setTitle(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Date *</Label>
                <Input type="date" value={date} onChange={e => setDate(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Time (optional)</Label>
                <Input type="time" value={time} onChange={e => setTime(e.target.value)} />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Repeat</Label>
              <Select value={recurrence} onValueChange={v => setRecurrence(v as typeof recurrence)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(RECURRENCE_LABEL).map(([k, v]) => (
                    <SelectItem key={k} value={k}>{v}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {recurrence !== 'none' && (
              <div className="space-y-2">
                <Label>Repeat until (optional)</Label>
                <Input type="date" value={recurrenceEnd} onChange={e => setRecurrenceEnd(e.target.value)} />
              </div>
            )}

            <div className="space-y-2">
              <Label>Notes (optional)</Label>
              <Textarea rows={2} value={notes} onChange={e => setNotes(e.target.value)} />
            </div>

            {formError && <p className="text-sm text-destructive">{formError}</p>}
          </div>
          <DialogFooter className="flex-col-reverse sm:flex-row gap-2">
            {editingId && (
              <Button variant="destructive" onClick={handleDelete} className="sm:mr-auto">
                Delete Event
              </Button>
            )}
            <Button variant="outline" onClick={() => setDialog(false)}>Cancel</Button>
            <Button onClick={handleSave}>{editingId ? 'Save Changes' : 'Add Event'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
