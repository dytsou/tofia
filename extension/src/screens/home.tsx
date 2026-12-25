import { isBusy } from "../app/practiceState";
import type { QuestionList } from "../history/list";
import { EXAMPLES } from "../question/examples";
import { TASKS, type Task } from "../question/tasks";
import { h, onSubmit } from "../shared/dom";
import type { QuestionType } from "../shared/timers";

const taskOption = (value: string, { section, name, detail }: Task, selected: string) => (
  <label className="task">
    <input type="radio" name="task" value={value} checked={value === selected} />
    <small>{section}</small>
    <span>{name}</span>
    <small>{detail}</small>
  </label>
);

function customQuestion(selected: QuestionType, onUse: (text: string) => void) {
  const text = h("textarea", { id: "custom", required: true, "aria-describedby": "custom-help" });
  const button = h("button", { type: "submit" }, "Use this question");
  const help = <small id="custom-help" />;
  let example = "";
  /** Shows the task's example, unless the user has already written something. */
  const showExample = (type: QuestionType) => {
    help.textContent = EXAMPLES[type].help;
    if (text.value === example) text.value = EXAMPLES[type].text;
    example = EXAMPLES[type].text;
  };
  showExample(selected);
  const element = (
    <details>
      <summary>Use my own question</summary>
      <form className="stack" onSubmit={onSubmit(() => onUse(text.value))}>
        <label htmlFor="custom">Your question</label>
        {text}
        {help}
        {button}
      </form>
    </details>
  );
  return { element, button, showExample };
}

interface Actions {
  onGenerate: (type: QuestionType) => void;
  onUseCustom: (type: QuestionType, text: string) => void;
}

export function homeScreen(selected: QuestionType, questions: QuestionList, { onGenerate, onUseCustom }: Actions): QuestionList {
  const tasks = h(
    "fieldset",
    {},
    <legend>Choose a task</legend>,
    <div className="tasks">
      {Object.entries(TASKS).map(([value, task]) => taskOption(value, task, selected))}
    </div>,
  );
  const selectedTask = () =>
    tasks.querySelector<HTMLInputElement>("input:checked")!.value as QuestionType;
  const generate = h("button", { type: "submit", className: "primary" }, "Generate question");
  const custom = customQuestion(selected, (text) => onUseCustom(selectedTask(), text));
  tasks.addEventListener("change", () => custom.showExample(selectedTask()));
  return {
    element: (
      <div className="screen">
        <header className="topbar">
          <h1 className="title" tabIndex={-1}>Tofia</h1>
        </header>
        <main className="page stack">
          <form className="stack" onSubmit={onSubmit(() => onGenerate(selectedTask()))}>
            {tasks}
            {generate}
          </form>
          {custom.element}
          {questions.element}
        </main>
      </div>
    ),
    update(state) {
      for (const control of [tasks, generate, custom.button]) control.disabled = isBusy(state);
      questions.update(state);
    },
    onShow: questions.onShow,
  };
}
