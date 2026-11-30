import { _decorator, Component, Node, Label, director, macro, profiler } from 'cc';
import { PlayerController } from './PlayerController';
import { ObstacleSpawner } from './ObstacleSpawner';
const { ccclass, property } = _decorator;

@ccclass('GameManager')
export class GameManager extends Component {
    public static instance: GameManager | null = null;

    @property({ tooltip: 'Base scroll & obstacle speed in pixels/second' })
    public baseSpeed: number = 380;

    @property({ tooltip: 'How much the speed increases every second' })
    public speedAcceleration: number = 3;

    @property({ tooltip: 'Maximum possible game speed' })
    public maxSpeed: number = 850;

    @property(PlayerController)
    public player: PlayerController | null = null;

    @property(ObstacleSpawner)
    public obstacleSpawner: ObstacleSpawner | null = null;

    @property(Node)
    public startUI: Node | null = null;

    @property(Node)
    public gameOverUI: Node | null = null;

    @property(Label)
    public currentScoreLabel: Label | null = null;

    @property(Label)
    public coinLabel: Label | null = null;

    @property(Label)
    public finalScoreLabel: Label | null = null;

    @property(Label)
    public finalCoinsLabel: Label | null = null;

    @property(Label)
    public highScoreLabel: Label | null = null;

    private _isPlaying: boolean = false;
    private _score: number = 0;
    private _coins: number = 0;
    private _currentSpeed: number = 380;
    private _highScore: number = 0;

    public get isPlaying(): boolean {
        return this._isPlaying;
    }

    public get currentSpeed(): number {
        return this._currentSpeed;
    }

    public get score(): number {
        return Math.floor(this._score);
    }

    public get coins(): number {
        return this._coins;
    }

    onLoad() {
        if (profiler && profiler.hideStats) {
            profiler.hideStats();
        }

        if (!GameManager.instance) {
            GameManager.instance = this;
        }

        // Load high score from LocalStorage
        const savedHighScore = localStorage.getItem('endless_runner_highscore');
        if (savedHighScore) {
            this._highScore = parseInt(savedHighScore, 10) || 0;
        }
    }

    start() {
        this.showStartMenu();
    }

    public showStartMenu() {
        this._isPlaying = false;
        this._score = 0;
        this._coins = 0;

        if (this.startUI) {
            this.startUI.active = true;
        }

        if (this.gameOverUI) {
            this.gameOverUI.active = false;
        }

        if (this.player) {
            this.player.resetToIdle();
        }

        if (this.obstacleSpawner) {
            this.obstacleSpawner.resetSpawner();
        }

        this.updateScoreUI();
    }

    public startGame() {
        this._score = 0;
        this._coins = 0;
        this._currentSpeed = this.baseSpeed;
        this._isPlaying = true;

        if (this.startUI) {
            this.startUI.active = false;
        }

        if (this.gameOverUI) {
            this.gameOverUI.active = false;
        }

        if (this.player) {
            this.player.startRunning();
        }

        if (this.obstacleSpawner) {
            this.obstacleSpawner.resetSpawner();
        }

        this.updateScoreUI();
    }

    public onPlayClicked() {
        this.startGame();
    }

    public addCoins(amount: number = 1, bonusScore: number = 10) {
        if (!this._isPlaying) return;
        this._coins += amount;
        this._score += bonusScore;
        this.updateScoreUI();
    }

    update(deltaTime: number) {
        if (!this._isPlaying) return;

        // Increase score proportional to distance / time
        this._score += (this._currentSpeed * 0.05) * deltaTime;

        // Progressively increase speed
        if (this._currentSpeed < this.maxSpeed) {
            this._currentSpeed += this.speedAcceleration * deltaTime;
        }

        this.updateScoreUI();
    }

    private updateScoreUI() {
        if (this.currentScoreLabel) {
            this.currentScoreLabel.string = `Score: ${this.score}`;
        }
        if (this.coinLabel) {
            this.coinLabel.string = `Coins: ${this._coins}`;
        }
    }

    public gameOver() {
        if (!this._isPlaying) return;
        this._isPlaying = false;

        const currentIntScore = this.score;
        if (currentIntScore > this._highScore) {
            this._highScore = currentIntScore;
            localStorage.setItem('endless_runner_highscore', this._highScore.toString());
        }

        if (this.finalScoreLabel) {
            this.finalScoreLabel.string = `Score: ${currentIntScore}`;
        }

        if (this.finalCoinsLabel) {
            this.finalCoinsLabel.string = `Coins: ${this._coins}`;
        }

        if (this.highScoreLabel) {
            this.highScoreLabel.string = `Best: ${this._highScore}`;
        }

        if (this.gameOverUI) {
            this.gameOverUI.active = true;
        }
    }

    // Called by the Restart Button (Click Event in Cocos Inspector or via script)
    public onRestartClicked() {
        this.startGame();
    }
}
