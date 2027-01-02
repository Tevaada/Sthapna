"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { useAuth } from "@/features/auth/context/AuthProvider";
import { useWorkspaces } from "@/features/workspaces/context/WorkspaceProvider";
import { WORKSPACE_PROJECT_CHANGE_EVENT } from "@/features/projects/storage/projectStorage";
import { getWorkspaceSchedule } from "@/features/tasks/services/taskService";
import useTaskDeadlineDate from "@/features/tasks/hooks/useTaskDeadlineDate";
import { buildNotifications } from "./scheduleModel";
import { readNotificationState, markNotificationsRead } from "./notificationState";
import { listAnnouncementNotifications, subscribeChannels } from "@/features/channels/channelService";

const ScheduleContext = createContext(null);
const readEvent = "sthapna-notification-read";
const collections = new Set(["sthapna_workspace_data", "sthapna_project_data", "sthapna_task_data", null]);

export function ScheduleProvider({ children }) {
  const { user } = useAuth();
  const { workspaces, isLoading, error, refreshWorkspaces } = useWorkspaces();
  const [generation, setGeneration] = useState(0);
  const [readGeneration, setReadGeneration] = useState(0);
  const [snapshot, setSnapshot] = useState(null);
  const [readSnapshot, setReadSnapshot] = useState(null);
  const [announcementSnapshot, setAnnouncementSnapshot] = useState(null);
  const [channelGeneration, setChannelGeneration] = useState(0);
  const today = useTaskDeadlineDate();
  const userId = user?.id;

  useEffect(() => {
    const refresh = () => setGeneration((value) => value + 1);
    const refreshRead = () => setReadGeneration((value) => value + 1);
    const refreshAnnouncements = () => setChannelGeneration((value) => value + 1);
    function onStorage(event) {
      if (event.storageArea === window.localStorage && collections.has(event.key)) refresh();
    }
    function onFocus() {
      refresh();
      refreshRead();
      refreshAnnouncements();
    }
    const channel = typeof BroadcastChannel === "function" ? new BroadcastChannel(readEvent) : null;
    if (channel) channel.onmessage = refreshRead;
    const unsubscribe = subscribeChannels(refreshAnnouncements);
    window.addEventListener("storage", onStorage);
    window.addEventListener(WORKSPACE_PROJECT_CHANGE_EVENT, refresh);
    window.addEventListener("focus", onFocus);
    return () => {
      channel?.close();
      unsubscribe();
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(WORKSPACE_PROJECT_CHANGE_EVENT, refresh);
      window.removeEventListener("focus", onFocus);
    };
  }, []);

  useEffect(() => {
    if (!user || isLoading || error) return;
    let active = true;
    Promise.all(workspaces.map(({ workspace }) => getWorkspaceSchedule(user, workspace.id)))
      .then((lists) => {
        if (active) setSnapshot({ userId, workspaces, generation, entries: lists.flat() });
      }, () => {
        if (active) setSnapshot({ userId, workspaces, generation, error: true });
      });
    return () => { active = false; };
  }, [user, userId, workspaces, isLoading, error, generation]);

  useEffect(() => {
    if (!user || isLoading || error) return;
    let active = true;
    listAnnouncementNotifications(user).then((items) => {
      if (active) setAnnouncementSnapshot({ userId, workspaces, channelGeneration, items });
    }, () => {
      if (active) setAnnouncementSnapshot({ userId, workspaces, channelGeneration, error: true });
    });
    return () => { active = false; };
  }, [user, userId, workspaces, isLoading, error, channelGeneration]);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    readNotificationState(userId).then((ids) => {
      if (active) setReadSnapshot({ userId, readGeneration, ids });
    }, () => {
      if (active) setReadSnapshot({ userId, readGeneration, error: true });
    });
    return () => { active = false; };
  }, [userId, readGeneration]);

  const current = !isLoading && !error && snapshot?.userId === userId &&
    snapshot?.workspaces === workspaces && snapshot?.generation === generation;
  const currentRead = readSnapshot?.userId === userId && readSnapshot?.readGeneration === readGeneration;
  const entries = current ? snapshot.entries ?? null : null;
  const ids = currentRead ? readSnapshot.ids : null;
  const currentAnnouncements = !isLoading && !error && announcementSnapshot?.userId === userId &&
    announcementSnapshot?.workspaces === workspaces && announcementSnapshot?.channelGeneration === channelGeneration;
  const announcements = currentAnnouncements ? announcementSnapshot.items : null;
  const notifications = entries && ids && today && announcements
    ? [...buildNotifications(entries, user, today), ...announcements]
    .sort((a, b) => b.at.slice(0, 10).localeCompare(a.at.slice(0, 10)) ||
      Number(a.dateOnly) - Number(b.dateOnly) || Date.parse(b.at) - Date.parse(a.at) || a.id.localeCompare(b.id))
    .map((item) => ({ ...item, read: ids.has(item.id) })) : null;

  async function markRead(items) {
    if (!notifications) throw new Error("Notifications are unavailable.");
    const allowed = new Set(notifications.map(({ id }) => id));
    await markNotificationsRead(userId, items.filter((id) => allowed.has(id)));
    setReadGeneration((value) => value + 1);
    if (typeof BroadcastChannel === "function") {
      const channel = new BroadcastChannel(readEvent);
      channel.postMessage(null);
      channel.close();
    }
  }

  return (
    <ScheduleContext.Provider value={{
      entries, notifications, today, workspaces,
      error: Boolean(error || (current && snapshot.error)),
      readError: Boolean((currentRead && readSnapshot.error) || (currentAnnouncements && announcementSnapshot.error)),
      markRead,
      retry() {
        if (error) void refreshWorkspaces();
        setGeneration((value) => value + 1);
        setReadGeneration((value) => value + 1);
        setChannelGeneration((value) => value + 1);
      },
    }}>
      {children}
    </ScheduleContext.Provider>
  );
}

export function useSchedule() {
  return useContext(ScheduleContext);
}
