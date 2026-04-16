# Database Schema (PostgreSQL + GORM)

The project uses PostgreSQL with GORM for object-relational mapping.

```go
package models

import "time"

type User struct {
	ID        uint      `gorm:"primarykey"`
	Email     string    `gorm:"uniqueIndex;not null"`
	Password  string    `gorm:"not null"` // Hashed
	Boards    []Board   `gorm:"foreignKey:OwnerID"`
	CreatedAt time.Time
	UpdatedAt time.Time
}

type Board struct {
	ID        uint      `gorm:"primarykey"`
	Name      string    `gorm:"not null"`
	OwnerID   uint      `gorm:"not null"`
	Columns   []Column  `gorm:"foreignKey:BoardID;constraint:OnDelete:CASCADE"`
	CreatedAt time.Time
	UpdatedAt time.Time
}

type Column struct {
	ID        uint      `gorm:"primarykey"`
	BoardID   uint      `gorm:"not null"`
	Name      string    `gorm:"not null"`
	Pos       float64   `gorm:"not null"` // Uses float for easy reordering between items
	Tasks     []Task    `gorm:"foreignKey:ColID;constraint:OnDelete:CASCADE"`
	CreatedAt time.Time
	UpdatedAt time.Time
}

type Task struct {
	ID        uint      `gorm:"primarykey"`
	ColID     uint      `gorm:"not null"`
	Content   string    `gorm:"not null"`
	Pos       float64   `gorm:"not null"` // Uses float for easy reordering
	CreatedAt time.Time
	UpdatedAt time.Time
}
```
