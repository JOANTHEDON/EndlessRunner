import { _decorator, Component, Node, Sprite, SpriteFrame, Vec3, input, Input, EventKeyboard, KeyCode, EventTouch, Collider2D, Contact2DType, IPhysics2DContact } from 'cc';
import { GameManager } from './GameManager';
const { ccclass, property } = _decorator;

export enum PlayerState {
    IDLE = 'IDLE',
    RUNNING = 'RUNNING',
    JUMPING = 'JUMPING',
    SLIDING = 'SLIDING',
    DEAD = 'DEAD'
}

@ccclass('PlayerController')
export class PlayerController extends Component {
    @property({ tooltip: 'Initial upward jump velocity in pixels/second' })
    public jumpVelocity: number = 880;

    @property({ tooltip: 'Downward gravity acceleration in pixels/second^2' })
    public gravity: number = 2400;

    @property({ tooltip: 'Ground Y level' })
    public groundY: number = -190;

    @property([SpriteFrame])
    public idleFrames: SpriteFrame[] = [];

    @property([SpriteFrame])
    public runFrames: SpriteFrame[] = [];

    @property([SpriteFrame])
    public jumpFrames: SpriteFrame[] = [];

    @property([SpriteFrame])
    public slideFrames: SpriteFrame[] = [];

    @property([SpriteFrame])
    public deadFrames: SpriteFrame[] = [];

    private _sprite: Sprite | null = null;
    private _currentState: PlayerState = PlayerState.IDLE;
    private _verticalVelocity: number = 0;
    private _isGrounded: boolean = true;
    private _animTimer: number = 0;
    private _frameIndex: number = 0;
    private _slideTimer: number = 0;
    private _slideDuration: number = 0.75;

    onLoad() {
        this._sprite = this.getComponent(Sprite);

        // Register keyboard & touch inputs
        input.on(Input.EventType.KEY_DOWN, this.onKeyDown, this);
        input.on(Input.EventType.TOUCH_START, this.onTouchStart, this);

        const collider = this.getComponent(Collider2D);
        if (collider) {
            collider.on(Contact2DType.BEGIN_CONTACT, this.onBeginContact, this);
        }
    }

    onDestroy() {
        input.off(Input.EventType.KEY_DOWN, this.onKeyDown, this);
        input.off(Input.EventType.TOUCH_START, this.onTouchStart, this);

        const collider = this.getComponent(Collider2D);
        if (collider) {
            collider.off(Contact2DType.BEGIN_CONTACT, this.onBeginContact, this);
        }
    }

    public setState(newState: PlayerState) {
        if (this._currentState === newState && newState !== PlayerState.JUMPING) return;
        this._currentState = newState;
        this._frameIndex = 0;
        this._animTimer = 0;
        this.updateCurrentFrame();
    }

    public get currentState(): PlayerState {
        return this._currentState;
    }

    public resetToIdle() {
        this._isGrounded = true;
        this._verticalVelocity = 0;
        const pos = this.node.position;
        this.node.setPosition(pos.x, this.groundY, pos.z);
        this.setState(PlayerState.IDLE);
    }

    public startRunning() {
        this._isGrounded = true;
        this._verticalVelocity = 0;
        this.setState(PlayerState.RUNNING);
    }

    private onKeyDown(event: EventKeyboard) {
        if (event.keyCode === KeyCode.SPACE) {
            this.jump();
        } else if (event.keyCode === KeyCode.CTRL_LEFT || event.keyCode === KeyCode.CTRL_RIGHT || event.keyCode === KeyCode.ARROW_DOWN) {
            this.slide();
        }
    }

    private onTouchStart(event: EventTouch) {
        // Tap on bottom third of screen to slide, otherwise jump
        const touchPos = event.getLocation();
        if (touchPos.y < 200) {
            this.slide();
        } else {
            this.jump();
        }
    }

    public slide() {
        if (this._currentState === PlayerState.DEAD || !GameManager.instance?.isPlaying) return;

        // Slide only while running on the ground
        if (this._isGrounded && this._currentState !== PlayerState.SLIDING) {
            this._slideTimer = this._slideDuration;
            this.setState(PlayerState.SLIDING);
        }
    }

