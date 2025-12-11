module snakegame::SnakeGame {
    // --- Data Structures ---

    // Constants for the game board size
    const BOARD_SIZE: u8 = 10;
    const START_LENGTH: u8 = 3;

    // A structure to represent a point (x, y coordinate)
    struct Point has store, copy, drop {
        x: u8,
        y: u8,
    }

    // A structure to represent the entire game state, stored globally
    struct GameState has key {
        // The list of points that make up the snake (Head is index 0)
        snake: vector<Point>,
        // The current position of the food
        food: Point,
        // The current score
        score: u64,
        // The current direction of movement (0: Up, 1: Down, 2: Left, 3: Right)
        direction: u8,
        // A simple flag to check if the game is over
        is_game_over: bool,
    }

    // --- Entry Functions ---

    // Function to initialize the game state and publish it to the network
    // The 'ctx' parameter handles transaction context and sender information.
    public entry fun initialize_game(ctx: &mut TxContext) {
        // Only allow one instance of the game to be published per account/address
        assert!(!exists<GameState>(ctx.sender()), 0);

        // Initial snake position (e.g., center of the board)
        let snake = vector[
            Point { x: BOARD_SIZE / 2, y: BOARD_SIZE / 2 },
            Point { x: BOARD_SIZE / 2, y: BOARD_SIZE / 2 + 1 },
            Point { x: BOARD_SIZE / 2, y: BOARD_SIZE / 2 + 2 },
        ];

        // Initial food position (hardcoded for simplicity; in production, use a PRNG based on block data)
        let food = Point { x: 2, y: 2 };

        let state = GameState {
            snake,
            food,
            score: 0,
            direction: 0, // Start moving 'Up' (y decreases)
            is_game_over: false,
        };

        // Share the game state object so the frontend can read it and others can interact
        transfer::share_object(state);
    }

    // Function to change the snake's direction based on user input (0-3)
    public entry fun change_direction(game_state: &mut GameState, new_direction: u8) {
        // Simple logic to prevent immediate 180-degree turns (e.g., Up (0) to Down (1))
        let current_dir = game_state.direction;
        let is_valid_change = (current_dir == 0 && new_direction != 1) ||
                             (current_dir == 1 && new_direction != 0) ||
                             (current_dir == 2 && new_direction != 3) ||
                             (current_dir == 3 && new_direction != 2);

        if (is_valid_change) {
            game_state.direction = new_direction;
        };
    }

    // Function to move the snake one step. This is called repeatedly by the dApp frontend.
    public entry fun move_snake(game_state: &mut GameState) {
        if (game_state.is_game_over) {
            return; // Cannot move if the game is over
        };

        // 1. Calculate the new head position
        let head = game_state.snake[0];
        let new_head = calculate_next_position(head, game_state.direction);

        // 2. Check for collisions (Wall or Self)
        if (is_collision(new_head, game_state.snake)) {
            game_state.is_game_over = true;
            return;
        };

        // 3. Move the snake (insert new head at the beginning of the vector)
        vector::insert(&mut game_state.snake, new_head, 0);

        // 4. Check for food
        if (new_head.x == game_state.food.x && new_head.y == game_state.food.y) {
            // Food eaten: Increase score. The tail is NOT removed, increasing the length.
            game_state.score = game_state.score + 1;
            // NOTE: In a complete game, you would call a function here to generate a new food location.
        } else {
            // No food eaten: Remove the tail (last element) to simulate movement
            let _tail = vector::pop_back(&mut game_state.snake);
        };
    }

    // --- Helper Functions (Private) ---

    // Logic to check for collision with the walls or the snake's body
    fun is_collision(head: Point, snake: &vector<Point>): bool {
        // Wall Collision: BOARD_SIZE is 10, so 0-9 are valid. 10 or greater is out of bounds.
        // NOTE: Since coordinates are u8 (unsigned), we only need to check the upper bounds.
        if (head.x >= BOARD_SIZE || head.y >= BOARD_SIZE) {
            return true;
        };

        // Self-Collision (check if the new head overlaps any part of the existing body)
        let i = 1; // Start check from the second segment (index 1) of the snake
        while (i < vector::length(snake)) {
            let segment = vector::borrow(snake, i);
            if (head.x == segment.x && head.y == segment.y) {
                return true;
            };
            i = i + 1;
        };

        return false;
    }

    // Logic to determine the coordinates of the next move based on direction
    fun calculate_next_position(current_head: Point, direction: u8): Point {
        let x = current_head.x;
        let y = current_head.y;

        // Direction mapping: 0: Up, 1: Down, 2: Left, 3: Right
        if (direction == 0) {
            // Up: Decrement y. Note: This could wrap around if not caught by is_collision,
            // but the collision check handles boundaries.
            y = y - 1;
        } else if (direction == 1) {
            // Down: Increment y
            y = y + 1;
        } else if (direction == 2) {
            // Left: Decrement x
            x = x - 1;
        } else if (direction == 3) {
            // Right: Increment x
            x = x + 1;
        };

        Point { x, y }
    }
}