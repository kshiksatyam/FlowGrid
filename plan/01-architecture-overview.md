# FlowGrid Architecture Overview

FlowGrid is a full-stack Kanban board web application with real-time updates.

## Tech Stack
* **Backend:** Go, Gin (REST API), Gorilla WebSockets (Real-time events)
* **Database:** PostgreSQL, GORM (ORM)
* **Frontend:** Next.js (App Router), Tailwind CSS, shadcn/ui
* **State Management:** TanStack Query (React Query)
* **Drag and Drop:** dnd-kit

## Data Synchronization Flow
1. **Initial State:** Client fetches data via REST (`GET /api/boards/:id`) and TanStack Query caches it.
2. **Optimistic Updates:** When a user drags a task or creates an item, the local UI cache gets instantly updated (`queryClient.setQueryData`).
3. **Server Mutation:** The client sends an API request (e.g., `PUT /api/tasks/:id`) to apply the change on the PostgreSQL database.
4. **WebSocket Broadcast:** Once the database operation succeeds, the Go backend broadcasts the event (e.g., `TASK_MOVED`) to all clients subscribed to the board's WebSocket pool.
5. **Client Reconciliation:** Other connected clients receive the WebSocket event and silently update their local cache using TanStack Query.
