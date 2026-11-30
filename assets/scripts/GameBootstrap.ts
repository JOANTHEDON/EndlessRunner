import { _decorator, Component, Node, Graphics, Color, UITransform, Label, Button, Vec3, Layers, Sprite, SpriteFrame, resources, profiler } from 'cc';
import { GameManager } from './GameManager';
import { PlayerController, PlayerState } from './PlayerController';
import { BackgroundScroller } from './BackgroundScroller';
import { ObstacleSpawner } from './ObstacleSpawner';

const { ccclass, property } = _decorator;

@ccclass('GameBootstrap')
export class GameBootstrap extends Component {
    @property({ tooltip: 'Auto build scene visuals if not manually configured' })
    public autoBuild: boolean = true;

    private static setUILayer(node: Node) {
        node.layer = Layers.Enum.UI_2D;
    }

    onLoad() {
        // Disable debug stats panel (FPS, DrawCalls, Frame Time, Instance Count)
        if (profiler && profiler.hideStats) {
            profiler.hideStats();
        }

        if (!this.autoBuild) return;
        this.buildEndlessRunnerGame();
    }

    private buildEndlessRunnerGame() {
        const canvasNode = this.node;
        GameBootstrap.setUILayer(canvasNode);

        // 1. Setup Parallax Sky/Forest Background
        const bgContainer = new Node('BackgroundContainer');
        GameBootstrap.setUILayer(bgContainer);
        canvasNode.addChild(bgContainer);
        bgContainer.setSiblingIndex(0);

        const bgWidth = 1280;
        const bgHeight = 720;

        const bg1 = this.createBackgroundSpriteSlice('BgSlice_1', bgWidth, bgHeight);
        const bg2 = this.createBackgroundSpriteSlice('BgSlice_2', bgWidth, bgHeight);
        bgContainer.addChild(bg1);
        bgContainer.addChild(bg2);
        bg1.setPosition(0, 50, 0);
        bg2.setPosition(bgWidth, 50, 0);

        this.loadBackgroundSprite(bg1, bg2);

        const scroller = bgContainer.addComponent(BackgroundScroller);
        scroller.pieceWidth = bgWidth;
        scroller.bgNodes = [bg1, bg2];
        scroller.speedMultiplier = 0.5; // Parallax distant scroll

        // 1b. Dedicated Ground Layer using user's ground.png
        const groundContainer = new Node('GroundContainer');
        GameBootstrap.setUILayer(groundContainer);
        canvasNode.addChild(groundContainer);
        groundContainer.setSiblingIndex(1);

        const groundTileWidth = 587;
        const groundHeight = 130;
        const groundYPos = -295; // Placed at the bottom of the 720px screen

        // 4 consecutive tiles (4 x 587 = 2348px) to provide generous screen coverage and smooth wrap
        const gTiles: Node[] = [];
        for (let i = 0; i < 4; i++) {
            const tile = this.createGroundTile(`GroundTile_${i + 1}`, groundTileWidth, groundHeight);
            groundContainer.addChild(tile);
            tile.setPosition(i * groundTileWidth - 640, groundYPos, 0);
            gTiles.push(tile);
        }

        // Load ground.png sprite frame onto ground tiles
        this.loadGroundSprite(gTiles);

        const groundScroller = groundContainer.addComponent(BackgroundScroller);
        groundScroller.pieceWidth = groundTileWidth;
        groundScroller.bgNodes = gTiles;
        groundScroller.speedMultiplier = 1.0; // Moves at full game speed

        // 2. Setup Player Node on Ground (Ground surface is around Y = -230)
        const playerNode = new Node('Player');
        GameBootstrap.setUILayer(playerNode);
        canvasNode.addChild(playerNode);

        const playerTransform = playerNode.addComponent(UITransform);
        playerTransform.setContentSize(100, 110);

        const playerSprite = playerNode.addComponent(Sprite);
        playerSprite.sizeMode = Sprite.SizeMode.CUSTOM;

        const playerController = playerNode.addComponent(PlayerController);
        playerController.groundY = -185;
        playerController.jumpVelocity = 920;
        playerController.gravity = 2500;
        playerNode.setPosition(-350, -185, 0);

        // Load Adventure Girl SpriteFrames
        this.loadPlayerSpriteFrames(playerController);

        // 3. Setup Obstacle Spawner
        const spawnerNode = new Node('ObstacleSpawner');
        GameBootstrap.setUILayer(spawnerNode);
        canvasNode.addChild(spawnerNode);
        const spawner = spawnerNode.addComponent(ObstacleSpawner);
        spawner.spawnX = 720;
        spawner.spawnY = -205;
        spawner.minSpawnInterval = 1.3;
        spawner.maxSpawnInterval = 2.3;
        spawner.playerNode = playerNode;

        // 4. Score & Coin HUD UI
        const scoreNode = new Node('ScoreLabel');
        GameBootstrap.setUILayer(scoreNode);
        canvasNode.addChild(scoreNode);
        scoreNode.setPosition(-180, 300, 0);
        const scoreTransform = scoreNode.addComponent(UITransform);
        scoreTransform.setContentSize(300, 60);
        const scoreLabel = scoreNode.addComponent(Label);
        scoreLabel.string = 'Score: 0';
        scoreLabel.fontSize = 34;
        scoreLabel.lineHeight = 40;
        scoreLabel.color = new Color(255, 255, 255, 255);

        const coinNode = new Node('CoinLabel');
        GameBootstrap.setUILayer(coinNode);
        canvasNode.addChild(coinNode);
        coinNode.setPosition(180, 300, 0);
        const coinTransform = coinNode.addComponent(UITransform);
        coinTransform.setContentSize(220, 60);
        const coinLabel = coinNode.addComponent(Label);
        coinLabel.string = 'Coins: 0';
        coinLabel.fontSize = 34;
        coinLabel.lineHeight = 40;
        coinLabel.color = new Color(241, 196, 15, 255);

        // 5. Start / Play Menu UI (Shown on launch)
        const startUINode = new Node('StartUI');
        GameBootstrap.setUILayer(startUINode);
        canvasNode.addChild(startUINode);
        startUINode.setPosition(0, 0, 0);
        const startTransform = startUINode.addComponent(UITransform);
        startTransform.setContentSize(500, 360);

        const startGfx = startUINode.addComponent(Graphics);
        startGfx.fillColor = new Color(20, 25, 38, 220);
        startGfx.roundRect(-220, -160, 440, 320, 16);
        startGfx.fill();
        startGfx.strokeColor = new Color(52, 152, 219, 255);
        startGfx.lineWidth = 4;
        startGfx.roundRect(-220, -160, 440, 320, 16);
        startGfx.stroke();

        // Game Title
        const titleNode = new Node('GameTitle');
        GameBootstrap.setUILayer(titleNode);
        startUINode.addChild(titleNode);
        titleNode.setPosition(0, 80, 0);
        const titleLabel = titleNode.addComponent(Label);
        titleLabel.string = 'ENDLESS RUNNER';
        titleLabel.fontSize = 38;
        titleLabel.lineHeight = 44;
        titleLabel.color = new Color(52, 152, 219, 255);

        // Subtitle instructions
        const subNode = new Node('Subtitle');
        GameBootstrap.setUILayer(subNode);
        startUINode.addChild(subNode);
        subNode.setPosition(0, 25, 0);
        const subLabel = subNode.addComponent(Label);
        subLabel.string = 'SPACE: Jump  |  CTRL: Slide';
        subLabel.fontSize = 22;
        subLabel.lineHeight = 26;
        subLabel.color = new Color(189, 195, 199, 255);

        // Big Green Play Button
        const playBtnNode = new Node('PlayBtn');
        GameBootstrap.setUILayer(playBtnNode);
        startUINode.addChild(playBtnNode);
        playBtnNode.setPosition(0, -60, 0);
        const playBtnTransform = playBtnNode.addComponent(UITransform);
        playBtnTransform.setContentSize(210, 60);

        const playBtnGfx = playBtnNode.addComponent(Graphics);
        playBtnGfx.fillColor = new Color(46, 204, 113, 255);
        playBtnGfx.roundRect(-100, -28, 200, 56, 12);
        playBtnGfx.fill();

        const playBtnTextNode = new Node('PlayText');
        GameBootstrap.setUILayer(playBtnTextNode);
        playBtnNode.addChild(playBtnTextNode);
        const playBtnLabel = playBtnTextNode.addComponent(Label);
        playBtnLabel.string = 'PLAY';
        playBtnLabel.fontSize = 28;
        playBtnLabel.lineHeight = 32;
        playBtnLabel.color = new Color(255, 255, 255, 255);

        playBtnNode.addComponent(Button);

        // 6. Game Over UI
        const gameOverNode = new Node('GameOverUI');
        GameBootstrap.setUILayer(gameOverNode);
        canvasNode.addChild(gameOverNode);
        gameOverNode.setPosition(0, 0, 0);
        const goTransform = gameOverNode.addComponent(UITransform);
        goTransform.setContentSize(500, 380);

        const goGfx = gameOverNode.addComponent(Graphics);
        goGfx.fillColor = new Color(20, 25, 35, 230);
        goGfx.roundRect(-220, -170, 440, 340, 16);
        goGfx.fill();
        goGfx.strokeColor = new Color(231, 76, 60, 255);
        goGfx.lineWidth = 4;
        goGfx.roundRect(-220, -170, 440, 340, 16);
        goGfx.stroke();

        const goTitleNode = new Node('Title');
        GameBootstrap.setUILayer(goTitleNode);
        gameOverNode.addChild(goTitleNode);
        goTitleNode.setPosition(0, 105, 0);
        const goTitleLabel = goTitleNode.addComponent(Label);
        goTitleLabel.string = 'GAME OVER';
        goTitleLabel.fontSize = 42;
        goTitleLabel.lineHeight = 46;
        goTitleLabel.color = new Color(231, 76, 60, 255);

        const finalScoreNode = new Node('FinalScore');
        GameBootstrap.setUILayer(finalScoreNode);
        gameOverNode.addChild(finalScoreNode);
        finalScoreNode.setPosition(0, 50, 0);
        const finalScoreLabel = finalScoreNode.addComponent(Label);
        finalScoreLabel.string = 'Score: 0';
        finalScoreLabel.fontSize = 26;
        finalScoreLabel.lineHeight = 30;

        const finalCoinsNode = new Node('FinalCoins');
        GameBootstrap.setUILayer(finalCoinsNode);
        gameOverNode.addChild(finalCoinsNode);
        finalCoinsNode.setPosition(0, 15, 0);
        const finalCoinsLabel = finalCoinsNode.addComponent(Label);
        finalCoinsLabel.string = 'Coins: 0';
        finalCoinsLabel.fontSize = 24;
        finalCoinsLabel.lineHeight = 28;
        finalCoinsLabel.color = new Color(241, 196, 15, 255);

        const highScoreNode = new Node('HighScore');
        GameBootstrap.setUILayer(highScoreNode);
        gameOverNode.addChild(highScoreNode);
        highScoreNode.setPosition(0, -20, 0);
        const highScoreLabel = highScoreNode.addComponent(Label);
        highScoreLabel.string = 'Best: 0';
        highScoreLabel.fontSize = 24;
        highScoreLabel.lineHeight = 28;
        highScoreLabel.color = new Color(52, 152, 219, 255);

        const restartBtnNode = new Node('RestartBtn');
        GameBootstrap.setUILayer(restartBtnNode);
        gameOverNode.addChild(restartBtnNode);
        restartBtnNode.setPosition(0, -95, 0);
        const restartBtnTransform = restartBtnNode.addComponent(UITransform);
        restartBtnTransform.setContentSize(200, 55);

        const restartBtnGfx = restartBtnNode.addComponent(Graphics);
        restartBtnGfx.fillColor = new Color(46, 204, 113, 255);
        restartBtnGfx.roundRect(-90, -25, 180, 50, 10);
        restartBtnGfx.fill();

        const restartBtnTextNode = new Node('BtnText');
        GameBootstrap.setUILayer(restartBtnTextNode);
        restartBtnNode.addChild(restartBtnTextNode);
        const restartBtnLabel = restartBtnTextNode.addComponent(Label);
        restartBtnLabel.string = 'RESTART';
        restartBtnLabel.fontSize = 24;
        restartBtnLabel.lineHeight = 28;
        restartBtnLabel.color = new Color(255, 255, 255, 255);

        restartBtnNode.addComponent(Button);

        // 7. Setup GameManager
        let gameManager = canvasNode.getComponent(GameManager);
        if (!gameManager) {
            gameManager = canvasNode.addComponent(GameManager);
        }

        gameManager.player = playerController;
        gameManager.obstacleSpawner = spawner;
        gameManager.startUI = startUINode;
        gameManager.gameOverUI = gameOverNode;
        gameManager.currentScoreLabel = scoreLabel;
        gameManager.coinLabel = coinLabel;
        gameManager.finalScoreLabel = finalScoreLabel;
        gameManager.finalCoinsLabel = finalCoinsLabel;
        gameManager.highScoreLabel = highScoreLabel;
        gameManager.baseSpeed = 420;
        gameManager.maxSpeed = 900;

        // Button Click Listeners
        playBtnNode.on(Node.EventType.TOUCH_END, () => {
            gameManager.onPlayClicked();
        }, this);

        restartBtnNode.on(Node.EventType.TOUCH_END, () => {
            gameManager.onRestartClicked();
        }, this);

        // Show Start Menu with Player in IDLE state
        gameManager.showStartMenu();
    }

