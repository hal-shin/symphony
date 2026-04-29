import { useMemo, useState } from 'react';

const columns = [
  {
    id: 'backlog',
    title: 'Backlog',
    hint: 'Ideas and unsorted work',
  },
  {
    id: 'doing',
    title: 'In Progress',
    hint: 'Active work in motion',
  },
  {
    id: 'done',
    title: 'Done',
    hint: 'Finished and verified',
  },
];

const initialTasks = [
  {
    id: 'task-1',
    title: 'Draft onboarding checklist',
    description: 'Capture the first-run steps and owners for the launch plan.',
    owner: 'Ari',
    priority: 'High',
    status: 'backlog',
  },
  {
    id: 'task-2',
    title: 'Wire up project analytics',
    description: 'Confirm event names, payloads, and dashboard coverage.',
    owner: 'Noah',
    priority: 'Medium',
    status: 'doing',
  },
  {
    id: 'task-3',
    title: 'Review mobile board layout',
    description: 'Check the board at narrow widths and note polish items.',
    owner: 'Mina',
    priority: 'Low',
    status: 'doing',
  },
  {
    id: 'task-4',
    title: 'Publish kickoff notes',
    description: 'Share the summary and decision log with stakeholders.',
    owner: 'Sam',
    priority: 'Medium',
    status: 'done',
  },
];

const emptyTask = {
  title: '',
  description: '',
  owner: '',
  priority: 'Medium',
  status: 'backlog',
};

const priorityTone = {
  High: 'priorityHigh',
  Medium: 'priorityMedium',
  Low: 'priorityLow',
};

function App() {
  const [tasks, setTasks] = useState(initialTasks);
  const [draft, setDraft] = useState(emptyTask);

  const groupedTasks = useMemo(() => {
    return columns.reduce((groups, column) => {
      groups[column.id] = tasks.filter((task) => task.status === column.id);
      return groups;
    }, {});
  }, [tasks]);

  const totalTasks = tasks.length;
  const completedTasks = groupedTasks.done?.length ?? 0;

  function updateDraft(field, value) {
    setDraft((current) => ({
      ...current,
      [field]: value,
    }));
  }

  function addTask(event) {
    event.preventDefault();

    const title = draft.title.trim();
    if (!title) {
      return;
    }

    const task = {
      id: crypto.randomUUID(),
      title,
      description: draft.description.trim() || 'No details added yet.',
      owner: draft.owner.trim() || 'Unassigned',
      priority: draft.priority,
      status: draft.status,
    };

    setTasks((current) => [task, ...current]);
    setDraft(emptyTask);
  }

  function moveTask(taskId, direction) {
    setTasks((current) =>
      current.map((task) => {
        if (task.id !== taskId) {
          return task;
        }

        const currentIndex = columns.findIndex((column) => column.id === task.status);
        const nextIndex = Math.min(Math.max(currentIndex + direction, 0), columns.length - 1);

        return {
          ...task,
          status: columns[nextIndex].id,
        };
      }),
    );
  }

  return (
    <main className="appShell">
      <section className="boardHeader" aria-labelledby="board-title">
        <div>
          <p className="eyebrow">Team todo board</p>
          <h1 id="board-title">Kanban Work Queue</h1>
        </div>

        <dl className="summaryStrip" aria-label="Board summary">
          <div>
            <dt>Total</dt>
            <dd>{totalTasks}</dd>
          </div>
          <div>
            <dt>Done</dt>
            <dd>{completedTasks}</dd>
          </div>
          <div>
            <dt>Open</dt>
            <dd>{totalTasks - completedTasks}</dd>
          </div>
        </dl>
      </section>

      <form className="taskComposer" onSubmit={addTask} aria-label="Add a task">
        <div className="fieldGroup titleField">
          <label htmlFor="task-title">Task</label>
          <input
            id="task-title"
            value={draft.title}
            onChange={(event) => updateDraft('title', event.target.value)}
            placeholder="Add a task"
            required
          />
        </div>

        <div className="fieldGroup">
          <label htmlFor="task-owner">Owner</label>
          <input
            id="task-owner"
            value={draft.owner}
            onChange={(event) => updateDraft('owner', event.target.value)}
            placeholder="Name"
          />
        </div>

        <div className="fieldGroup">
          <label htmlFor="task-priority">Priority</label>
          <select
            id="task-priority"
            value={draft.priority}
            onChange={(event) => updateDraft('priority', event.target.value)}
          >
            <option>High</option>
            <option>Medium</option>
            <option>Low</option>
          </select>
        </div>

        <div className="fieldGroup">
          <label htmlFor="task-status">Column</label>
          <select
            id="task-status"
            value={draft.status}
            onChange={(event) => updateDraft('status', event.target.value)}
          >
            {columns.map((column) => (
              <option key={column.id} value={column.id}>
                {column.title}
              </option>
            ))}
          </select>
        </div>

        <div className="fieldGroup detailsField">
          <label htmlFor="task-details">Details</label>
          <textarea
            id="task-details"
            value={draft.description}
            onChange={(event) => updateDraft('description', event.target.value)}
            placeholder="What needs to happen?"
            rows="3"
          />
        </div>

        <button className="addButton" type="submit">
          Add task
        </button>
      </form>

      <section className="boardGrid" aria-label="Kanban board">
        {columns.map((column) => (
          <article className="boardColumn" key={column.id}>
            <header className="columnHeader">
              <div>
                <h2>{column.title}</h2>
                <p>{column.hint}</p>
              </div>
              <span className="taskCount">{groupedTasks[column.id].length}</span>
            </header>

            <div className="taskList">
              {groupedTasks[column.id].map((task) => {
                const columnIndex = columns.findIndex((item) => item.id === task.status);

                return (
                  <article className="taskCard" key={task.id}>
                    <div className="taskCardHeader">
                      <h3>{task.title}</h3>
                      <span className={`priorityPill ${priorityTone[task.priority]}`}>
                        {task.priority}
                      </span>
                    </div>

                    <p>{task.description}</p>

                    <footer className="taskFooter">
                      <span>{task.owner}</span>
                      <div className="moveControls" aria-label={`Move ${task.title}`}>
                        <button
                          type="button"
                          onClick={() => moveTask(task.id, -1)}
                          disabled={columnIndex === 0}
                        >
                          Back
                        </button>
                        <button
                          type="button"
                          onClick={() => moveTask(task.id, 1)}
                          disabled={columnIndex === columns.length - 1}
                        >
                          Next
                        </button>
                      </div>
                    </footer>
                  </article>
                );
              })}

              {groupedTasks[column.id].length === 0 && (
                <p className="emptyColumn">No tasks in this column.</p>
              )}
            </div>
          </article>
        ))}
      </section>
    </main>
  );
}

export default App;
