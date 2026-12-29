import notesJson from "../../data/notes.json";

export type StaticNote = {
  id: number;
  title: string;
  driveLink: string;
  downloadLink: string;
};

export const staticNotes: StaticNote[] = notesJson as StaticNote[];

// Existing admin route modules are built in the static deployment even though
// the proxy prevents users from reaching them.
export const NOTE_SELECT_INNER = "";

export function getAllStaticNotes(): StaticNote[] {
  return staticNotes;
}

export function getNoteById(noteId: string): StaticNote | null {
  const id = Number(noteId);
  return staticNotes.find((note) => note.id === id) ?? null;
}

export function searchStaticNotes(query: string): StaticNote[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return staticNotes;
  return staticNotes.filter((note) =>
    note.title.toLowerCase().includes(normalized),
  );
}
