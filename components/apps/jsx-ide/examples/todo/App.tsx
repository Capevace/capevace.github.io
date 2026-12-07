import React, { useMemo, useState } from "react";
import { Counter } from "./Counter";
import "./styles.css";

// ── Plain React UI, in TypeScript ── state, lists, forms and a component
// from another file (Counter.tsx). Types are stripped, not checked.
const TITLE = "Things to do";
const ACCENT = "#7a2fc0";
const START_WITH = ["Edit App.tsx", "Break something", "Fix it again"];

type Todo = { id: number; text: string; done: boolean };
type Filter = "all" | "open" | "done";

let nextId = 1;
const make = (text: string): Todo => ({ id: nextId++, text, done: false });

export default function App() {
  const [todos, setTodos] = useState<Todo[]>(() => START_WITH.map(make));
  const [draft, setDraft] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  const shown = useMemo(
    () => todos.filter((t) => (filter === "all" ? true : filter === "done" ? t.done : !t.done)),
    [todos, filter],
  );
  const open = todos.filter((t) => !t.done).length;

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    setTodos([...todos, make(draft.trim())]);
    setDraft("");
  };
  const toggle = (id: number) => setTodos(todos.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  const remove = (id: number) => setTodos(todos.filter((t) => t.id !== id));

  return (
    <main className="card" style={{ "--accent": ACCENT } as React.CSSProperties}>
      <h1>{TITLE}</h1>
      <form onSubmit={add}>
        <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="What needs doing?" />
        <button type="submit">Add</button>
      </form>

      <ul>
        {shown.map((t) => (
          <li key={t.id} className={t.done ? "done" : ""}>
            <label>
              <input type="checkbox" checked={t.done} onChange={() => toggle(t.id)} />
              <span>{t.text}</span>
            </label>
            <button className="x" onClick={() => remove(t.id)} aria-label={`Delete ${t.text}`}>
              ×
            </button>
          </li>
        ))}
        {shown.length === 0 && <li className="empty">Nothing here.</li>}
      </ul>

      <footer>
        <span>{open} open</span>
        {(["all", "open", "done"] as Filter[]).map((f) => (
          <button key={f} aria-pressed={filter === f} onClick={() => setFilter(f)}>
            {f}
          </button>
        ))}
      </footer>

      <Counter label="Coffees today" />
    </main>
  );
}
