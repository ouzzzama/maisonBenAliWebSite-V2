import { TasksView } from "@/components/rh/tasks-view";
import { listRows } from "@/lib/repo";
import type { Task } from "@/lib/demo-data";

export const dynamic = "force-dynamic";

export default async function HumanResourcesPage() {
  const tasks = (await listRows("tasks")) as unknown as Task[];
  return <TasksView initial={tasks} />;
}
