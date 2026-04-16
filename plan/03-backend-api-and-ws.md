# Backend API & WebSocket Implementation

## REST Endpoints
* **Auth:** `POST /api/auth/register`, `POST /api/auth/login`
* **Boards:** `GET /api/boards`, `POST /api/boards`, `GET /api/boards/:id`
* **Columns:** `POST /api/boards/:id/cols`, `PUT /api/cols/:id`, `DELETE /api/cols/:id`
* **Tasks:** `POST /api/cols/:id/tasks`, `PUT /api/tasks/:id`, `DELETE /api/tasks/:id`

## WebSocket Implementation

Each board manages a pool of active client connections to broadcast changes.

```go
// WebSocket Payload Structure
type WSPayload struct {
	Type string      `json:"type"` // e.g., "TASK_MOVED", "COLUMN_ADDED"
	Data interface{} `json:"data"`
}

// Hub maintains the set of active clients and broadcasts messages
type Hub struct {
	// Map of Board ID -> Map of Client Pointers -> bool
	BoardRooms map[uint]map[*Client]bool
	
	// Channels for managing connections concurrently
	Register   chan *Client
	Unregister chan *Client
	Broadcast  chan BroadcastMessage
}
```

When an API mutation occurs, the handler pushes an event to `Hub.Broadcast`, which sends it down the WebSocket to relevant clients.
