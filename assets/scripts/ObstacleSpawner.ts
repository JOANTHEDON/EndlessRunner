import { _decorator, Component, Node, Sprite, SpriteFrame, UITransform, math, Layers, resources, Graphics, Color } from 'cc';
import { GameManager } from './GameManager';
import { Obstacle } from './Obstacle';
import { Coin } from './Coin';
const { ccclass, property } = _decorator;

interface GroundObstacleConfig {
    name: string;
    resPath: string;
    width: number;
    height: number;
    radius: number;
}

@ccclass('ObstacleSpawner')
export class ObstacleSpawner extends Component {
    @property({ tooltip: 'Minimum spawn interval in seconds' })
    public minSpawnInterval: number = 1.3;

    @property({ tooltip: 'Maximum spawn interval in seconds' })
    public maxSpawnInterval: number = 2.3;

    @property({ tooltip: 'Spawn X position' })
    public spawnX: number = 720;

    @property({ tooltip: 'Spawn Y position (ground level)' })
    public spawnY: number = -205;

    @property(Node)
    public playerNode: Node | null = null;

    private _timer: number = 0;
    private _nextSpawnTime: number = 0.8;
    private _coinTimer: number = 0;
    private _nextCoinTime: number = 0.5;

    // Cached SpriteFrames
    private _obstacleFrames: Map<string, SpriteFrame> = new Map();
    private _birdFrames: SpriteFrame[] = [];
    private _birdSheetFrame: SpriteFrame | null = null;

    // Ground obstacle sprites: Obstacle1, obstacle2, Obstacle3, obstacle4, obstacl4
    private _groundConfigs: GroundObstacleConfig[] = [
        { name: 'Obstacle1', resPath: 'obstacles/Obstacle1/spriteFrame', width: 75, height: 75, radius: 26 },
        { name: 'obstacle2', resPath: 'obstacles/obstacle2/spriteFrame', width: 80, height: 70, radius: 26 },
        { name: 'Obstacle3', resPath: 'obstacles/Obstacle3/spriteFrame', width: 70, height: 85, radius: 28 },
        { name: 'obstacle4', resPath: 'obstacles/obstacle4/spriteFrame', width: 95, height: 75, radius: 30 },
        { name: 'obstacl4', resPath: 'obstacles/obstacl4/spriteFrame', width: 65, height: 80, radius: 25 }
    ];

    private _birdPaths: string[] = [
        'bird/bird_frame_1/spriteFrame',
        'bird/bird_frame_2/spriteFrame',
        'bird/bird_frame_3/spriteFrame'
    ];

    onLoad() {
        this.loadAssets();
    }

    private loadAssets() {
        // Preload ground obstacle sprites from resources
        for (const cfg of this._groundConfigs) {
            resources.load(cfg.resPath, SpriteFrame, (err, sf) => {
                if (!err && sf) {
                    this._obstacleFrames.set(cfg.name, sf);
                }
            });
        }

        // Preload bird frames from resources
        this._birdPaths.forEach((path, idx) => {
            resources.load(path, SpriteFrame, (err, sf) => {
                if (!err && sf) {
                    this._birdFrames[idx] = sf;
                }
            });
        });

        // Preload bird sprite sheet as immediate fallback
        resources.load('bird/birdSpriteSheet/spriteFrame', SpriteFrame, (err, sf) => {
            if (!err && sf) {
                this._birdSheetFrame = sf;
            }
        });
    }

    start() {
        this.resetSpawner();
    }

    public resetSpawner() {
        this._timer = 0;
        this._nextSpawnTime = 0.8;
        this._coinTimer = 0;
        this._nextCoinTime = 0.5;
        this.node.removeAllChildren();
    }

    update(deltaTime: number) {
        if (!GameManager.instance?.isPlaying) return;

        // Obstacle timer
        this._timer += deltaTime;
        if (this._timer >= this._nextSpawnTime) {
            this._timer = 0;
            this.spawnObstacle();
            this._nextSpawnTime = math.randomRange(this.minSpawnInterval, this.maxSpawnInterval);
        }

        // Coin timer
        this._coinTimer += deltaTime;
        if (this._coinTimer >= this._nextCoinTime) {
            this._coinTimer = 0;
            this.spawnCoinPattern();
            this._nextCoinTime = math.randomRange(1.2, 2.4);
        }
    }

    private spawnCoinPattern() {
        const heights = [-160, -80, -20];
        const count = Math.random() > 0.4 ? 1 : 2;
        const selectedHeight = heights[Math.floor(Math.random() * heights.length)];

        for (let i = 0; i < count; i++) {
            this.createCoinNode(this.spawnX + i * 55, selectedHeight);
        }
    }

