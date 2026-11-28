"use client";

import { useState } from "react";
import Button from "@/components/ui/Button";

export default function TaskCounter() {
  const [tasks, setTasks] = useState(0);

  function addTask() {
    setTasks(tasks + 1);
  }

  function removeTask() {
    if (tasks > 0) {
      setTasks(tasks - 1);
    }
  }

  function resetTasks() {
    setTasks(0);
  }

  return (
    <div className="mt-8 rounded-xl bg-white p-6 shadow">
      <h2 className="text-xl font-bold text-slate-800">
        Project Tasks
      </h2>

      <p className="my-6 text-center text-4xl font-bold text-blue-600">
        {tasks}
      </p>

      <div className="flex flex-wrap gap-3">
        <Button label="Add Task" onClick={addTask} />

        <Button label="Remove Task" onClick={removeTask} />

        <Button label="Reset" onClick={resetTasks} />
      </div>
    </div>
  );
}