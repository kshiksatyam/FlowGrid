package controllers

import (
	"flowgrid-backend/models"
	"flowgrid-backend/ws"
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"
)

type CreateColumnInput struct {
	Name string  `json:"name" binding:"required"`
	Pos  float64 `json:"pos" binding:"required"`
}

type UpdateColumnInput struct {
	Name string  `json:"name"`
	Pos  float64 `json:"pos"`
}

func CreateColumn(c *gin.Context) {
	boardIDStr := c.Param("id")
	boardID, _ := strconv.ParseUint(boardIDStr, 10, 32)
	
	var input CreateColumnInput
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	column := models.Column{
		BoardID: uint(boardID),
		Name:    input.Name,
		Pos:     input.Pos,
	}

	if err := models.DB.Create(&column).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create column"})
		return
	}

	ws.BroadcastEvent(uint(boardID), "COLUMN_CREATED", column)
	c.JSON(http.StatusCreated, column)
}

func UpdateColumn(c *gin.Context) {
	colID := c.Param("id")

	var column models.Column
	if err := models.DB.First(&column, colID).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Column not found"})
		return
	}

	var input UpdateColumnInput
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if input.Name != "" {
		column.Name = input.Name
	}
	if input.Pos != 0 {
		column.Pos = input.Pos
	}

	if err := models.DB.Save(&column).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update column"})
		return
	}

	ws.BroadcastEvent(column.BoardID, "COLUMN_UPDATED", column)
	c.JSON(http.StatusOK, column)
}

func DeleteColumn(c *gin.Context) {
	colID := c.Param("id")

	var column models.Column
	if err := models.DB.First(&column, colID).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Column not found"})
		return
	}

	if err := models.DB.Delete(&column).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete column"})
		return
	}

	ws.BroadcastEvent(column.BoardID, "COLUMN_DELETED", gin.H{"id": column.ID})
	c.JSON(http.StatusOK, gin.H{"message": "Deleted successfully"})
}
