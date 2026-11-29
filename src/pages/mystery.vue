<template>
  <div class="mystery-page">
    <div class="back-button">
      <RetroButton @click="$router.push('/stage-select')">&lt; Back</RetroButton>
    </div>
    <div class="pong-shell">
      <div class="scoreboard">
        <div class="score score--red">
          <span>RED</span>
          <strong>{{ playerScore }}</strong>
        </div>
        <div class="status">{{ statusText }}</div>
        <div class="score score--blue">
          <span>BLUE</span>
          <strong>{{ computerScore }}</strong>
        </div>
      </div>

      <!-- Phones turn the arena a quarter turn (CSS) so it plays vertically, red
           at the bottom; the message sits outside it so it stays upright. -->
      <div class="arena-frame">
        <!-- Desktop: Yosh (the home page's sprite) stands left of the arena and
             swings each time the player returns the ball; Mosh stands right and
             swings each time the computer does -->
        <img class="swordsman" :src="yoshSprite(yoshFrame)" alt="" aria-hidden="true" />
        <img class="swordsman swordsman--mosh" :src="moshSprite(moshFrame)" alt="" aria-hidden="true" />
        <!-- their waves fly behind the arena (no z-index, and before it in the
             markup) so they don't hide the ball -->
        <img
          v-if="yoshWave"
          :key="yoshWave"
          class="wave wave--yosh"
          src="/yoshsprites/sprite wave.webp"
          alt=""
          aria-hidden="true"
        />
        <img
          v-if="moshWave"
          :key="moshWave"
          class="wave wave--mosh"
          src="/mosh sprites/sprite wave.webp"
          alt=""
          aria-hidden="true"
        />
        <div class="arena" @pointermove="handlePointerMove">
          <div class="center-line"></div>
          <div class="paddle paddle--red" :style="{ top: `${(playerY / ARENA_HEIGHT) * 100}%` }"></div>
          <div class="paddle paddle--blue" :style="{ top: `${(computerY / ARENA_HEIGHT) * 100}%` }"></div>
          <div
            class="ball"
            :style="{ left: `${(ball.x / ARENA_WIDTH) * 100}%`, top: `${(ball.y / ARENA_HEIGHT) * 100}%` }"
          ></div>
        </div>

        <div v-if="gameState !== 'playing'" class="game-message">
          <h1>{{ gameState === 'won' ? 'YOU WIN' : gameState === 'lost' ? 'YOU LOSE' : 'PONG' }}</h1>
          <button type="button" @click="startGame">{{ gameState === 'idle' ? 'START' : 'REMATCH' }}</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
  import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue';
  import RetroButton from '../components/shared/RetroButton.vue';

  const WINNING_SCORE = 3;
  const ARENA_WIDTH = 900;
  const ARENA_HEIGHT = 520;
  const PADDLE_WIDTH = 18;
  const PADDLE_HEIGHT = 118;
  const BALL_SIZE = 18;
  const PADDLE_MARGIN = 32;
  const PLAYER_SPEED = 8;
  const COMPUTER_SPEED = 3.6;
  const COMPUTER_REACTION_OFFSET = 26;
  const BALL_START_SPEED = 5.4;

  type GameState = 'idle' | 'playing' | 'won' | 'lost';

  const gameState = ref<GameState>('idle');
  const playerScore = ref(0);
  const computerScore = ref(0);
  const playerY = ref((ARENA_HEIGHT - PADDLE_HEIGHT) / 2);
  const computerY = ref((ARENA_HEIGHT - PADDLE_HEIGHT) / 2);
  const pressedKeys = reactive(new Set<string>());
  const ball = reactive({
    x: (ARENA_WIDTH - BALL_SIZE) / 2,
    y: (ARENA_HEIGHT - BALL_SIZE) / 2,
    vx: BALL_START_SPEED,
    vy: BALL_START_SPEED * 0.45
  });

  let animationFrame = 0;

  // Sword swings: play frames 1 -> last, hold the last one so the follow
  // through reads, then back to standing. Reaching the strike frame launches a
  // wave (like Yosh's on the home page); bumping its key remounts the wave so
  // each strike restarts its flight. A new hit mid-swing restarts it all.
  const SWING_FRAME_MS = 70;
  const LAST_FRAME_MS = 350;
  const makeSwing = (frames: number, strikeFrame: number) => {
    const frame = ref(1);
    const wave = ref(0);
    let timer = 0;
    const step = () => {
      if (frame.value === frames) {
        frame.value = 1;
        return;
      }
      frame.value += 1;
      if (frame.value === strikeFrame) wave.value += 1;
      timer = window.setTimeout(step, frame.value === frames ? LAST_FRAME_MS : SWING_FRAME_MS);
    };
    const play = () => {
      clearTimeout(timer);
      frame.value = 1;
      timer = window.setTimeout(step, SWING_FRAME_MS);
    };
    return { frame, wave, play, stop: () => clearTimeout(timer) };
  };
  // Yosh (the home page's 7 frames, wave on 6 as there) swings when the player
  // returns the ball, Mosh (6 frames, wave on his strike, 5) when the computer does
  const YOSH_FRAMES = 7;
  const MOSH_FRAMES = 6;
  const yoshSprite = (i: number) => `/yoshsprites/sprite ${i}.webp`;
  const moshSprite = (i: number) => `/mosh sprites/mosh sprite ${i}.webp`;
  const { frame: yoshFrame, wave: yoshWave, play: yoshSwing, stop: stopYosh } = makeSwing(YOSH_FRAMES, 6);
  const { frame: moshFrame, wave: moshWave, play: moshSwing, stop: stopMosh } = makeSwing(MOSH_FRAMES, 5);

  const statusText = computed(() => {
    if (gameState.value === 'won') return 'ACCESS CLAIMED';
    if (gameState.value === 'lost') return 'ACCESS DENIED';
    if (gameState.value === 'playing') return 'FIRST TO 3';
    return 'READY';
  });

  const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

  const resetBall = (direction: 1 | -1) => {
    ball.x = (ARENA_WIDTH - BALL_SIZE) / 2;
    ball.y = (ARENA_HEIGHT - BALL_SIZE) / 2;
    ball.vx = BALL_START_SPEED * direction;
    ball.vy = BALL_START_SPEED * (Math.random() > 0.5 ? 0.55 : -0.55);
  };

  const resetPositions = () => {
    playerY.value = (ARENA_HEIGHT - PADDLE_HEIGHT) / 2;
    computerY.value = (ARENA_HEIGHT - PADDLE_HEIGHT) / 2;
    resetBall(Math.random() > 0.5 ? 1 : -1);
  };

  const startGame = () => {
    playerScore.value = 0;
    computerScore.value = 0;
    gameState.value = 'playing';
    resetPositions();
  };

  const scorePoint = (side: 'player' | 'computer') => {
    if (side === 'player') {
      playerScore.value += 1;
      if (playerScore.value >= WINNING_SCORE) {
        gameState.value = 'won';
        return;
      }
      resetBall(-1);
      return;
    }

    computerScore.value += 1;
    if (computerScore.value >= WINNING_SCORE) {
      gameState.value = 'lost';
      return;
    }
    resetBall(1);
  };

  const movePlayer = () => {
    if (pressedKeys.has('ArrowUp') || pressedKeys.has('w')) {
      playerY.value -= PLAYER_SPEED;
    }
    if (pressedKeys.has('ArrowDown') || pressedKeys.has('s')) {
      playerY.value += PLAYER_SPEED;
    }

    playerY.value = clamp(playerY.value, 0, ARENA_HEIGHT - PADDLE_HEIGHT);
  };

  const moveComputer = () => {
    const targetY = ball.y + BALL_SIZE / 2 - PADDLE_HEIGHT / 2 - COMPUTER_REACTION_OFFSET;
    const distance = targetY - computerY.value;
    computerY.value += clamp(distance, -COMPUTER_SPEED, COMPUTER_SPEED);
    computerY.value = clamp(computerY.value, 0, ARENA_HEIGHT - PADDLE_HEIGHT);
  };

  const handlePaddleCollision = () => {
    const ballTop = ball.y;
    const ballBottom = ball.y + BALL_SIZE;
    const redPaddleRight = PADDLE_MARGIN + PADDLE_WIDTH;
    const bluePaddleLeft = ARENA_WIDTH - PADDLE_MARGIN - PADDLE_WIDTH;

    const hitsRed =
      ball.x <= redPaddleRight &&
      ball.x >= PADDLE_MARGIN - BALL_SIZE &&
      ballBottom >= playerY.value &&
      ballTop <= playerY.value + PADDLE_HEIGHT;

    if (hitsRed && ball.vx < 0) {
      const hitPosition = (ball.y + BALL_SIZE / 2 - (playerY.value + PADDLE_HEIGHT / 2)) / (PADDLE_HEIGHT / 2);
      ball.x = redPaddleRight;
      ball.vx = Math.abs(ball.vx) + 0.35;
      ball.vy = hitPosition * 6.5;
      yoshSwing();
    }

    const hitsBlue =
      ball.x + BALL_SIZE >= bluePaddleLeft &&
      ball.x <= ARENA_WIDTH - PADDLE_MARGIN &&
      ballBottom >= computerY.value &&
      ballTop <= computerY.value + PADDLE_HEIGHT;

    if (hitsBlue && ball.vx > 0) {
      const hitPosition = (ball.y + BALL_SIZE / 2 - (computerY.value + PADDLE_HEIGHT / 2)) / (PADDLE_HEIGHT / 2);
      ball.x = bluePaddleLeft - BALL_SIZE;
      ball.vx = -Math.abs(ball.vx) - 0.25;
      ball.vy = hitPosition * 6.5;
      moshSwing();
    }
  };

  const tick = () => {
    if (gameState.value === 'playing') {
      movePlayer();
      moveComputer();

      ball.x += ball.vx;
      ball.y += ball.vy;

      if (ball.y <= 0 || ball.y + BALL_SIZE >= ARENA_HEIGHT) {
        ball.y = clamp(ball.y, 0, ARENA_HEIGHT - BALL_SIZE);
        ball.vy *= -1;
      }

      handlePaddleCollision();

      if (ball.x + BALL_SIZE < 0) {
        scorePoint('computer');
      } else if (ball.x > ARENA_WIDTH) {
        scorePoint('player');
      }
    }

    animationFrame = requestAnimationFrame(tick);
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if (['ArrowUp', 'ArrowDown', 'w', 's'].includes(event.key)) {
      event.preventDefault();
      pressedKeys.add(event.key);
    }

    if (event.key === 'Enter' && gameState.value !== 'playing') {
      startGame();
    }
  };

  const handleKeyUp = (event: KeyboardEvent) => {
    pressedKeys.delete(event.key);
  };

  const handlePointerMove = (event: PointerEvent) => {
    if (gameState.value !== 'playing') return;

    const arena = event.currentTarget as HTMLElement;
    const rect = arena.getBoundingClientRect();
    // On phones the arena is turned a quarter turn (taller than wide), so the
    // paddles slide along the screen's x axis instead of its y.
    const vertical = rect.height > rect.width;
    const along = vertical ? (event.clientX - rect.left) / rect.width : (event.clientY - rect.top) / rect.height;
    playerY.value = clamp(along * ARENA_HEIGHT - PADDLE_HEIGHT / 2, 0, ARENA_HEIGHT - PADDLE_HEIGHT);
  };

  onMounted(() => {
    // preload the swing so the first one doesn't flicker
    for (let i = 2; i <= YOSH_FRAMES; i++) new Image().src = yoshSprite(i);
    for (let i = 2; i <= MOSH_FRAMES; i++) new Image().src = moshSprite(i);
    new Image().src = '/yoshsprites/sprite wave.webp';
    new Image().src = '/mosh sprites/sprite wave.webp';
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    animationFrame = requestAnimationFrame(tick);
  });

  onBeforeUnmount(() => {
    window.removeEventListener('keydown', handleKeyDown);
    window.removeEventListener('keyup', handleKeyUp);
    cancelAnimationFrame(animationFrame);
    stopYosh();
    stopMosh();
  });
</script>

<style scoped>
  .mystery-page {
    min-height: 100vh;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: var(--page-gutter);
    box-sizing: border-box;
    color: #f7fbff;
    font-family: 'Press Start 2P', monospace;
  }

  .pong-shell {
    --shell-width: min(96vw, 1020px);

    width: var(--shell-width);
  }

  /* Desktop: room at the left for Yosh (.swordsman); smaller screens hide him */
  @media (min-width: 1025px) {
    .pong-shell {
      --shell-width: min(100vw - 2 * (var(--page-gutter) + 15rem), 1020px);
    }
  }

  @media (max-width: 1024px) {
    .swordsman {
      display: none;
    }
  }

  .back-button {
    position: absolute;
    bottom: var(--page-gutter);
    left: var(--page-gutter);
    z-index: 100;
  }

  .scoreboard {
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    gap: 1rem;
    align-items: center;
    margin-bottom: 1rem;
  }

  .score {
    display: flex;
    align-items: center;
    gap: 1rem;
    font-size: 0.9rem;
  }

  .score--blue {
    justify-content: flex-end;
  }

  .score--red {
    color: #ff4d4d;
  }

  .score--blue {
    color: #3aa7ff;
  }

  .score strong {
    font-size: 2.2rem;
    line-height: 1;
  }

  .status {
    font-size: 0.8rem;
    color: #f8e66d;
    text-align: center;
    text-shadow: 0 0 0.6rem rgba(248, 230, 109, 0.6);
  }

  .arena {
    position: relative;
    width: 100%;
    aspect-ratio: 900 / 520;
    overflow: hidden;
    border: 4px solid #d5e7ff;
    background:
      linear-gradient(90deg, rgba(255, 50, 50, 0.12), transparent 38%, transparent 62%, rgba(50, 150, 255, 0.14)),
      rgba(6, 9, 20, 0.6); /* see-through so the waves show behind it */
    box-shadow:
      0 0 2rem rgba(83, 168, 255, 0.24),
      inset 0 0 2rem rgba(0, 0, 0, 0.8);
    touch-action: none;
  }

  .center-line {
    position: absolute;
    top: 0;
    bottom: 0;
    left: 50%;
    width: 4px;
    transform: translateX(-50%);
    background: repeating-linear-gradient(to bottom, rgba(255, 255, 255, 0.65) 0 24px, transparent 24px 44px);
  }

  .paddle,
  .ball {
    position: absolute;
    will-change: left, top;
  }

  .paddle {
    width: calc(18 / 900 * 100%);
    height: calc(118 / 520 * 100%);
    border-radius: 2px;
  }

  .paddle--red {
    left: calc(32 / 900 * 100%);
    background: linear-gradient(180deg, #ff9b9b, #ff1f3d 55%, #8f0016);
    box-shadow: 0 0 1rem rgba(255, 45, 76, 0.85);
  }

  .paddle--blue {
    right: calc(32 / 900 * 100%);
    background: linear-gradient(180deg, #9ed8ff, #168dff 55%, #003f91);
    box-shadow: 0 0 1rem rgba(45, 151, 255, 0.85);
  }

  .ball {
    width: calc(18 / 900 * 100%);
    aspect-ratio: 1;
    background: #faffff;
    box-shadow:
      0 0 0.7rem #ffffff,
      0 0 1.2rem rgba(104, 221, 255, 0.8);
  }

  .arena-frame {
    position: relative;
  }

  /* Left-aligned to the page gutter and centered on the arena. The sprite
     image is 1600x1073 with Yosh's swing spanning x 22% to 92% of it, so the
     image starts 22% of its width left of where he should begin. */
  .swordsman {
    --sprite-height: 220px;
    --sprite-width: calc(var(--sprite-height) * 1600 / 1073);

    position: absolute;
    top: 50%;
    left: calc(var(--page-gutter) - (100vw - var(--shell-width)) / 2 - var(--sprite-width) * 0.22);
    z-index: 2;
    height: var(--sprite-height);
    translate: 0 -50%;
    filter: drop-shadow(0 0 40px #ffffff9d);
    pointer-events: none;
  }

  /* Mirror image at the right gutter, flipped to face the arena. The 800x800
     frames are drawn facing right and their swings fill nearly the whole
     width, so the image's edge is his edge. Sized so he stands as tall as Yosh. */
  .swordsman--mosh {
    --sprite-height: 160px;
    --sprite-width: var(--sprite-height);

    left: auto;
    right: calc(var(--page-gutter) - (100vw - var(--shell-width)) / 2);
    scale: -1 1;
  }

  /* Waves leave each blade and fly across behind the arena and off the far
     side of the screen, doubling in size like Yosh's wave on the home page,
     then stay faded out. No z-index: they paint under the arena (later in
     the markup) and the sprites (z-index 2). */
  .wave {
    position: absolute;
    top: 50%;
    height: var(--wave-height);
    translate: 0 -50%;
    pointer-events: none;
    animation: 1.2s linear forwards;
  }

  /* Yosh's wave art shares his sprite's 1600x1073 canvas, so it starts on him */
  .wave--yosh {
    --wave-height: 220px;

    left: calc(var(--page-gutter) - (100vw - var(--shell-width)) / 2 - var(--wave-height) * 1600 / 1073 * 0.22);
    animation-name: yosh-wave;
  }

  /* Mosh's 900x600 wave art faces right, so it's flipped like him */
  .wave--mosh {
    --wave-height: 160px;

    right: calc(var(--page-gutter) - (100vw - var(--shell-width)) / 2);
    scale: -1 1;
    animation-name: mosh-wave;
  }

  @keyframes yosh-wave {
    85% {
      opacity: 1;
    }
    100% {
      left: calc((100vw + var(--shell-width)) / 2);
      height: calc(var(--wave-height) * 2);
      opacity: 0;
    }
  }

  @keyframes mosh-wave {
    85% {
      opacity: 1;
    }
    100% {
      right: calc((100vw + var(--shell-width)) / 2);
      height: calc(var(--wave-height) * 2);
      opacity: 0;
    }
  }

  @media (max-width: 1024px) {
    .wave {
      display: none;
    }
  }

  .game-message {
    position: absolute;
    inset: 4px; /* inside the arena's border */
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 1.5rem;
    background: rgba(0, 0, 0, 0.58);
    text-align: center;
  }

  .game-message h1 {
    margin: 0;
    font-size: clamp(2rem, 7vw, 5rem);
    color: #f8e66d;
    text-shadow:
      0.25rem 0.25rem 0 #000,
      0 0 1rem rgba(248, 230, 109, 0.5);
  }

  .game-message button {
    border: 0;
    padding: 1rem 1.25rem;
    font: inherit;
    color: #ccf2fd;
    cursor: pointer;
    background: transparent;
    text-shadow: 0.18rem 0.18rem 0 #000;
  }

  .game-message button:hover,
  .game-message button:focus-visible {
    color: #ffcc00;
    outline: none;
  }

  @media (max-width: 760px) {
    .scoreboard {
      grid-template-columns: 1fr 1fr;
    }

    .status {
      grid-column: 1 / -1;
      grid-row: 2;
    }

    .score {
      font-size: 0.7rem;
    }

    .score strong {
      font-size: 1.7rem;
    }
  }

  /* Phones: play vertically. The frame is the tall box; the arena keeps its
     wide shape and game coordinates and is turned a quarter turn
     counter-clockwise to fill it (red at the bottom, blue at the top). Sized
     to leave room for the scoreboard and the Back button. */
  @media (max-width: 767px) {
    .pong-shell {
      width: 100%;
    }

    .arena-frame {
      container-type: size;
      width: min(100%, calc((100vh - 13rem) * 520 / 900));
      aspect-ratio: 520 / 900;
      margin-inline: auto;
    }

    .arena {
      position: absolute;
      top: 50%;
      left: 50%;
      box-sizing: border-box;
      width: 100cqh;
      height: 100cqw;
      translate: -50% -50%;
      rotate: -90deg;
    }

    .game-message h1 {
      font-size: clamp(1.5rem, 9vw, 3rem);
    }
  }
</style>
