import { _decorator, Component, Node, Sprite, SpriteFrame, Vec3 } from 'cc';
import { GameManager } from './GameManager';
const { ccclass, property } = _decorator;

@ccclass('Obstacle')
export class Obstacle extends Component {
    @property({ tooltip: 'Distance threshold from center to despawn off-screen on the left' })
    public despawnX: number = -850;

    @property({ tooltip: 'Player node to detect bounding box overlap' })
    public playerNode: Node | null = null;

    @property({ tooltip: 'Radius/Half-extent for simple distance collision fallback' })
    public collisionRadius: number = 35;

    @property({ tooltip: 'Whether this obstacle is high/overhead (e.g. flying bird) and requires sliding to pass' })
    public isOverhead: boolean = false;

    // Optional flying flap animation frames for the Bird obstacle
    @property([SpriteFrame])
    public animFrames: SpriteFrame[] = [];

    private _sprite: Sprite | null = null;
    private _animTimer: number = 0;
    private _frameIndex: number = 0;

    onLoad() {
        this._sprite = this.getComponent(Sprite);
    }

    update(deltaTime: number) {
        if (!GameManager.instance?.isPlaying) return;

        // Move obstacle leftwards based on game speed
        const speed = GameManager.instance.currentSpeed;
        const currentPos = this.node.position;
        const newX = currentPos.x - speed * deltaTime;

        this.node.setPosition(newX, currentPos.y, currentPos.z);

        // Flapping animation for the bird obstacle
        if (this.animFrames.length > 0 && this._sprite) {
            this._animTimer += deltaTime;
            if (this._animTimer >= 0.12) {
                this._animTimer = 0;
                this._frameIndex = (this._frameIndex + 1) % this.animFrames.length;
                this._sprite.spriteFrame = this.animFrames[this._frameIndex];
            }
        }

        // Collision check with player
        if (this.playerNode && this.playerNode.isValid) {
            const playerPos = this.playerNode.position;
            const dx = Math.abs(currentPos.x - playerPos.x);
            const dy = Math.abs(currentPos.y - playerPos.y);

            const playerCtrl = this.playerNode.getComponent('PlayerController') as any;
            const isSliding = playerCtrl && playerCtrl.currentState === 'SLIDING';

            if (this.isOverhead) {
                // For overhead bird:
                // If sliding, duck height is low so player avoids the bird safely.
                if (isSliding) {
                    return; // Safely ducked underneath!
                }
                // If standing (running) or jumping, bird hits player chest/head
                if (dx < (this.collisionRadius + 28) && dy < (this.collisionRadius + 32)) {
                    if (playerCtrl && playerCtrl.die) {
                        playerCtrl.die();
                    } else if (GameManager.instance) {
                        GameManager.instance.gameOver();
                    }
                    return;
                }
            } else {
                // Ground obstacles
                if (dx < (this.collisionRadius + 28) && dy < (this.collisionRadius + 28)) {
                    if (playerCtrl && playerCtrl.die) {
                        playerCtrl.die();
                    } else if (GameManager.instance) {
                        GameManager.instance.gameOver();
                    }
                    return;
                }
            }
        }

        // Recycle / destroy when off-screen
        if (newX < this.despawnX) {
            this.node.destroy();
        }
    }
}
