class Minesweeper {
    constructor() {
        this.board = document.getElementById('board');
        this.mineCountElement = document.getElementById('mine-count');
        this.timerElement = document.getElementById('timer');
        this.gameStatusElement = document.getElementById('game-status');
        this.difficultySelect = document.getElementById('difficulty');
        this.newGameButton = document.getElementById('new-game');
        
        this.difficulties = {
            easy: { rows: 9, cols: 9, mines: 10 },
            medium: { rows: 16, cols: 16, mines: 40 },
            hard: { rows: 16, cols: 30, mines: 99 }
        };
        
        this.currentDifficulty = 'medium';
        this.grid = [];
        this.gameOver = false;
        this.firstClick = true;
        this.flags = 0;
        this.timer = 0;
        this.timerInterval = null;
        
        this.init();
    }
    
    init() {
        this.newGameButton.addEventListener('click', () => this.startNewGame());
        this.difficultySelect.addEventListener('change', (e) => {
            this.currentDifficulty = e.target.value;
            this.startNewGame();
        });
        
        this.startNewGame();
    }
    
    startNewGame() {
        this.stopTimer();
        this.timer = 0;
        this.timerElement.textContent = '0';
        this.gameOver = false;
        this.firstClick = true;
        this.flags = 0;
        this.grid = [];
        this.gameStatusElement.textContent = '';
        this.gameStatusElement.className = 'game-status';
        
        const config = this.difficulties[this.currentDifficulty];
        this.rows = config.rows;
        this.cols = config.cols;
        this.totalMines = config.mines;
        
        this.updateMineCount();
        this.createBoard();
    }
    
    createBoard() {
        this.board.innerHTML = '';
        this.board.style.gridTemplateColumns = `repeat(${this.cols}, 30px)`;
        
        for (let row = 0; row < this.rows; row++) {
            this.grid[row] = [];
            for (let col = 0; col < this.cols; col++) {
                const cell = document.createElement('div');
                cell.className = 'cell';
                cell.dataset.row = row;
                cell.dataset.col = col;
                
                cell.addEventListener('click', (e) => this.handleClick(row, col));
                cell.addEventListener('contextmenu', (e) => this.handleRightClick(e, row, col));
                
                this.board.appendChild(cell);
                this.grid[row][col] = {
                    element: cell,
                    isMine: false,
                    isRevealed: false,
                    isFlagged: false,
                    neighborMines: 0
                };
            }
        }
    }
    
    placeMines(excludeRow, excludeCol) {
        let minesPlaced = 0;
        
        while (minesPlaced < this.totalMines) {
            const row = Math.floor(Math.random() * this.rows);
            const col = Math.floor(Math.random() * this.cols);
            
            // Don't place mine on first click position or adjacent cells
            const isExcluded = Math.abs(row - excludeRow) <= 1 && Math.abs(col - excludeCol) <= 1;
            
            if (!this.grid[row][col].isMine && !isExcluded) {
                this.grid[row][col].isMine = true;
                minesPlaced++;
            }
        }
        
        this.calculateNeighborMines();
    }
    
    calculateNeighborMines() {
        for (let row = 0; row < this.rows; row++) {
            for (let col = 0; col < this.cols; col++) {
                if (!this.grid[row][col].isMine) {
                    let count = 0;
                    
                    for (let dr = -1; dr <= 1; dr++) {
                        for (let dc = -1; dc <= 1; dc++) {
                            const newRow = row + dr;
                            const newCol = col + dc;
                            
                            if (newRow >= 0 && newRow < this.rows && 
                                newCol >= 0 && newCol < this.cols && 
                                this.grid[newRow][newCol].isMine) {
                                count++;
                            }
                        }
                    }
                    
                    this.grid[row][col].neighborMines = count;
                }
            }
        }
    }
    
    handleClick(row, col) {
        if (this.gameOver || this.grid[row][col].isFlagged || this.grid[row][col].isRevealed) {
            return;
        }
        
        if (this.firstClick) {
            this.firstClick = false;
            this.placeMines(row, col);
            this.startTimer();
        }
        
        this.revealCell(row, col);
        this.checkWin();
    }
    
    handleRightClick(e, row, col) {
        e.preventDefault();
        
        if (this.gameOver || this.grid[row][col].isRevealed) {
            return;
        }
        
        const cell = this.grid[row][col];
        
        if (cell.isFlagged) {
            cell.isFlagged = false;
            cell.element.classList.remove('flagged');
            cell.element.textContent = '';
            this.flags--;
        } else {
            cell.isFlagged = true;
            cell.element.classList.add('flagged');
            cell.element.textContent = '🚩';
            this.flags++;
        }
        
        this.updateMineCount();
    }
    
    revealCell(row, col) {
        if (row < 0 || row >= this.rows || col < 0 || col >= this.cols) {
            return;
        }
        
        const cell = this.grid[row][col];
        
        if (cell.isRevealed || cell.isFlagged) {
            return;
        }
        
        cell.isRevealed = true;
        cell.element.classList.add('revealed');
        
        if (cell.isMine) {
            this.gameOver = true;
            cell.element.classList.add('mine-exploded');
            cell.element.textContent = '💣';
            this.revealAllMines();
            this.stopTimer();
            this.gameStatusElement.textContent = '💥 游戏结束！';
            this.gameStatusElement.classList.add('lose');
            return;
        }
        
        if (cell.neighborMines > 0) {
            cell.element.textContent = cell.neighborMines;
            cell.element.dataset.number = cell.neighborMines;
        } else {
            // Reveal all adjacent cells
            for (let dr = -1; dr <= 1; dr++) {
                for (let dc = -1; dc <= 1; dc++) {
                    this.revealCell(row + dr, col + dc);
                }
            }
        }
    }
    
    revealAllMines() {
        for (let row = 0; row < this.rows; row++) {
            for (let col = 0; col < this.cols; col++) {
                const cell = this.grid[row][col];
                if (cell.isMine && !cell.isFlagged) {
                    cell.element.classList.add('mine');
                    cell.element.textContent = '💣';
                }
            }
        }
    }
    
    checkWin() {
        if (this.gameOver) {
            return;
        }
        
        let unrevealedNonMines = 0;
        
        for (let row = 0; row < this.rows; row++) {
            for (let col = 0; col < this.cols; col++) {
                const cell = this.grid[row][col];
                if (!cell.isMine && !cell.isRevealed) {
                    unrevealedNonMines++;
                }
            }
        }
        
        if (unrevealedNonMines === 0) {
            this.gameOver = true;
            this.stopTimer();
            this.gameStatusElement.textContent = '🎉 恭喜你赢了！';
            this.gameStatusElement.classList.add('win');
            
            // Flag all mines
            for (let row = 0; row < this.rows; row++) {
                for (let col = 0; col < this.cols; col++) {
                    const cell = this.grid[row][col];
                    if (cell.isMine && !cell.isFlagged) {
                        cell.isFlagged = true;
                        cell.element.classList.add('flagged');
                        cell.element.textContent = '🚩';
                    }
                }
            }
            
            this.flags = this.totalMines;
            this.updateMineCount();
        }
    }
    
    updateMineCount() {
        this.mineCountElement.textContent = this.totalMines - this.flags;
    }
    
    startTimer() {
        this.timerInterval = setInterval(() => {
            this.timer++;
            this.timerElement.textContent = this.timer;
        }, 1000);
    }
    
    stopTimer() {
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }
    }
}

// Initialize the game when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new Minesweeper();
});
