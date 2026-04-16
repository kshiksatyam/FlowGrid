package ws

import (
	"sync"
)

type BroadcastMessage struct {
	BoardID uint
	Payload WSPayload
}

type WSPayload struct {
	Type string      `json:"type"`
	Data interface{} `json:"data"`
}

type Hub struct {
	BoardRooms map[uint]map[*Client]bool
	Register   chan *Client
	Unregister chan *Client
	Broadcast  chan BroadcastMessage
	mu         sync.RWMutex
}

var HubInstance = Hub{
	BoardRooms: make(map[uint]map[*Client]bool),
	Register:   make(chan *Client),
	Unregister: make(chan *Client),
	Broadcast:  make(chan BroadcastMessage),
}

func (h *Hub) Run() {
	for {
		select {
		case client := <-h.Register:
			h.mu.Lock()
			if _, ok := h.BoardRooms[client.BoardID]; !ok {
				h.BoardRooms[client.BoardID] = make(map[*Client]bool)
			}
			h.BoardRooms[client.BoardID][client] = true
			h.mu.Unlock()

		case client := <-h.Unregister:
			h.mu.Lock()
			if _, ok := h.BoardRooms[client.BoardID]; ok {
				if _, ok := h.BoardRooms[client.BoardID][client]; ok {
					delete(h.BoardRooms[client.BoardID], client)
					close(client.Send)
					if len(h.BoardRooms[client.BoardID]) == 0 {
						delete(h.BoardRooms, client.BoardID)
					}
				}
			}
			h.mu.Unlock()

		case message := <-h.Broadcast:
			h.mu.RLock()
			if clients, ok := h.BoardRooms[message.BoardID]; ok {
				for client := range clients {
					select {
					case client.Send <- message.Payload:
					default:
						// If send buffer is full, drop connection
						close(client.Send)
						delete(h.BoardRooms[message.BoardID], client)
					}
				}
			}
			h.mu.RUnlock()
		}
	}
}

// Helper to broadcast changes easily
func BroadcastEvent(boardID uint, eventType string, data interface{}) {
	HubInstance.Broadcast <- BroadcastMessage{
		BoardID: boardID,
		Payload: WSPayload{
			Type: eventType,
			Data: data,
		},
	}
}
