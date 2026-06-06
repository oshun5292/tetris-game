// ==========================================
// ブロック（テトリミノ）を管理するクラス
// ==========================================
class Piece {
    constructor(matrix, color) {
        this.matrix = matrix; // ブロックの形状（2次元配列）
        this.color = color;   // ブロックの色
        
        // 常に中央から出現させる計算
        this.x = Math.floor((10 - this.matrix[0].length) / 2); 
        this.y = 0;           // 初期位置（Y座標）
    }

    moveDown() { this.y++; }
    moveLeft() { this.x--; }
    moveRight() { this.x++; }

    // 回転（2次元配列の行列入れ替え）
    rotate() {
        const n = this.matrix.length;
        const newMatrix = Array.from({ length: n }, () => Array(n).fill(0));

        for (let y = 0; y < n; y++) {
            for (let x = 0; x < n; x++) {
                newMatrix[x][n - 1 - y] = this.matrix[y][x];
            }
        }
        this.matrix = newMatrix;
    }
}


// ==========================================
// 盤面（ステージ）を管理するクラス
// ==========================================
class Board {
    constructor() {
        this.width = 10;   // 盤面の横幅（10マス）
        this.height = 20;  // 盤面の縦幅（20マス）
        
        // 20行×10マスの2次元配列を0（空）で初期化
        this.grid = Array.from({ length: this.height }, () => Array(this.width).fill(0));
    }

    // ブロックが壁や固定済みブロックと衝突していないか判定
    checkCollision(piece) {
        const matrix = piece.matrix;
        
        for (let y = 0; y < matrix.length; y++) {
            for (let x = 0; x < matrix[y].length; x++) {
                if (matrix[y][x] !== 0) {
                    const boardX = piece.x + x;
                    const boardY = piece.y + y;

                    // 左右の壁を突き抜けていないかチェック
                    if (boardX < 0 || boardX >= this.width) {
                        return true; 
                    }

                    // 底を突き抜けていないかチェック
                    if (boardY >= this.height) {
                        return true; 
                    }

                    // すでに固定されたブロックと重なっていないかチェック
                    if (boardY >= 0 && this.grid[boardY][boardX] !== 0) {
                        return true; 
                    }
                }
            }
        }
        return false;
    }

    // 動かなくなったブロックを盤面に固定する
    lockPiece(piece) {
        const matrix = piece.matrix;
        
        for (let y = 0; y < matrix.length; y++) {
            for (let x = 0; x < matrix[y].length; x++) {
                if (matrix[y][x] !== 0) {
                    const boardX = piece.x + x;
                    const boardY = piece.y + y;
                    
                    if (boardY >= 0) {
                        this.grid[boardY][boardX] = piece.color;
                    }
                }
            }
        }
    }

    // 横一列が揃ったら消去し、消した行数を返す
    clearLines() {
        let count = 0; // 【修正】カウンターの初期化を忘れずに
        
        for (let y = this.height - 1; y >= 0; y--) {
            const isLineFull = this.grid[y].every(value => value !== 0);

            if (isLineFull) {
                this.grid.splice(y, 1);
                const newRow = Array(this.width).fill(0);
                this.grid.unshift(newRow);
                
                count++;
                y++;
            }
        }
        return count; 
    }
}

// ==========================================
// ゲーム全体をコントロールするクラス
// ==========================================
class Game {
    constructor() {
        // メインCanvasの準備
        this.canvas = document.getElementById('stage');
        this.ctx = this.canvas.getContext('2d');

        // ネクストCanvasの準備
        this.nextCanvas = document.getElementById('next-stage');
        this.nextCtx = this.nextCanvas.getContext('2d');

        // 盤面の初期化
        this.board = new Board();
        
        // 最初に「現在のブロック」と「次のブロック」を両方用意する
        this.currentPiece = this.createNewPiece();
        this.nextPiece = this.createNewPiece();

        // スコア管理
        this.score = 0;
        this.scoreDisplay = document.getElementById('score-display');

        // タイマー管理
        this.dropCounter = 0;
        this.dropInterval = 1000; 
        this.lastTime = 0;

        this.initInput(); 
    }

    createNewPiece() {
        const SHAPES = {
            'I': { matrix: [[0,0,0,0],[1,1,1,1],[0,0,0,0],[0,0,0,0]], color: '#00f0f0' },
            'O': { matrix: [[1,1],[1,1]], color: '#f0f000' },
            'T': { matrix: [[0,1,0],[1,1,1],[0,0,0]], color: '#a000f0' },
            'S': { matrix: [[0,1,1],[1,1,0],[0,0,0]], color: '#00f000' },
            'Z': { matrix: [[1,1,0],[0,1,1],[0,0,0]], color: '#f00000' },
            'J': { matrix: [[1,0,0],[1,1,1],[0,0,0]], color: '#0000f0' },
            'L': { matrix: [[0,0,1],[1,1,1],[0,0,0]], color: '#f0a000' }
        };

        const types = Object.keys(SHAPES);
        const randomType = types[Math.floor(Math.random() * types.length)];
        const pieceData = SHAPES[randomType];
        return new Piece(pieceData.matrix, pieceData.color);
    }

