'use client';

import { useParams, useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { BoardContainer } from '@/components/kanban/BoardContainer';
import { useBoardWebSocket } from '@/hooks/useBoardWebSocket';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';

export default function BoardPage() {
  const params = useParams();
  const router = useRouter();
  const boardId = params.id as string;

  const { data: board, isLoading, error } = useQuery({
    queryKey: ['board', boardId],
    queryFn: async () => {
      const res = await api.get(`/boards/${boardId}`);
      if (!res.data.columns) res.data.columns = []; // ensure columns array
      res.data.columns.forEach((c: any) => {
        if (!c.tasks) c.tasks = []; // ensure tasks array
      });
      return res.data;
    },
  });

  useBoardWebSocket(boardId);

  if (isLoading) return <div className="flex h-screen items-center justify-center dark:bg-zinc-950 dark:text-white">Loading board...</div>;
  if (error) return <div className="flex h-screen items-center justify-center text-red-500">Board not found or you don't have access.</div>;

  return (
    <div className="flex flex-col h-screen bg-white dark:bg-zinc-950 overflow-hidden">
      <header className="h-16 border-b border-zinc-200 dark:border-zinc-800 flex items-center px-4 shrink-0 bg-white dark:bg-zinc-900 justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.push('/dashboard')}>
            <ArrowLeft className="h-5 w-5 text-zinc-600 dark:text-zinc-300" />
          </Button>
          <h1 className="text-xl font-bold tracking-tight text-zinc-900 dark:text-white">{board.name}</h1>
        </div>
        <div className="flex items-center gap-2">
          {/* Avatar placeholders or user options can go here */}
          <div className="h-8 w-8 rounded-full bg-indigo-500 flex items-center justify-center text-white text-sm font-medium">U</div>
        </div>
      </header>
      
      <main className="flex-1 overflow-hidden bg-zinc-50/50 dark:bg-black/20">
        {board && <BoardContainer board={board} />}
      </main>
    </div>
  );
}
