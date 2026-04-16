package controllers

import (
	"flowgrid-backend/models"
	"flowgrid-backend/ws"
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

type CreateTaskInput struct {
	Content string  `json:"content" binding:"required"`
	Pos     float64 `json:"pos" binding:"required"`
}

type UpdateTaskInput struct {
	Content string  `json:"content"`
	ColID   uint    `json:"col_id"`
	Pos     float64 `json:"pos"`
}

func CreateTask(c *gin.Context) {
	colIDStr := c.Param("id")
	colID, _ := strconv.ParseUint(colIDStr, 10, 32)

	var input CreateTaskInput
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	task := models.Task{
		ColID:   uint(colID),
		Content: input.Content,
		Pos:     input.Pos,
	}

	if err := models.DB.Create(&task).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create task"})
		return
	}

	// Figure out board ID by getting the column
	var column models.Column
	if err := models.DB.First(&column, colID).Error; err == nil {
		ws.BroadcastEvent(column.BoardID, "TASK_CREATED", task)
	}

	c.JSON(http.StatusCreated, task)
}

func UpdateTask(c *gin.Context) {
	taskID := c.Param("id")

	var task models.Task
	if err := models.DB.First(&task, taskID).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Task not found"})
		return
	}

	var input UpdateTaskInput
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if input.Content != "" {
		task.Content = input.Content
	}
	if input.ColID != 0 {
		task.ColID = input.ColID
	}
	if input.Pos != 0 {
		task.Pos = input.Pos
	}

	var column models.Column
	models.DB.First(&column, task.ColID) // To get BoardID for broadcast

	if err := models.DB.Save(&task).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update task"})
		return
	}

	ws.BroadcastEvent(column.BoardID, "TASK_MOVED", task)
	c.JSON(http.StatusOK, task)
}

func DeleteTask(c *gin.Context) {
	taskIDStr := c.Param("id")
	taskID, _ := strconv.ParseUint(taskIDStr, 10, 32)

	var task models.Task
	if err := models.DB.First(&task, taskID).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			c.JSON(http.StatusNotFound, gin.H{"error": "Task not found"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		return
	}

	var column models.Column
	models.DB.First(&column, task.ColID)

	if err := models.DB.Delete(&task).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete task"})
		return
	}

	ws.BroadcastEvent(column.BoardID, "TASK_DELETED", gin.H{"id": task.ID, "col_id": task.ColID})
	c.JSON(http.StatusOK, gin.H{"message": "Deleted successfully"})
}
