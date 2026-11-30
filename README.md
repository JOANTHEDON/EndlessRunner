# Endless Runner - Cocos Creator 3.8.8

A 2D Endless Runner game developed with Cocos Creator 3.8.8 and TypeScript, featuring dynamic obstacle spawning, overhead obstacle mechanics (duck/slide), collectible items, high score persistence, and web export capabilities.

---

## 1. Description of Approach

### Architecture & Game Flow
- **Scene Composition (`GameBootstrap.ts`)**: Procedurally initializes and configures the camera, parallax background scrollers, player node, obstacle spawner, and HUD / start / game-over UI overlay elements.
- **Player Controller & Kinematics (`PlayerController.ts`)**:
  - Implements state-machine transitions: `IDLE` (start menu) $\rightarrow$ `RUNNING` $\rightarrow$ `JUMPING` / `SLIDING` $\rightarrow$ `DEAD`.
  - Realistic 2D kinematics with variable gravity and jump impulses.
  - Multi-frame sprite animation sequence handling for all action states.
- **Obstacle & Hazard System (`ObstacleSpawner.ts`, `Obstacle.ts`)**:
  - **Ground Obstacles**: Rocks, crates, barrels, cones, and logs that require the player to **Jump** (`Spacebar`).
  - **Overhead Flying Bird**: Spawned at chest/head level. Flying birds collide with standing or jumping players, requiring the player to **Slide** (`Ctrl` / `Down Arrow`) to duck underneath safely.
  - Procedural floating coin patterns that add bonus score upon collection.
- **Game Management & Persistence (`GameManager.ts`)**:
  - Controls game life cycle (start, pause, restart).
  - Progressive speed acceleration over survival duration.
  - High score tracking stored via HTML5 `localStorage`.

---

## 2. Challenges Faced & Solutions

1. **Production Build Asset Stripping (Invisible Sprites)**:
   - *Problem*: In Cocos Creator production web builds, assets referenced dynamically in code via UUIDs or string paths without scene references are pruned from build packages, causing characters and obstacles to become invisible.
   - *Solution*: Organized runtime assets into a dedicated `assets/resources` structure and embedded self-contained asset preloading with native `SpriteFrame.createWithImage` caching hooks to ensure zero asset drops on any hosting platform.
2. **2D Camera & UI Layer Visibility**:
   - *Problem*: Dynamically instantiated nodes defaulted to layer `0` (`DEFAULT`), while the orthographic 2D camera rendered layer `UI_2D` (`33554432`), causing a black screen on initial runs.
   - *Solution*: Enforced `node.layer = Layers.Enum.UI_2D` across all procedurally generated containers and slices.
3. **Collision & Overhead Clearance Tuning**:
   - *Problem*: Initial bird obstacle heights were either too high (allowing the player to run under without sliding) or misaligned with ground obstacle positions.
   - *Solution*: Calibrated ground level to $Y = -185$, ground obstacles to $Y = -205$, and overhead birds to $Y = -140$, making jumping evade ground traps and sliding evade aerial threats.

---

## 3. Instructions to Run the Game

### Running in Cocos Creator Editor
1. Open **Cocos Dashboard** and add this project folder.
2. Launch the project using **Cocos Creator 3.8.8**.
3. Open `assets/Scene/scene.scene`.
4. Click the **Play** button at the top toolbar to preview in the editor or browser.

### Controls
| Action | Keyboard | Touch / Mobile |
| :--- | :--- | :--- |
| **Jump** | `Spacebar` | Tap upper half of the screen |
| **Slide / Duck** | `Left Ctrl`, `Right Ctrl`, or `Down Arrow` | Tap lower half of the screen |

### Web / itch.io Deployment
- To run the web build directly, unzip `build/EndlessRunner-itch-io.zip` and serve via any HTTP server (e.g., `npx serve build/web-mobile` or Python `python -m http.server`).
- For **itch.io**, upload `EndlessRunner-itch-io.zip`, select *"This file will be played in the browser"*, and set dimensions to `1280 x 720`.