    tryMove(dirX, dirY) {
        this.currentPiece.x += dirX;
        this.currentPiece.y += dirY;

        if (this.board.checkCollision(this.currentPiece)) {
            this.currentPiece.x -= dirX;
            this.currentPiece.y -= dirY;
            return false; 
        }
        return true; 
    }

    initInput() {
        window.addEventListener('keydown', (event) => {
            if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) {
                event.preventDefault();
            }

            if (event.key === 'ArrowLeft') this.tryMove(-1, 0);
            if (event.key === 'ArrowRight') this.tryMove(1, 0);
            if (event.key === 'ArrowDown') this.tryMove(0, 1);
            if (event.key === 'ArrowUp') {
                this.currentPiece.rotate();
                if (this.board.checkCollision(this.currentPiece)) {
                    this.currentPiece.rotate();
                    this.currentPiece.rotate();
                    this.currentPiece.rotate();
                }
            }   
        });
    }
            
    draw() {
        const BLOCK_SIZE = 30;
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        // 盤面の描画
        for (let y = 0; y < this.board.height; y++) {
            for (let x = 0; x < this.board.width; x++) {
                if (this.board.grid[y][x] !== 0) {
                    this.ctx.fillStyle = this.board.grid[y][x];
                    this.ctx.fillRect(x * BLOCK_SIZE, y * BLOCK_SIZE, BLOCK_SIZE - 1, BLOCK_SIZE - 1);
                }
            }
        }
        
        // 操作中ブロックの描画
        if (this.currentPiece) {
            this.ctx.fillStyle = this.currentPiece.color;
            for (let y = 0; y < this.currentPiece.matrix.length; y++) {
                for (let x = 0; x < this.currentPiece.matrix[y].length; x++) {
                    if (this.currentPiece.matrix[y][x] === 1) {
                        const drawX = (this.currentPiece.x + x) * BLOCK_SIZE;
                        const drawY = (this.currentPiece.y + y) * BLOCK_SIZE;
                        this.ctx.fillRect(drawX, drawY, BLOCK_SIZE - 1, BLOCK_SIZE - 1);
                    }
                }
            }
        }

        // ネクストブロックの描画処理
        this.nextCtx.clearRect(0, 0, this.nextCanvas.width, this.nextCanvas.height);
        if (this.nextPiece) {
            this.nextCtx.fillStyle = this.nextPiece.color;
            const NEXT_BLOCK_SIZE = 25;
            
            const offsetX = (this.nextCanvas.width - this.nextPiece.matrix[0].length * NEXT_BLOCK_SIZE) / 2;
            const offsetY = (this.nextCanvas.height - this.nextPiece.matrix.length * NEXT_BLOCK_SIZE) / 2;

            for (let y = 0; y < this.nextPiece.matrix.length; y++) {
                for (let x = 0; x < this.nextPiece.matrix[y].length; x++) {
                    if (this.nextPiece.matrix[y][x] === 1) {
                        this.nextCtx.fillRect(
                            offsetX + x * NEXT_BLOCK_SIZE,
                            offsetY + y * NEXT_BLOCK_SIZE,
                            NEXT_BLOCK_SIZE - 1,
                            NEXT_BLOCK_SIZE - 1
                        );
                    }
                }
            }
        }
    }

    update(deltaTime) {
        this.dropCounter += deltaTime;
        
        if (this.dropCounter > this.dropInterval) {
            this.currentPiece.moveDown();

            if (this.board.checkCollision(this.currentPiece)) {
                this.currentPiece.y--;
                this.board.lockPiece(this.currentPiece);
                
                const clearedLines = this.board.clearLines();
                if (clearedLines > 0) {
                    this.addScore(clearedLines);
                }

                // ネクストブロックとの交代処理
                this.currentPiece = this.nextPiece;
                this.nextPiece = this.createNewPiece();
            }
            this.dropCounter = 0;
        }
    }

    addScore(lines) {
        const linePoints = [0, 100, 300, 500, 800];
        this.score += linePoints[lines];
        this.scoreDisplay.innerText = String(this.score).padStart(5, '0');
    }

    loop(timestamp = 0) {
        const deltaTime = timestamp - this.lastTime;
        this.lastTime = timestamp;

        this.update(deltaTime);
        this.draw();

        requestAnimationFrame((time) => this.loop(time));
    }
}

// ==========================================
// ゲームの起動
// ==========================================
const game = new Game();
game.loop();