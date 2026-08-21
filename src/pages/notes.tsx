import { useState, useRef, useEffect } from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { useExamData, type Note } from "@/hooks/use-exam-data";
import { Folder, FileText, Upload, Plus, Trash2, File, Download, Eye } from "lucide-react";
import { useAuth } from '@/hooks/use-auth';

function getFileKind(content: string): 'image' | 'pdf' | 'other' {
  if (content.startsWith('data:image/')) return 'image';
  if (content.startsWith('data:application/pdf')) return 'pdf';
  return 'other';
}

function downloadNote(note: Note) {
  const a = document.createElement('a');
  a.href = note.content;
  a.download = note.fileName ?? note.name;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

export default function Notes() {
  const { notes, addNote, deleteNote } = useExamData();
  const { user } = useAuth();
  const [selectedFolder, setSelectedFolder] = useState<string | null>(null);

  const [noteDialog, setNoteDialog] = useState(false);
  const [noteName, setNoteName] = useState('');
  const [noteContent, setNoteContent] = useState('');

  const [uploadDialog, setUploadDialog] = useState(false);
  const [uploadName, setUploadName] = useState('');
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [previewNote, setPreviewNote] = useState<Note | null>(null);
  const [pdfBlobUrl, setPdfBlobUrl] = useState<string | null>(null);

  useEffect(() => {
    let blobUrl: string | null = null;
    if (previewNote?.contentType === 'file' && previewNote.content.startsWith('data:application/pdf')) {
      try {
        const [header, b64] = previewNote.content.split(',');
        const mime = header.match(/:(.*?);/)?.[1] ?? 'application/pdf';
        const bin = atob(b64);
        const arr = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
        blobUrl = URL.createObjectURL(new Blob([arr], { type: mime }));
        setPdfBlobUrl(blobUrl);
      } catch {
        setPdfBlobUrl(null);
      }
    } else {
      setPdfBlobUrl(null);
    }
    return () => { if (blobUrl) URL.revokeObjectURL(blobUrl); };
  }, [previewNote]);

  const subjects = user?.subjects || [];
  const activeFolder = selectedFolder || (subjects.length > 0 ? subjects[0] : null);
  const folderNotes = notes.filter(n => n.subject === activeFolder);

  const handleSaveNote = () => {
    if (!noteName.trim() || !activeFolder) return;
    addNote({
      id: Date.now().toString(),
      name: noteName.trim(),
      subject: activeFolder,
      dateAdded: new Date().toISOString(),
      contentType: 'text',
      content: noteContent,
    });
    setNoteName('');
    setNoteContent('');
    setNoteDialog(false);
  };

  const handleUpload = () => {
    if (!uploadFile || !activeFolder) return;
    const reader = new FileReader();
    reader.onload = e => {
      addNote({
        id: Date.now().toString(),
        name: uploadName.trim() || uploadFile.name,
        subject: activeFolder,
        dateAdded: new Date().toISOString(),
        contentType: 'file',
        content: e.target?.result as string,
        fileName: uploadFile.name,
      });
      setUploadName('');
      setUploadFile(null);
      setUploadDialog(false);
    };
    reader.readAsDataURL(uploadFile);
  };

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-8 animate-in fade-in">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Notes & Uploads</h1>
        <div className="flex gap-3">
          <Button variant="outline" className="gap-2" onClick={() => setUploadDialog(true)}>
            <Upload className="w-4 h-4" /> Upload
          </Button>
          <Button className="gap-2" onClick={() => setNoteDialog(true)}>
            <Plus className="w-4 h-4" /> New Note
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        <Card className="lg:col-span-1 h-[calc(100vh-12rem)]">
          <CardContent className="p-4 space-y-2">
            <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wider mb-4">Folders</h3>
            {subjects.length === 0 && (
              <p className="text-xs text-muted-foreground">Add subjects in Settings to create folders.</p>
            )}
            {subjects.map(subject => (
              <button
                key={subject}
                onClick={() => setSelectedFolder(subject)}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors text-left ${
                  activeFolder === subject ? 'bg-primary/10 text-primary font-medium' : 'hover:bg-muted'
                }`}
              >
                <Folder className="w-4 h-4 shrink-0" />
                <span className="truncate">{subject}</span>
              </button>
            ))}
          </CardContent>
        </Card>

        <div className="lg:col-span-3 space-y-4">
          <h2 className="text-xl font-bold">{activeFolder ?? 'No subject selected'}</h2>
          {folderNotes.length === 0 ? (
            <Card>
              <CardContent className="p-12 text-center text-muted-foreground flex flex-col items-center justify-center">
                <FileText className="w-12 h-12 mb-4 opacity-20" />
                <p>No notes in this folder yet.</p>
                <p className="text-sm mt-1">Click <strong>New Note</strong> or <strong>Upload</strong> to get started.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {folderNotes.map(note => (
                <Card
                  key={note.id}
                  className="hover:border-primary/50 transition-colors cursor-pointer"
                  onClick={() => setPreviewNote(note)}
                >
                  <CardContent className="p-4 flex flex-col justify-between h-full">
                    <div>
                      <div className="flex items-center gap-2 font-bold mb-2">
                        {note.contentType === 'file'
                          ? <File className="w-4 h-4 text-primary shrink-0" />
                          : <FileText className="w-4 h-4 text-primary shrink-0" />
                        }
                        <span className="truncate">{note.name}</span>
                      </div>
                      {note.contentType === 'text' ? (
                        <p className="text-sm text-muted-foreground line-clamp-3">{note.content || <em>Empty note</em>}</p>
                      ) : (
                        <div className="space-y-1">
                          {getFileKind(note.content) === 'image' && (
                            <img src={note.content} alt={note.name} className="w-full h-24 object-cover rounded-md" />
                          )}
                          {getFileKind(note.content) !== 'image' && (
                            <p className="text-sm text-muted-foreground italic flex items-center gap-1">
                              <Eye className="w-3 h-3" />
                              {note.fileName ?? 'Uploaded file'} — click to preview
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                    <div className="flex justify-between items-center mt-4">
                      <span className="text-xs text-muted-foreground">{new Date(note.dateAdded).toLocaleDateString()}</span>
                      <Button
                        variant="ghost" size="icon"
                        onClick={e => { e.stopPropagation(); deleteNote(note.id); }}
                        className="text-destructive/60 hover:text-destructive hover:bg-destructive/10"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>

      <Dialog open={!!previewNote} onOpenChange={open => { if (!open) setPreviewNote(null); }}>
        <DialogContent className="max-w-3xl max-h-[90vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {previewNote?.contentType === 'file' ? <File className="w-4 h-4 text-primary" /> : <FileText className="w-4 h-4 text-primary" />}
              {previewNote?.name}
            </DialogTitle>
          </DialogHeader>
          <div className="flex-1 overflow-auto min-h-0 py-2">
            {previewNote?.contentType === 'text' && (
              <pre className="whitespace-pre-wrap text-sm font-sans leading-relaxed">
                {previewNote.content || <em className="text-muted-foreground">This note is empty.</em>}
              </pre>
            )}
            {previewNote?.contentType === 'file' && (() => {
              const kind = getFileKind(previewNote.content);
              if (kind === 'image') {
                return <img src={previewNote.content} alt={previewNote.name} className="max-w-full rounded-lg mx-auto block" />;
              }
              if (kind === 'pdf') {
                return (
                  <div className="space-y-3">
                    {pdfBlobUrl ? (
                      <iframe src={pdfBlobUrl} title={previewNote.name} className="w-full rounded-lg border" style={{ height: '55vh' }} />
                    ) : (
                      <div className="flex flex-col items-center justify-center py-10 gap-3 text-muted-foreground">
                        <File className="w-12 h-12 opacity-20" />
                        <p className="text-sm">PDF preview unavailable in this browser.</p>
                      </div>
                    )}
                    <div className="flex justify-center">
                      <Button variant="outline" size="sm" className="gap-2"
                        onClick={() => {
                          const win = window.open('', '_blank');
                          if (win && pdfBlobUrl) win.location.href = pdfBlobUrl;
                        }}>
                        <Eye className="w-4 h-4" /> Open in New Tab
                      </Button>
                    </div>
                  </div>
                );
              }
              return (
                <div className="flex flex-col items-center justify-center py-12 gap-4 text-muted-foreground">
                  <File className="w-16 h-16 opacity-20" />
                  <p className="text-sm">This file type can't be previewed in the browser.</p>
                  <Button onClick={() => downloadNote(previewNote!)} className="gap-2">
                    <Download className="w-4 h-4" /> Download {previewNote.fileName ?? previewNote.name}
                  </Button>
                </div>
              );
            })()}
          </div>
          <DialogFooter className="flex-shrink-0">
            {previewNote?.contentType === 'file' && (
              <Button variant="outline" className="gap-2" onClick={() => downloadNote(previewNote)}>
                <Download className="w-4 h-4" /> Download
              </Button>
            )}
            <Button variant="outline" onClick={() => setPreviewNote(null)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={noteDialog} onOpenChange={setNoteDialog}>
        <DialogContent>
          <DialogHeader><DialogTitle>New Note — {activeFolder}</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Title</Label>
              <Input placeholder="Note title" value={noteName} onChange={e => setNoteName(e.target.value)} autoFocus />
            </div>
            <div className="space-y-2">
              <Label>Content</Label>
              <Textarea placeholder="Write your note here…" value={noteContent} onChange={e => setNoteContent(e.target.value)} rows={6} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setNoteDialog(false)}>Cancel</Button>
            <Button onClick={handleSaveNote} disabled={!noteName.trim()}>Save Note</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={uploadDialog} onOpenChange={setUploadDialog}>
        <DialogContent>
          <DialogHeader><DialogTitle>Upload File — {activeFolder}</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Display name (optional)</Label>
              <Input placeholder="Leave blank to use filename" value={uploadName} onChange={e => setUploadName(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>File</Label>
              <input ref={fileInputRef} type="file" className="hidden" onChange={e => setUploadFile(e.target.files?.[0] ?? null)} />
              <Button variant="outline" className="w-full" onClick={() => fileInputRef.current?.click()}>
                {uploadFile ? uploadFile.name : 'Choose file…'}
              </Button>
              <p className="text-xs text-muted-foreground">Images, PDFs, and documents are supported.</p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setUploadDialog(false)}>Cancel</Button>
            <Button onClick={handleUpload} disabled={!uploadFile}>Upload</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
