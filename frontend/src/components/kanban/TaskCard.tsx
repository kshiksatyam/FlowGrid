'use client';

import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Task } from '@/types';

interface Props {
  task: Task;
}

export function TaskCard({ task }: Props) {
  const { setNodeRef, attributes, listeners, transform, transition, isDragging } = useSortable({
    id: `task-${task.id}`,
    data: {
      type: 'Task',
      task,
    },
  });

  const style = {
    transition,
    transform: CSS.Transform.toString(transform),
  };

  if (isDragging) {
    return (
      <div
        ref={setNodeRef}
        style={style}
        className="opacity-50 border-2 border-indigo-500 rounded-lg p-3 bg-white shadow-sm dark:bg-zinc-800 h-[60px]"
      />
    );
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className="bg-white dark:bg-zinc-800 p-3 rounded-lg shadow-sm mb-2 border border-zinc-200 dark:border-zinc-700 cursor-grab hover:ring-2 hover:ring-indigo-500 active:cursor-grabbing text-zinc-800 dark:text-zinc-200"
    >
      {task.content}
    </div>
  );
}
