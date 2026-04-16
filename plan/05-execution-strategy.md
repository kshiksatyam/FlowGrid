# Execution Strategy

## Phase 1: Structure and Init
1. Setup Go backend in `backend/`
   - `go mod init flowgrid-backend`
   - install Gin, GORM, WebSockets etc.
2. Setup Next.js frontend in `frontend/`
   - `npx -y create-next-app@latest ./frontend --typescript --tailwind --eslint --app --src-dir false --import-alias "@/*"`
   - Install shadcn/ui, dnd-kit, TanStack Query etc.

## Phase 2: Go Backend Development
1. Connect to PostgreSQL and auto-migrate models.
2. Implement Auth and Controllers.
3. Build WebSocket Hub logic.

## Phase 3: Next.js Frontend Development
1. Configure `queryClient` and `providers`.
2. Build Auth Views and JWT storing (cookies).
3. Build Dashboard.

## Phase 4: Full Kanban Engine
1. Implement board fetching and layout.
2. Implemented dnd-kit features (drag and drop contexts for items and columns).
3. Implement Optimistic API updates via `useMutation`.
4. Run WS listener to receive broadcoasts and mutate local react-query state.

*Note: As per requirements, commits will be made at regular intervals throughout this execution strategy.*
