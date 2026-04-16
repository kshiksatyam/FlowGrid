'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';

type Board = {
  id: number;
  name: string;
};

export default function DashboardPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [newBoardName, setNewBoardName] = useState('');

  const { data: boards, isLoading } = useQuery<Board[]>({
    queryKey: ['boards'],
    queryFn: async () => {
      const res = await api.get('/boards');
      return res.data;
    },
  });

  const createBoardMutation = useMutation({
    mutationFn: async (name: string) => {
      const res = await api.post('/boards', { name });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['boards'] });
      setNewBoardName('');
    },
  });

  const handleCreateBoard = (e: React.FormEvent) => {
    e.preventDefault();
    if (newBoardName.trim()) {
      createBoardMutation.mutate(newBoardName);
    }
  };

  if (isLoading) return <div className="flex h-screen items-center justify-center dark:bg-zinc-950 dark:text-white">Loading...</div>;

  return (
    <div className="min-h-screen bg-zinc-50 p-8 dark:bg-zinc-950 dark:text-white">
      <div className="mx-auto max-w-5xl">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-4xl font-bold tracking-tight text-zinc-900 dark:text-white">Your Boards</h1>
          <Button onClick={() => {
            document.cookie = 'jwt=; Max-Age=0; path=/';
            router.push('/login');
          }} variant="outline">Sign out</Button>
        </div>

        <form onSubmit={handleCreateBoard} className="mb-8 flex gap-4">
          <input
            type="text"
            className="flex-1 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-4 py-2"
            placeholder="New board name..."
            value={newBoardName}
            onChange={(e) => setNewBoardName(e.target.value)}
          />
          <Button type="submit" disabled={createBoardMutation.isPending}>
            Create Board
          </Button>
        </form>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {boards?.map((board) => (
            <div
              key={board.id}
              onClick={() => router.push(`/board/${board.id}`)}
              className="cursor-pointer rounded-xl border border-zinc-200 bg-white p-6 shadow-sm transition-all hover:shadow-md hover:border-indigo-500 dark:border-zinc-800 dark:bg-zinc-900"
            >
              <h2 className="text-xl font-semibold text-zinc-900 dark:text-zinc-100">{board.name}</h2>
              <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">Open board &rarr;</p>
            </div>
          ))}
          {boards?.length === 0 && (
            <div className="col-span-full py-12 text-center text-zinc-500 dark:text-zinc-400">
              You don't have any boards yet. Create one above!
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
