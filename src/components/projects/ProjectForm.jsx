"use client";

import { useState } from "react";

export default function ProjectForm({ onAddProject }) {

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  function handleSubmit(event) {
    event.preventDefault();

    if (name.trim() === "") {
      alert("Please enter a project name.");
      return;
    }

    const newProject = {
      name: name.trim(),
      description: description.trim(),
      status: "Pending"
    };

    onAddProject(newProject);

    setName("");
    setDescription("");
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-8 w-full max-w-md rounded-xl bg-white p-6 shadow"
    >
      <h2 className="mb-6 text-2xl font-bold text-slate-800">
        Create Project
      </h2>

      <div className="mb-4">
        <label
          htmlFor="projectName"
          className="mb-2 block text-slate-700"
        >
          Project Name
        </label>

        <input
          id="projectName"
          type="text"
          value={name}
          onChange={event => setName(event.target.value)}
          placeholder="Enter project name"
          className="w-full rounded-lg border border-slate-300 p-3 text-slate-800"
          required
        />
      </div>

      <div className="mb-4">
        <label
          htmlFor="description"
          className="mb-2 block text-slate-700"
        >
          Description
        </label>

        <textarea
          id="description"
          value={description}
          onChange={event => setDescription(event.target.value)}
          placeholder="Enter project description"
          rows={4}
          className="w-full rounded-lg border border-slate-300 p-3 text-slate-800"
        />
      </div>

      <button
        type="submit"
        className="w-full rounded-lg bg-blue-600 p-3 text-white hover:bg-blue-700"
      >
        Create Project
      </button>

    </form>
  );
}