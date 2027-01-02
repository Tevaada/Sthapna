import {
  PROJECT_LIMITS,
  PROJECT_STATUS,
} from "../constants/projectConstants";

export function isValidProjectDate(value) {
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value)
  ) {
    return false;
  }

  const date = new Date(`${value}T00:00:00Z`);

  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
}

export function validateProjectData(projectData) {
  const errors = {};

  const name =
    typeof projectData?.name === "string"
      ? projectData.name.trim()
      : "";

  const description =
    typeof projectData?.description === "string"
      ? projectData.description.trim()
      : "";

  const startDate = projectData?.startDate || null;
  const dueDate = projectData?.dueDate || null;

  if (name.length < PROJECT_LIMITS.NAME_MIN_LENGTH) {
    errors.name = `Project name must contain at least ${PROJECT_LIMITS.NAME_MIN_LENGTH} characters.`;
  } else if (
    name.length > PROJECT_LIMITS.NAME_MAX_LENGTH
  ) {
    errors.name = `Project name cannot exceed ${PROJECT_LIMITS.NAME_MAX_LENGTH} characters.`;
  }

  if (
    description.length >
    PROJECT_LIMITS.DESCRIPTION_MAX_LENGTH
  ) {
    errors.description = `Description cannot exceed ${PROJECT_LIMITS.DESCRIPTION_MAX_LENGTH} characters.`;
  }

  if (startDate && !isValidProjectDate(startDate)) {
    errors.startDate = "Please enter a valid start date.";
  }

  if (dueDate && !isValidProjectDate(dueDate)) {
    errors.dueDate = "Please enter a valid due date.";
  }

  if (
    startDate &&
    dueDate &&
    !errors.startDate &&
    !errors.dueDate &&
    dueDate < startDate
  ) {
    errors.dueDate =
      "Due date cannot be earlier than the start date.";
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,

    values: {
      name,
      description,
      startDate,
      dueDate,
    },
  };
}

export function isValidProjectStatus(status) {
  return Object.values(PROJECT_STATUS).includes(
    status
  );
}

export function isValidProjectProgress(progress) {
  return (
    typeof progress === "number" &&
    Number.isFinite(progress) &&
    progress >= 0 &&
    progress <= 100
  );
}