    private loadGroundSprite(tiles: Node[]) {
        resources.load('ground/spriteFrame', SpriteFrame, (err, asset) => {
            if (!err && asset) {
                for (const t of tiles) {
                    const sp = t.getComponent(Sprite);
                    if (sp) sp.spriteFrame = asset;
                }
            }
        });
    }

    private createGroundTile(name: string, width: number, height: number): Node {
        const tile = new Node(name);
        GameBootstrap.setUILayer(tile);
        const transform = tile.addComponent(UITransform);
        transform.setContentSize(width, height);

        const sprite = tile.addComponent(Sprite);
        sprite.sizeMode = Sprite.SizeMode.CUSTOM;
        sprite.type = Sprite.Type.SIMPLE;

        return tile;
    }

    private loadBackgroundSprite(bg1: Node, bg2: Node) {
        resources.load('colored_forest/spriteFrame', SpriteFrame, (err, asset) => {
            if (!err && asset) {
                const s1 = bg1.getComponent(Sprite);
                const s2 = bg2.getComponent(Sprite);
                if (s1) s1.spriteFrame = asset;
                if (s2) s2.spriteFrame = asset;
            }
        });
    }

    private createBackgroundSpriteSlice(name: string, width: number, height: number): Node {
        const slice = new Node(name);
        GameBootstrap.setUILayer(slice);
        const transform = slice.addComponent(UITransform);
        transform.setContentSize(width, height);

        const sprite = slice.addComponent(Sprite);
        sprite.sizeMode = Sprite.SizeMode.CUSTOM;
        sprite.type = Sprite.Type.SIMPLE;

        return slice;
    }

