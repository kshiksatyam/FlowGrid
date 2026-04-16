'use client';

import { useSortable } from '@dnd-kit/sortable';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Column as ColumnType } from '@/types';
import { TaskCard } from './TaskCard';
import { useMemo } from 'react';

interface Props {
  column: ColumnType;
  children?: React.ReactNode;
}

export function Column({ column, children }: Props) {
  const tasks = column.tasks || [];
  const taskIds = useMemo(() => tasks.map((t) => `task-${t.id}`), [tasks]);

  const { setNodeRef, attributes, listeners, transform, transition, isDragging } = useSortable({
    id: `col-${column.id}`,
    data: {
      type: 'Column',
      column,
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
        className="opacity-40 border-2 border-indigo-500 rounded-xl w-[300px] h-[500px] flex-shrink-0 bg-zinc-200 dark:bg-zinc-800"
      />
    );
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="bg-zinc-100 dark:bg-zinc-900 w-[300px] flex-shrink-0 rounded-xl flex flex-col max-h-full"
    >
      <div
        {...attributes}
        {...listeners}
        className="p-4 font-bold text-zinc-900 dark:text-zinc-100 flex items-center justify-between cursor-grab border-b border-zinc-200 dark:border-zinc-800"
      >
        {column.name}
      </div>
      
      <div className="flex-1 p-2 overflow-y-auto">
        <SortableContext items={taskIds} strategy={verticalListSortingStrategy}>
          {tasks.map((task) => (
            <TaskCard key={task.id} task={task} />
          ))}
        </SortableContext>
        {children}
      </div>
    </div>
  );
}
