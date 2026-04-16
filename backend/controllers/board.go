package controllers

import (
	"flowgrid-backend/models"
	"net/http"

	"github.com/gin-gonic/gin"
)

type CreateBoardInput struct {
	Name string `json:"name" binding:"required"`
}

func GetBoards(c *gin.Context) {
	userID := c.MustGet("userID").(uint)

	var boards []models.Board
	if err := models.DB.Where("owner_id = ?", userID).Find(&boards).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch boards"})
		return
	}

	c.JSON(http.StatusOK, boards)
}

func GetBoard(c *gin.Context) {
	userID := c.MustGet("userID").(uint)
	boardID := c.Param("id")

	var board models.Board
	if err := models.DB.Preload("Columns").Preload("Columns.Tasks").Where("id = ? AND owner_id = ?", boardID, userID).First(&board).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Board not found"})
		return
	}

	c.JSON(http.StatusOK, board)
}

func CreateBoard(c *gin.Context) {
	userID := c.MustGet("userID").(uint)
	var input CreateBoardInput

	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	board := models.Board{
		Name:    input.Name,
		OwnerID: userID,
	}

	if err := models.DB.Create(&board).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create board"})
		return
	}

	c.JSON(http.StatusCreated, board)
}
