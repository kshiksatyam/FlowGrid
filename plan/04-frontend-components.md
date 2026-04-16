# Frontend Components & dnd-kit

## Component Hierarchy
We use Next.js App Router with the following structure:
* `app/page.tsx` - Landing page
* `app/login/page.tsx` - Login/Signup interface
* `app/dashboard/page.tsx` - Board selector
* `app/board/[id]/page.tsx` - The Kanban interface

## Kanban Implementation (dnd-kit)

```tsx
// BoardContainer.tsx
export default function BoardContainer({ boardId }) {
  const { data: board } = useQuery({ queryKey: ['board', boardId], queryFn: fetchBoard });
  
  // Custom hook to handle WebSocket connection & cache updates
  useBoardWebSocket(boardId);

  // dnd-kit sensor setup
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  );

  return (
    <DndContext sensors={sensors} collisionDetection={closestCorners} onDragEnd={handleDragEnd}>
      <div className="flex gap-4 overflow-x-auto p-4">
        <SortableContext items={board.columns.map(c => c.id)} strategy={horizontalListSortingStrategy}>
          {board?.columns.map(col => (
             <Column key={col.id} column={col} tasks={col.tasks} />
          ))}
        </SortableContext>
      </div>
    </DndContext>
  );
}
```

Optimistic updates via TanStack Query:
```tsx
const handleDragEnd = async (event) => {
  const { active, over } = event;
  if (!over) return;
  
  // 1. Calculate new position (e.g., fractional average between list items)
  // 2. Optimistically update local cache using queryClient.setQueryData
  // 3. Trigger useMutation to send PUT /api/tasks/:id to Go backend
};
```
