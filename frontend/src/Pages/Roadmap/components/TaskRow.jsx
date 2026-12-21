import React from 'react';

/** One tickable task, as a real checkbox with the whole row to aim at. */
const TaskRow = ({ task, ticked, onToggle }) => (
  <label className="task">
    <input type="checkbox" checked={ticked} onChange={onToggle} />
    <span>{task}</span>
  </label>
);

export default TaskRow;
