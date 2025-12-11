// --- 1. Định nghĩa Kiểu dữ liệu (Types) ---

interface Point {
    x: number;
    y: number;
}

type Direction = 'Up' | 'Down' | 'Left' | 'Right';

// --- 2. Hằng số Cấu hình Game ---

const BOARD_SIZE = 20;
const INITIAL_SPEED = 150; // milliseconds
const START_X = Math.floor(BOARD_SIZE / 2);
const START_Y = Math.floor(BOARD_SIZE / 2);

// --- 3. Lớp GameState và Logic ---

class SnakeGame {
    private board: HTMLElement | null = document.getElementById('game-board');
    private scoreElement: HTMLElement | null = document.getElementById('score');
    private messageElement: HTMLElement | null = document.getElementById('message');
    private startButton: HTMLElement | null = document.getElementById('start-button');
    
    private snake: Point[] = [];
    private food: Point = { x: 0, y: 0 };
    private direction: Direction = 'Right';
    private score: number = 0;
    private intervalId: number | null = null;
    private isGameOver: boolean = false;

    constructor() {
        this.initializeBoard();
        this.resetGame();
        this.setupEventListeners();
    }

    private initializeBoard(): void {
        if (!this.board) return;
        for (let y = 0; y < BOARD_SIZE; y++) {
            for (let x = 0; x < BOARD_SIZE; x++) {
                const cell = document.createElement('div');
                cell.id = `cell-${x}-${y}`;
                cell.classList.add('cell');
                this.board.appendChild(cell);
            }
        }
    }

    private resetGame(): void {
        this.isGameOver = false;
        this.score = 0;
        this.direction = 'Right';
        this.snake = [
            { x: START_X, y: START_Y },
            { x: START_X - 1, y: START_Y },
            { x: START_X - 2, y: START_Y }
        ];
        this.spawnFood();
        this.updateScore();
        this.render();
        this.messageElement?.classList.add('hidden');
        this.startButton?.removeAttribute('disabled');
    }

    private setupEventListeners(): void {
        document.addEventListener('keydown', this.handleKeyInput.bind(this));
        this.startButton?.addEventListener('click', this.startGame.bind(this));
    }

    private startGame(): void {
        if (this.intervalId !== null) return;
        this.resetGame();
        this.startButton?.setAttribute('disabled', 'true');
        this.intervalId = setInterval(this.move.bind(this), INITIAL_SPEED) as unknown as number;
    }

    private stopGame(message: string): void {
        if (this.intervalId !== null) {
            clearInterval(this.intervalId);
            this.intervalId = null;
        }
        this.isGameOver = true;
        this.messageElement!.innerText = message;
        this.messageElement?.classList.remove('hidden');
        this.startButton?.removeAttribute('disabled');
    }

    private handleKeyInput(event: KeyboardEvent): void {
        if (this.isGameOver) return;
        
        const newDirection = this.direction;
        switch (event.key) {
            case 'ArrowUp':
                if (this.direction !== 'Down') this.direction = 'Up';
                break;
            case 'ArrowDown':
                if (this.direction !== 'Up') this.direction = 'Down';
                break;
            case 'ArrowLeft':
                if (this.direction !== 'Right') this.direction = 'Left';
                break;
            case 'ArrowRight':
                if (this.direction !== 'Left') this.direction = 'Right';
                break;
        }
    }

    private getNextHeadPosition(): Point {
        const head = this.snake[0];
        let newX = head.x;
        let newY = head.y;

        switch (this.direction) {
            case 'Up': newY--; break;
            case 'Down': newY++; break;
            case 'Left': newX--; break;
            case 'Right': newX++; break;
        }

        return { x: newX, y: newY };
    }

    private checkCollision(head: Point): boolean {
        // 1. Va chạm Tường
        if (head.x < 0 || head.x >= BOARD_SIZE || head.y < 0 || head.y >= BOARD_SIZE) {
            return true;
        }

        // 2. Va chạm Thân
        for (let i = 1; i < this.snake.length; i++) {
            if (head.x === this.snake[i].x && head.y === this.snake[i].y) {
                return true;
            }
        }
        return false;
    }

    private spawnFood(): void {
        let newFood: Point;
        do {
            newFood = {
                x: Math.floor(Math.random() * BOARD_SIZE),
                y: Math.floor(Math.random() * BOARD_SIZE)
            };
            // Kiểm tra xem vị trí Food có trùng với vị trí Rắn không
        } while (this.snake.some(p => p.x === newFood.x && p.y === newFood.y));
        
        this.food = newFood;
    }

    private move(): void {
        const newHead = this.getNextHeadPosition();

        if (this.checkCollision(newHead)) {
            this.stopGame(`Game Over! Final Score: ${this.score}`);
            return;
        }

        // Thêm đầu mới
        this.snake.unshift(newHead);

        // Kiểm tra ăn Food
        if (newHead.x === this.food.x && newHead.y === this.food.y) {
            this.score++;
            this.updateScore();
            this.spawnFood(); // Không loại bỏ đuôi khi ăn Food
        } else {
            this.snake.pop(); // Loại bỏ đuôi để tạo hiệu ứng di chuyển
        }

        this.render();
    }

    private updateScore(): void {
        if (this.scoreElement) {
            this.scoreElement.innerText = `Score: ${this.score}`;
        }
    }

    private render(): void {
        // Xóa tất cả các lớp style cũ
        document.querySelectorAll('.cell').forEach(cell => {
            cell.classList.remove('snake', 'food');
        });

        // Vẽ Rắn
        this.snake.forEach(p => {
            const cell = document.getElementById(`cell-${p.x}-${p.y}`);
            if (cell) {
                cell.classList.add('snake');
            }
        });

        // Vẽ Food
        const foodCell = document.getElementById(`cell-${this.food.x}-${this.food.y}`);
        if (foodCell) {
            foodCell.classList.add('food');
        }
    }
}

// Khởi tạo Game khi trang tải xong
document.addEventListener('DOMContentLoaded', () => {
    new SnakeGame();
});