    public jump() {
        // Can only jump if game is active and player is grounded & not dead
        if (this._currentState === PlayerState.DEAD || !GameManager.instance?.isPlaying) return;

        if (this._isGrounded) {
            this._verticalVelocity = this.jumpVelocity;
            this._isGrounded = false;
            this.setState(PlayerState.JUMPING);
        }
    }

    update(deltaTime: number) {
        // Slide duration timer
        if (this._currentState === PlayerState.SLIDING) {
            this._slideTimer -= deltaTime;
            if (this._slideTimer <= 0) {
                if (GameManager.instance?.isPlaying) {
                    this.setState(PlayerState.RUNNING);
                } else {
                    this.setState(PlayerState.IDLE);
                }
            }
        }

        // Physics update when jumping/falling
        if (!this._isGrounded && this._currentState !== PlayerState.DEAD) {
            this._verticalVelocity -= this.gravity * deltaTime;
            const currentPos = this.node.position;
            const nextY = currentPos.y + this._verticalVelocity * deltaTime;

            if (nextY <= this.groundY) {
                // Landed on ground
                this.node.setPosition(currentPos.x, this.groundY, currentPos.z);
                this._verticalVelocity = 0;
                this._isGrounded = true;

                // Return to appropriate ground state
                if (GameManager.instance?.isPlaying) {
                    this.setState(PlayerState.RUNNING);
                } else {
                    this.setState(PlayerState.IDLE);
                }
            } else {
                this.node.setPosition(currentPos.x, nextY, currentPos.z);
            }
        }

        // Animate frames
        this.updateAnimation(deltaTime);
    }

    private updateAnimation(dt: number) {
        let frames: SpriteFrame[] = [];
        let loop = true;
        let fps = 12;

        switch (this._currentState) {
            case PlayerState.IDLE:
                frames = this.idleFrames;
                fps = 10;
                break;
            case PlayerState.RUNNING:
                frames = this.runFrames;
                fps = 14;
                break;
            case PlayerState.JUMPING:
                frames = this.jumpFrames;
                fps = 10;
                loop = false; // Hold last jump frame in air
                break;
            case PlayerState.SLIDING:
                frames = this.slideFrames;
                fps = 8;
                loop = false;
                break;
            case PlayerState.DEAD:
                frames = this.deadFrames;
                fps = 12;
                loop = false;
                break;
        }

        if (frames.length === 0) return;

        this._animTimer += dt;
        const interval = 1 / fps;

        if (this._animTimer >= interval) {
            this._animTimer -= interval;
            if (this._frameIndex < frames.length - 1) {
                this._frameIndex++;
            } else if (loop) {
                this._frameIndex = 0;
            }
            this.updateCurrentFrame();
        }
    }

    public updateCurrentFrame() {
        if (!this._sprite) {
            this._sprite = this.getComponent(Sprite);
        }
        if (!this._sprite) return;

        let frames: SpriteFrame[] = [];
        switch (this._currentState) {
            case PlayerState.IDLE:
                frames = this.idleFrames;
                break;
            case PlayerState.RUNNING:
                frames = this.runFrames;
                break;
            case PlayerState.JUMPING:
                frames = this.jumpFrames;
                break;
            case PlayerState.SLIDING:
                frames = this.slideFrames;
                break;
            case PlayerState.DEAD:
                frames = this.deadFrames;
                break;
        }

        if (frames.length > 0 && this._frameIndex < frames.length) {
            const frame = frames[this._frameIndex];
            if (frame) {
                this._sprite.spriteFrame = frame;
            }
        }
    }

    private onBeginContact(selfCollider: Collider2D, otherCollider: Collider2D, contact: IPhysics2DContact | null) {
        if (this._currentState === PlayerState.DEAD) return;

        if (otherCollider.node.name.startsWith('Obstacle') || otherCollider.tag === 1) {
            this.die();
        }
    }

    public die() {
        if (this._currentState === PlayerState.DEAD) return;
        this.setState(PlayerState.DEAD);

        // Bring player down to ground if hit mid-air
        this.node.setPosition(this.node.position.x, this.groundY, this.node.position.z);
        this._verticalVelocity = 0;
        this._isGrounded = true;

        // Give time for the death animation (Dead 1..10) to play before showing Game Over popup
        if (GameManager.instance) {
            this.scheduleOnce(() => {
                if (GameManager.instance) {
                    GameManager.instance.gameOver();
                }
            }, 0.8);
        }
    }
}
