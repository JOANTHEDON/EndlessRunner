import { _decorator, Component, Node, Vec3 } from 'cc';
import { GameManager } from './GameManager';
const { ccclass, property } = _decorator;

@ccclass('Coin')
export class Coin extends Component {
    @property({ tooltip: 'Distance threshold from center to despawn off-screen on the left' })
    public despawnX: number = -800;

    @property({ tooltip: 'Player node to detect collection' })
    public playerNode: Node | null = null;

    @property({ tooltip: 'Radius for pickup detection' })
    public pickupRadius: number = 42;

    @property({ tooltip: 'Coin point value' })
    public coinValue: number = 10;

    private _isCollected: boolean = false;
    private _hoverTimer: number = 0;
    private _baseY: number = -200;

    onLoad() {
        this._baseY = this.node.position.y;
    }

    update(deltaTime: number) {
        if (!GameManager.instance?.isPlaying || this._isCollected) return;

        // Move coin leftwards with game speed
        const speed = GameManager.instance.currentSpeed;
        const currentPos = this.node.position;
        const newX = currentPos.x - speed * deltaTime;

        // Subtle floating bob animation
        this._hoverTimer += deltaTime * 5;
        const newY = this._baseY + Math.sin(this._hoverTimer) * 8;

        this.node.setPosition(newX, newY, currentPos.z);

        // Check collection distance with player
        if (this.playerNode && this.playerNode.isValid) {
            const playerPos = this.playerNode.position;
            const dx = Math.abs(currentPos.x - playerPos.x);
            const dy = Math.abs(currentPos.y - playerPos.y);

            if (dx < (this.pickupRadius + 28) && dy < (this.pickupRadius + 32)) {
                this.collect();
                return;
            }
        }

        // Despawn when off screen
        if (newX < this.despawnX) {
            this.node.destroy();
        }
    }

    public collect() {
        if (this._isCollected) return;
        this._isCollected = true;

        if (GameManager.instance) {
            GameManager.instance.addCoins(1, this.coinValue);
        }

        this.node.destroy();
    }
}
