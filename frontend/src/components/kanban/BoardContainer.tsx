'use client';

import { DndContext, DragEndEvent, DragOverEvent, DragStartEvent, PointerSensor, useSensor, useSensors, closestCorners, DragOverlay, defaultDropAnimationSideEffects } from '@dnd-kit/core';
import { SortableContext, horizontalListSortingStrategy, arrayMove } from '@dnd-kit/sortable';
import { Board, Column as ColumnType, Task } from '@/types';
import { Column } from './Column';
import { TaskCard } from './TaskCard';
import { useMemo, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';

interface Props {
  board: Board;
}

export function BoardContainer({ board }: Props) {
  const queryClient = useQueryClient();
  const [activeColumn, setActiveColumn] = useState<ColumnType | null>(null);
  const [activeTask, setActiveTask] = useState<Task | null>(null);

  const columns = useMemo(() => {
    let cols = board.columns || [];
    cols = [...cols].sort((a, b) => a.pos - b.pos);
    return cols;
  }, [board.columns]);

  const colIds = useMemo(() => columns.map((col) => `col-${col.id}`), [columns]);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    })
  );

  const updateTaskMutation = useMutation({
    mutationFn: async (vars: { id: number; col_id: number; pos: number }) => {
      const res = await api.put(`/tasks/${vars.id}`, vars);
      return res.data;
    },
    // We already optimistically updated UI via queryClient.setQueryData
    onSuccess: () => {},
  });

  const updateColumnMutation = useMutation({
    mutationFn: async (vars: { id: number; pos: number }) => {
      const res = await api.put(`/cols/${vars.id}`, vars);
      return res.data;
    },
  });

  const createTaskMutation = useMutation({
    mutationFn: async (vars: { col_id: number; content: string; pos: number }) => {
      const res = await api.post(`/cols/${vars.col_id}/tasks`, vars);
      return res.data;
    },
  });

  const createColumnMutation = useMutation({
    mutationFn: async (vars: { board_id: number; name: string; pos: number }) => {
      const res = await api.post(`/boards/${vars.board_id}/cols`, vars);
      return res.data;
    },
  });

  const getNewColumnPos = () => {
    if (columns.length === 0) return 65535;
    return columns[columns.length - 1].pos + 65535;
  };

  const handleCreateColumn = () => {
    const name = window.prompt('Enter column name:');
    if (!name) return;
    createColumnMutation.mutate({ board_id: board.id, name, pos: getNewColumnPos() });
  };

  const handleCreateTask = (colId: number, tasks: Task[]) => {
    const content = window.prompt('Enter task description:');
    if (!content) return;
    const pos = tasks.length > 0 ? tasks[tasks.length - 1].pos + 65535 : 65535;
    createTaskMutation.mutate({ col_id: colId, content, pos });
  };

  const onDragStart = (e: DragStartEvent) => {
    if (e.active.data.current?.type === 'Column') {
      setActiveColumn(e.active.data.current.column);
      return;
    }
    if (e.active.data.current?.type === 'Task') {
      setActiveTask(e.active.data.current.task);
      return;
    }
  };

  const onDragOver = (e: DragOverEvent) => {
    const { active, over } = e;
    if (!over) return;
    
    const activeId = active.id;
    const overId = over.id;
    
    if (activeId === overId) return;

    const isActiveTask = active.data.current?.type === 'Task';
    const isOverTask = over.data.current?.type === 'Task';
    const isOverColumn = over.data.current?.type === 'Column';

    if (!isActiveTask) return;

    // Moving Task over Task
    if (isActiveTask && isOverTask) {
      queryClient.setQueryData(['board', board.id.toString()], (oldData: Board) => {
        const newData = JSON.parse(JSON.stringify(oldData));
        const activeColId = active.data.current?.task.col_id;
        const overColId = over.data.current?.task.col_id;

        const activeColIdx = newData.columns.findIndex((c: ColumnType) => c.id === activeColId);
        const overColIdx = newData.columns.findIndex((c: ColumnType) => c.id === overColId);

        if (activeColIdx === -1 || overColIdx === -1) return newData;

        const activeTaskIdx = newData.columns[activeColIdx].tasks.findIndex((t: Task) => t.id === active.data.current?.task.id);
        const overTaskIdx = newData.columns[overColIdx].tasks.findIndex((t: Task) => t.id === over.data.current?.task.id);

        if (activeColId === overColId) {
          // Same column sort
          newData.columns[activeColIdx].tasks = arrayMove(newData.columns[activeColIdx].tasks, activeTaskIdx, overTaskIdx);
        } else {
          // Cross column drop optimistic wait
          const [removed] = newData.columns[activeColIdx].tasks.splice(activeTaskIdx, 1);
          removed.col_id = overColId;
          newData.columns[overColIdx].tasks.splice(overTaskIdx, 0, removed);
        }

        return newData;
      });
    }

    // Moving Task over empty column dropzone
    if (isActiveTask && isOverColumn) {
      queryClient.setQueryData(['board', board.id.toString()], (oldData: Board) => {
        const newData = JSON.parse(JSON.stringify(oldData));
        const activeColId = active.data.current?.task.col_id;
        const overColId = over.data.current?.column.id;

        const activeColIdx = newData.columns.findIndex((c: ColumnType) => c.id === activeColId);
        const overColIdx = newData.columns.findIndex((c: ColumnType) => c.id === overColId);

        if (activeColIdx === -1 || overColIdx === -1) return newData;

        const activeTaskIdx = newData.columns[activeColIdx].tasks.findIndex((t: Task) => t.id === active.data.current?.task.id);
        
        // Remove from old, push to new (if not already there)
        const [removed] = newData.columns[activeColIdx].tasks.splice(activeTaskIdx, 1);
        removed.col_id = overColId;
        newData.columns[overColIdx].tasks.push(removed);

        return newData;
      });
    }
  };

  const onDragEnd = (e: DragEndEvent) => {
    setActiveColumn(null);
    setActiveTask(null);

    const { active, over } = e;
    if (!over) return;

    if (active.id === over.id) return;

    // Column Reorder
    if (active.data.current?.type === 'Column') {
      const activeIdx = columns.findIndex(c => `col-${c.id}` === active.id);
      const overIdx = columns.findIndex(c => `col-${c.id}` === over.id);

      if (activeIdx !== overIdx) {
        let newPos = 0;
        if (overIdx === 0) {
          newPos = columns[0].pos / 2;
        } else if (overIdx === columns.length - 1) {
          newPos = columns[columns.length - 1].pos + 65535;
        } else {
          const isMovingRight = overIdx > activeIdx;
          const leftCol = columns[isMovingRight ? overIdx : overIdx - 1];
          const rightCol = columns[isMovingRight ? overIdx + 1 : overIdx];
          newPos = (leftCol.pos + rightCol.pos) / 2;
        }

        queryClient.setQueryData(['board', board.id.toString()], (oldData: Board) => {
          const newData = JSON.parse(JSON.stringify(oldData));
          newData.columns = arrayMove(newData.columns, activeIdx, overIdx);
          newData.columns[overIdx].pos = newPos;
          return newData;
        });

        updateColumnMutation.mutate({ id: active.data.current?.column.id, pos: newPos });
      }
      return;
    }

    // Task Reorder / Move
    if (active.data.current?.type === 'Task') {
      const updatedBoard = queryClient.getQueryData(['board', board.id.toString()]) as Board;
      
      let targetTask = null;
      let targetColTasks = null;
      let targetIdx = -1;

      for (const col of updatedBoard.columns) {
        const idx = col.tasks?.findIndex((t: Task) => t.id === active.data.current?.task.id);
        if (idx !== undefined && idx > -1) {
          targetTask = col.tasks[idx];
          targetColTasks = col.tasks;
          targetIdx = idx;
          break;
        }
      }

      if (!targetTask || !targetColTasks) return;

      let newPos = 0;
      if (targetColTasks.length === 1) {
        newPos = 65535;
      } else if (targetIdx === 0) {
         newPos = targetColTasks[1].pos / 2;
      } else if (targetIdx === targetColTasks.length - 1) {
         newPos = targetColTasks[targetIdx - 1].pos + 65535;
      } else {
         newPos = (targetColTasks[targetIdx - 1].pos + targetColTasks[targetIdx + 1].pos) / 2;
      }

      // Final cache update for position
      queryClient.setQueryData(['board', board.id.toString()], (oldData: Board) => {
        const newData = JSON.parse(JSON.stringify(oldData));
        for (const col of newData.columns) {
          const idx = col.tasks?.findIndex((t: Task) => t.id === targetTask.id);
          if (idx !== undefined && idx > -1) {
            col.tasks[idx].pos = newPos;
          }
        }
        return newData;
      });

      updateTaskMutation.mutate({ id: targetTask.id, col_id: targetTask.col_id, pos: newPos });
    }
  };

  const dropAnimation = {
    sideEffects: defaultDropAnimationSideEffects({ styles: { active: { opacity: '0.5' } } }),
  };

  return (
    <div className="flex h-full w-full gap-4 overflow-x-auto p-4">
      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={onDragStart}
        onDragOver={onDragOver}
        onDragEnd={onDragEnd}
      >
        <div className="flex gap-4">
          <SortableContext items={colIds} strategy={horizontalListSortingStrategy}>
            {columns.map((col) => (
              <Column key={col.id} column={col}>
                <Button 
                  variant="ghost" 
                  className="w-full mt-2 justify-start text-zinc-500 hover:text-zinc-900 border-none rounded bg-transparent hover:bg-zinc-200 dark:hover:bg-zinc-700"
                  onClick={() => handleCreateTask(col.id, col.tasks)}
                >
                  + Add task
                </Button>
              </Column>
            ))}
          </SortableContext>

          <Button 
            className="w-[300px] flex-shrink-0 h-[56px] border-dashed border-2 bg-transparent text-zinc-600 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800"
            onClick={handleCreateColumn}
          >
            + Add column
          </Button>
        </div>

        <DragOverlay dropAnimation={dropAnimation}>
          {activeColumn && <Column column={activeColumn} />}
          {activeTask && <TaskCard task={activeTask} />}
        </DragOverlay>
      </DndContext>
    </div>
  );
}
