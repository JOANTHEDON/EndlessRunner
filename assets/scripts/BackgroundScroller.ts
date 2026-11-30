import { _decorator, Component, Node, Vec3, UITransform } from 'cc';
import { GameManager } from './GameManager';
const { ccclass, property } = _decorator;

@ccclass('BackgroundScroller')
export class BackgroundScroller extends Component {
    @property({ tooltip: 'Speed multiplier relative to game speed (1.0 for ground, 0.2 - 0.5 for parallax background)' })
    public speedMultiplier: number = 1.0;

    @property([Node])
    public bgNodes: Node[] = [];

    @property({ tooltip: 'Width of single background slice in pixels' })
    public pieceWidth: number = 960;

    start() {
        if (this.bgNodes.length >= 2 && this.pieceWidth === 960) {
            // Auto detect width from UITransform if available
            const transform = this.bgNodes[0].getComponent(UITransform);
            if (transform && transform.width > 0) {
                this.pieceWidth = transform.width;
            }
        }
    }

    update(deltaTime: number) {
        if (!GameManager.instance?.isPlaying) return;

        const currentSpeed = GameManager.instance.currentSpeed * this.speedMultiplier;
        const moveDist = currentSpeed * deltaTime;

        // Shift all background pieces to the left
        for (let i = 0; i < this.bgNodes.length; i++) {
            const node = this.bgNodes[i];
            const pos = node.position;
            const newX = pos.x - moveDist;
            node.setPosition(newX, pos.y, pos.z);
        }

        // Check if any piece has scrolled completely past the left edge of the screen
        // Wrap threshold: Half screen width (640px) + half piece width + margin
        const wrapThreshold = -(640 + this.pieceWidth / 2 + 50);

        for (let i = 0; i < this.bgNodes.length; i++) {
            const node = this.bgNodes[i];
            if (node.position.x <= wrapThreshold) {
                // Find rightmost node position
                let rightmostX = node.position.x;
                for (let j = 0; j < this.bgNodes.length; j++) {
                    if (this.bgNodes[j].position.x > rightmostX) {
                        rightmostX = this.bgNodes[j].position.x;
                    }
                }
                // Wrap around seamlessly behind the rightmost node
                node.setPosition(rightmostX + this.pieceWidth - 1, node.position.y, node.position.z);
            }
        }
    }
}
