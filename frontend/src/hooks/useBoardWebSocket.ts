import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Board, Column, Task } from '@/types';

export function useBoardWebSocket(boardId: string) {
  const queryClient = useQueryClient();
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    if (!boardId) return;

    // We assume backend is running on 8080. In prod, this would be an env var.
    const ws = new WebSocket(`ws://localhost:8080/api/boards/${boardId}/ws`);
    wsRef.current = ws;

    ws.onmessage = (event) => {
      const payload = JSON.parse(event.data);
      
      queryClient.setQueryData(['board', boardId], (oldData: Board | undefined) => {
        if (!oldData) return oldData;
        const newData = JSON.parse(JSON.stringify(oldData)); // Deep copy

        switch (payload.type) {
          case 'COLUMN_CREATED':
            payload.data.tasks = []; // Ensure new column has empty tasks array
            newData.columns.push(payload.data);
            break;
            
          case 'COLUMN_UPDATED':
            newData.columns = newData.columns.map((c: Column) => 
              c.id === payload.data.id ? { ...c, ...payload.data, tasks: c.tasks } : c
            );
            break;

          case 'COLUMN_DELETED':
            newData.columns = newData.columns.filter((c: Column) => c.id !== payload.data.id);
            break;

          case 'TASK_CREATED':
            const colIndex = newData.columns.findIndex((c: Column) => c.id === payload.data.col_id);
            if (colIndex !== -1) {
              if (!newData.columns[colIndex].tasks) newData.columns[colIndex].tasks = [];
              newData.columns[colIndex].tasks.push(payload.data);
            }
            break;

          case 'TASK_MOVED':
            // Remove task from old column
            let movedTask = null;
            for (const col of newData.columns) {
              const tIdx = col.tasks?.findIndex((t: Task) => t.id === payload.data.id);
              if (tIdx > -1) {
                movedTask = { ...col.tasks[tIdx], ...payload.data };
                col.tasks.splice(tIdx, 1);
                break;
              }
            }
            
            // If we didn't find it locally (perhaps we just opened the board), just use the payload
            if (!movedTask) movedTask = payload.data;

            // Add to new column
            const targetCol = newData.columns.find((c: Column) => c.id === payload.data.col_id);
            if (targetCol) {
              if (!targetCol.tasks) targetCol.tasks = [];
              targetCol.tasks.push(movedTask);
              targetCol.tasks.sort((a: Task, b: Task) => a.pos - b.pos);
            }
            break;

          case 'TASK_DELETED':
             for (const col of newData.columns) {
              if (col.id === payload.data.col_id) {
                col.tasks = col.tasks.filter((t: Task) => t.id !== payload.data.id);
                break;
              }
            }
            break;
        }

        // Sort columns by pos
        newData.columns.sort((a: Column, b: Column) => a.pos - b.pos);
        return newData;
      });
    };

    return () => {
      ws.close();
    };
  }, [boardId, queryClient]);
}