    private loadPlayerSpriteFrames(player: PlayerController) {
        const loadBatch = (folderName: string, prefix: string, count: number, targetArray: SpriteFrame[]) => {
            for (let i = 1; i <= count; i++) {
                const path = `player/${prefix} (${i})/spriteFrame`;
                const idx = i - 1;
                resources.load(path, SpriteFrame, (err, asset) => {
                    if (!err && asset) {
                        targetArray[idx] = asset;
                        if (player.idleFrames.length > 0) {
                            player.updateCurrentFrame();
                        }
                    }
                });
            }
        };

        loadBatch('player', 'Idle', 10, player.idleFrames);
        loadBatch('player', 'Run', 8, player.runFrames);
        loadBatch('player', 'Jump', 10, player.jumpFrames);
        loadBatch('player', 'Slide', 5, player.slideFrames);
        loadBatch('player', 'Dead', 10, player.deadFrames);
    }

    private createBackgroundSlice(name: string, width: number, height: number, groundHeight: number): Node {
        const slice = new Node(name);
        GameBootstrap.setUILayer(slice);
        const transform = slice.addComponent(UITransform);
        transform.setContentSize(width, height);

        const gfx = slice.addComponent(Graphics);

        // 1. Sky
        gfx.fillColor = new Color(24, 34, 56, 255);
        gfx.rect(-width / 2, -height / 2, width, height);
        gfx.fill();

        // 2. City / Mountain Silhouette
        gfx.fillColor = new Color(38, 52, 82, 255);
        const groundTopY = -height / 2 + groundHeight;
        gfx.moveTo(-width / 2, groundTopY);
        gfx.lineTo(-width / 2 + 150, groundTopY + 180);
        gfx.lineTo(-width / 2 + 350, groundTopY + 40);
        gfx.lineTo(-width / 2 + 550, groundTopY + 220);
        gfx.lineTo(-width / 2 + 800, groundTopY + 70);
        gfx.lineTo(-width / 2 + 1100, groundTopY + 240);
        gfx.lineTo(-width / 2 + width, groundTopY + 60);
        gfx.lineTo(-width / 2 + width, groundTopY);
        gfx.close();
        gfx.fill();

        // 3. Ground Base
        gfx.fillColor = new Color(39, 43, 48, 255);
        gfx.rect(-width / 2, -height / 2, width, groundHeight);
        gfx.fill();

        // 4. Ground Top Surface Line
        gfx.strokeColor = new Color(46, 204, 113, 255);
        gfx.lineWidth = 6;
        gfx.moveTo(-width / 2, groundTopY);
        gfx.lineTo(width / 2, groundTopY);
        gfx.stroke();

        // 5. Grid perspective lines
        gfx.strokeColor = new Color(60, 68, 76, 255);
        gfx.lineWidth = 3;
        for (let x = -width / 2 + 60; x < width / 2; x += 120) {
            gfx.moveTo(x, groundTopY);
            gfx.lineTo(x - 50, -height / 2);
        }
        gfx.stroke();

        return slice;
    }
}