    private createCoinNode(posX: number, posY: number) {
        const coinNode = new Node(`Coin_${Date.now()}_${Math.random()}`);
        coinNode.layer = Layers.Enum.UI_2D;
        this.node.addChild(coinNode);
        coinNode.setPosition(posX, posY, 0);

        const transform = coinNode.addComponent(UITransform);
        transform.setContentSize(36, 36);

        const gfx = coinNode.addComponent(Graphics);
        gfx.fillColor = new Color(212, 160, 23, 255);
        gfx.circle(0, 0, 16);
        gfx.fill();
        gfx.fillColor = new Color(241, 196, 15, 255);
        gfx.circle(0, 0, 13);
        gfx.fill();
        gfx.fillColor = new Color(255, 255, 255, 220);
        gfx.circle(-3, 3, 4);
        gfx.fill();

        const coinComponent = coinNode.addComponent(Coin);
        coinComponent.playerNode = this.playerNode;
        coinComponent.despawnX = -850;
        coinComponent.coinValue = 10;
    }

    private spawnObstacle() {
        // ~35% chance for Bird (slide under), ~65% for ground Obstacles (jump over)
        const isBird = Math.random() < 0.35;
        if (isBird) {
            this.spawnBirdObstacle();
        } else {
            this.spawnGroundObstacle();
        }
    }

    private spawnGroundObstacle() {
        const cfg = this._groundConfigs[Math.floor(Math.random() * this._groundConfigs.length)];

        const obsNode = new Node(`Ground_${cfg.name}_${Date.now()}`);
        obsNode.layer = Layers.Enum.UI_2D;
        this.node.addChild(obsNode);
        obsNode.setPosition(this.spawnX, this.spawnY, 0);

        const transform = obsNode.addComponent(UITransform);
        transform.setContentSize(cfg.width, cfg.height);

        // Add Sprite component
        const sprite = obsNode.addComponent(Sprite);
        sprite.sizeMode = Sprite.SizeMode.CUSTOM;

        const cached = this._obstacleFrames.get(cfg.name);
        if (cached) {
            sprite.spriteFrame = cached;
        } else {
            resources.load(cfg.resPath, SpriteFrame, (err, asset) => {
                if (!err && asset) {
                    this._obstacleFrames.set(cfg.name, asset);
                    if (obsNode.isValid) {
                        sprite.spriteFrame = asset;
                    }
                }
            });
        }

        const obstacleComponent = obsNode.addComponent(Obstacle);
        obstacleComponent.playerNode = this.playerNode;
        obstacleComponent.isOverhead = false;
        obstacleComponent.collisionRadius = cfg.radius;
        obstacleComponent.despawnX = -850;
    }

    private spawnBirdObstacle() {
        // Overhead Flying Bird: Positioned at chest/head level (Y = -140).
        // A standing or jumping player will hit it, so player MUST SLIDE (Ctrl) to duck underneath!
        const obsNode = new Node(`Bird_Overhead_${Date.now()}`);
        obsNode.layer = Layers.Enum.UI_2D;
        this.node.addChild(obsNode);
        obsNode.setPosition(this.spawnX, -140, 0);

        const transform = obsNode.addComponent(UITransform);
        transform.setContentSize(85, 75);

        const sprite = obsNode.addComponent(Sprite);
        sprite.sizeMode = Sprite.SizeMode.CUSTOM;

        const obstacleComponent = obsNode.addComponent(Obstacle);
        obstacleComponent.playerNode = this.playerNode;
        obstacleComponent.isOverhead = true;
        obstacleComponent.collisionRadius = 34;
        obstacleComponent.despawnX = -850;

        // Apply animated frames or single frame
        if (this._birdFrames.length > 0 && this._birdFrames[0]) {
            sprite.spriteFrame = this._birdFrames[0];
            obstacleComponent.animFrames = this._birdFrames;
        } else if (this._birdSheetFrame) {
            sprite.spriteFrame = this._birdSheetFrame;
        } else {
            // Load if not loaded yet
            this._birdPaths.forEach((path, idx) => {
                resources.load(path, SpriteFrame, (err, asset) => {
                    if (!err && asset) {
                        this._birdFrames[idx] = asset;
                        if (idx === 0 && obsNode.isValid) {
                            sprite.spriteFrame = asset;
                            obstacleComponent.animFrames = this._birdFrames;
                        }
                    }
                });
            });
        }
    }
}
