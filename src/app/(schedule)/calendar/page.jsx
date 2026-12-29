import DeadlineCalendar from "@/features/schedule/DeadlineCalendar";

export default async function CalendarPage({ searchParams }) {
  const { workspace } = await searchParams;
  return <DeadlineCalendar initialWorkspace={typeof workspace === "string" ? workspace : "all"} />;
}
