"use client";
import { useEffect } from "react";
import { useTasks } from "../context/TaskProvider";
import { useAuth } from "@/features/auth/context/AuthProvider";
import { useWorkspaces } from "@/features/workspaces/context/WorkspaceProvider";
import { useProjects } from "@/features/projects/context/ProjectProvider";
import * as S from "../storage/taskStorage";
import * as T from "../services/taskService";
import * as W from "@/features/workspaces/services/workspaceService";
import * as M from "@/features/projects/services/projectMemberService";
import * as P from "@/features/projects/services/persistentProjectService";
import * as PS from "@/features/projects/storage/projectStorage";
import * as WS from "@/features/workspaces/services/workspaceStorage";
import * as D from "@/features/dashboard/services/dashboardService";
import * as ST from "@/features/workspaces/services/workspaceStatisticsService";
import { getTaskEditVersion } from "../utils/taskMutationError";
export default function StatusProbe() {
  const tasks = useTasks(), auth = useAuth(), workspaces = useWorkspaces(), projects = useProjects();
  useEffect(() => {
    window.qa = { tasks, auth, workspaces, projects, S, T, W, M, P, PS, WS, D, ST, getTaskEditVersion };
    return () => { delete window.qa; };
  }, [tasks, auth, workspaces, projects]);
  return null;
}
