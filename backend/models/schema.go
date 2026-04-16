package models

import "time"

type User struct {
	ID        uint      `gorm:"primarykey" json:"id"`
	Email     string    `gorm:"uniqueIndex;not null" json:"email"`
	Password  string    `gorm:"not null" json:"-"` // Hashed, omitted from JSON
	Boards    []Board   `gorm:"foreignKey:OwnerID" json:"boards,omitempty"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

type Board struct {
	ID        uint      `gorm:"primarykey" json:"id"`
	Name      string    `gorm:"not null" json:"name"`
	OwnerID   uint      `gorm:"not null" json:"owner_id"`
	Columns   []Column  `gorm:"foreignKey:BoardID;constraint:OnDelete:CASCADE" json:"columns"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

type Column struct {
	ID        uint      `gorm:"primarykey" json:"id"`
	BoardID   uint      `gorm:"not null" json:"board_id"`
	Name      string    `gorm:"not null" json:"name"`
	Pos       float64   `gorm:"not null" json:"pos"`
	Tasks     []Task    `gorm:"foreignKey:ColID;constraint:OnDelete:CASCADE" json:"tasks"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

type Task struct {
	ID        uint      `gorm:"primarykey" json:"id"`
	ColID     uint      `gorm:"not null" json:"col_id"`
	Content   string    `gorm:"not null" json:"content"`
	Pos       float64   `gorm:"not null" json:"pos"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}
