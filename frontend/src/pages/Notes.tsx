import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import api from "../api";
import type { Note } from "../types";

/** Notes page: lists the user's notes and supports creating and deleting them. */
export default function Notes() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get<Note[]>("/notes/")
      .then((res) => setNotes(res.data))
      .catch(() => setError("Could not load notes."));
  }, []);

  async function addNote(e: FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    setError("");
    try {
      const { data } = await api.post<Note>("/notes/", { title, body });
      setNotes([data, ...notes]);
      setTitle("");
      setBody("");
    } catch {
      setError("Could not create the note.");
    }
  }

  async function removeNote(id: number): Promise<void> {
    setError("");
    try {
      await api.delete(`/notes/${id}/`);
      setNotes(notes.filter((n) => n.id !== id));
    } catch {
      setError("Could not delete the note.");
    }
  }

  return (
    <div>
      <div className="card">
        <h2>New note</h2>
        {error && <p className="error">{error}</p>}
        <form onSubmit={addNote}>
          <input
            placeholder="Title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
          <textarea
            placeholder="Body (optional)"
            rows={3}
            value={body}
            onChange={(e) => setBody(e.target.value)}
          />
          <button>Add note</button>
        </form>
      </div>

      <ul className="note-list">
        {notes.map((note) => (
          <li key={note.id}>
            <div className="note-body">
              <h3>{note.title}</h3>
              {note.body && <p className="muted">{note.body}</p>}
            </div>
            <button className="link" onClick={() => removeNote(note.id)}>
              Delete
            </button>
          </li>
        ))}
      </ul>
      {notes.length === 0 && !error && (
        <p className="muted">No notes yet — create your first one above.</p>
      )}
    </div>
  );
}
