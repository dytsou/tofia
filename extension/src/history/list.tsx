import { isBusy } from "../app/practiceState";
import { errorMessage } from "../app/store";
import { TASKS } from "../question/tasks";
import { type Component, h } from "../shared/dom";
import type { QuestionRecord } from "./records";

type Actions = Record<"onPractice" | "onView" | "onDelete", (record: QuestionRecord) => void>;

interface Source {
  read: () => Promise<QuestionRecord[]>;
  /** Updates the list from Google Docs. */
  sync?: () => Promise<void>;
  /** Tells if that needs no sign-in window. */
  canSync?: () => Promise<boolean>;
}

export type QuestionList = Component & { onShow: () => Promise<void> };

function progress({ results }: QuestionRecord) {
  const last = results.at(-1);
  return last ? `Latest score ${last.score} / 5 (${last.label})` : "Not practiced yet";
}

function questionItem(record: QuestionRecord, { onPractice, onView, onDelete }: Actions) {
  const { type, title, createdAt, results } = record;
  const action = (name: string, run: (record: QuestionRecord) => void) => (
    <button type="button" onClick={() => run(record)} ariaLabel={`${name}: ${title}`}>
      {name}
    </button>
  );
  return (
    <li className="card stack">
      <div>
        <small>{`${TASKS[type].name} · ${createdAt}`}</small>
        <h3>{title}</h3>
        <small>{progress(record)}</small>
      </div>
      <div className="tools">
        {action("Practice again", onPractice)}
        {results.length > 0 && action("View records", onView)}
        {action("Delete", onDelete)}
      </div>
    </li>
  );
}

export function questionList({ read, sync, canSync }: Source, actions: Actions): QuestionList {
  const list = <ul className="plain stack" />;
  const empty = (
    <p className="muted" hidden>
      Questions you generate or paste appear here, so you can practice them again and review your records.
    </p>
  );
  const syncStatus = <p role="status" className="muted" />;
  const syncButton = h("button", { type: "button", hidden: !sync }, "Sync with Google Docs");
  const element = h(
    "fieldset",
    { className: "stack" },
    <legend>Your questions</legend>,
    <div className="row">
      {syncButton}
      {syncStatus}
    </div>,
    empty,
    list,
  );

  async function load() {
    const records = await read();
    empty.hidden = records.length > 0;
    list.replaceChildren(...records.map((record) => questionItem(record, actions)));
  }

  async function runSync() {
    syncButton.disabled = true;
    syncStatus.textContent = "Syncing…";
    try {
      await sync?.();
      syncStatus.textContent = "Up to date with Google Docs.";
    } catch (e) {
      syncStatus.textContent = `Not synced. ${errorMessage(e)}`;
    }
    syncButton.disabled = false;
    await load();
  }
  syncButton.addEventListener("click", runSync);

  return {
    element,
    update(state) {
      element.disabled = isBusy(state);
      if (!element.disabled) void load();
    },
    /** On its own only where no sign-in window would pop up. */
    async onShow() {
      if (sync && !syncButton.disabled && (await canSync?.())) await runSync();
    },
  };
}
