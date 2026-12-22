<template>
  <div class="mystery-page">
    <div class="back-button">
      <RetroButton sfx="back" @click="$router.push('/stage-select')">&lt; Back</RetroButton>
    </div>
    <div class="pong-shell">
      <!-- fighting game HUD: each fighter's health is the points they can still
           give up; the round lasts TIME_LIMIT seconds -->
      <div class="hud">
        <FighterBar
          name="YOSH"
          side="left"
          :health="WINNING_SCORE - computerScore"
          :max="WINNING_SCORE"
          :mood="yoshMood"
          :face="`/headshots/yosh head shot ${yoshMood}.webp`"
        />
        <div class="timer" :class="{ low: timeLeft <= 10 }" role="timer" aria-label="Time left">
          <span>{{ String(timeLeft).padStart(2, '0') }}</span>
        </div>
        <FighterBar
          name="MOSH"
          side="right"
          :health="WINNING_SCORE - playerScore"
          :max="WINNING_SCORE"
          :mood="moshMood"
          :face="`/headshots/mosh headshot ${moshMood}.webp`"
        />
      </div>

      <!-- Phones turn the arena a quarter turn (CSS) so it plays vertically, the
           player at the bottom; the message sits outside it so it stays upright. -->
      <div ref="frame" class="arena-frame">
        <!-- Desktop: Yosh (the home page's sprite) stands left of the arena and
             swings each time the player returns the ball; Mosh stands right and
             swings each time the computer does -->
        <span class="swordsman" aria-hidden="true">
          <span class="swordsman-beam beam-streak"></span>
          <img :src="yoshSprite(yoshFrame)" alt="" />
        </span>
        <span class="swordsman swordsman--mosh" aria-hidden="true">
          <span class="swordsman-beam beam-streak"></span>
          <img :src="moshSprite(moshFrame)" alt="" />
        </span>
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
        <div class="arena" :style="{ '--length': arenaLength }" @pointermove="handlePointerMove">
          <div class="center-line"></div>
          <div class="paddle paddle--player" :style="{ top: `${(playerY / ARENA_HEIGHT) * 100}%` }"></div>
          <div class="paddle paddle--computer" :style="{ top: `${(computerY / ARENA_HEIGHT) * 100}%` }"></div>
          <div
            class="ball"
            :style="{ left: `${(ball.x / arenaLength) * 100}%`, top: `${(ball.y / ARENA_HEIGHT) * 100}%` }"
          ></div>
        </div>

        <!-- 3, 2, 1 before the serve; keyed so each number pops in -->
        <div v-if="gameState === 'countdown'" class="countdown" aria-live="assertive">
          <span :key="count">{{ count }}</span>
        </div>
        <div v-else-if="gameState !== 'playing'" class="game-message">
          <h2>{{ GAME_TITLES[gameState] }}</h2>
          <p class="visually-hidden">Move your paddle with the up and down arrow keys or W and S. First to {{ WINNING_SCORE }} points wins.</p>
          <button type="button" @click="startGame">{{ gameState === 'idle' ? 'START' : 'REMATCH' }}</button>
          <fieldset class="difficulty">
            <legend>DIFFICULTY</legend>
            <label v-for="(_, level) in DIFFICULTIES" :key="level">
              <input v-model="difficulty" type="radio" name="difficulty" :value="level" />
              <span>{{ level.toUpperCase() }}</span>
            </label>
          </fieldset>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
  import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue';
  import RetroButton from '../components/shared/RetroButton.vue';
  import FighterBar from '../components/mystery/FighterBar.vue';
  import { unlock } from '../state/achievements';
  import { playSfx } from '../state/sfx';
  import { lessMotion } from '../state/settings';

  const WINNING_SCORE = 3;
  const ARENA_HEIGHT = 520;
  // The court's length (the ball's travel, in the same units as its 520
  // height): 900 on wider screens, where the arena keeps that shape. Phones
  // size the arena to the screen instead (CSS), so the length follows its
  // shape there and the ball and paddles stay square (fitArena).
  const arenaLength = ref(900);
  const PADDLE_WIDTH = 18;
  const PADDLE_HEIGHT = 118;
  const BALL_SIZE = 18;
  const PADDLE_MARGIN = 32;
  const PLAYER_SPEED = 8;
  // Mosh's paddle speed, how far off center he aims (a bigger miss leaves
  // edge hits open), and the serve speed
  const DIFFICULTIES = {
    easy: { computerSpeed: 2.6, reactionOffset: 40, ballSpeed: 4.6 },
    normal: { computerSpeed: 3.6, reactionOffset: 26, ballSpeed: 5.4 },
    hard: { computerSpeed: 5, reactionOffset: 12, ballSpeed: 6.2 }
  };
  type Difficulty = keyof typeof DIFFICULTIES;
  const difficulty = ref<Difficulty>('normal');
  watch(difficulty, () => playSfx('option'));
  const level = computed(() => DIFFICULTIES[difficulty.value]);

  const TIME_LIMIT = 60; // seconds

  type GameState = 'idle' | 'countdown' | 'playing' | 'won' | 'lost' | 'draw';
  const GAME_TITLES: Record<GameState, string> = {
    idle: 'PONG',
    countdown: '',
    playing: '',
    won: 'YOU WIN',
    lost: 'YOU LOSE',
    draw: 'DRAW'
  };

  const gameState = ref<GameState>('idle');
  const playerScore = ref(0);
  const computerScore = ref(0);

  // trophies (src/state/achievements.ts)
  watch(playerScore, (score) => score > 0 && unlock('first-blood'));
  watch(gameState, (state) => {
    if (state === 'won') {
      playSfx('win');
      unlock('pong-win');
      if (difficulty.value === 'hard') unlock('pong-hard');
      if (computerScore.value === 0) unlock('pong-flawless');
    } else if (state === 'lost') {
      playSfx('die');
      unlock('pong-lose');
    } else if (state === 'draw') {
      unlock('pong-draw');
    }
  });
  const RALLY_GOAL = 10;
  let rally = 0; // player returns since the last serve

  const playerY = ref((ARENA_HEIGHT - PADDLE_HEIGHT) / 2);
  const computerY = ref((ARENA_HEIGHT - PADDLE_HEIGHT) / 2);
  const pressedKeys = reactive(new Set<string>());
  const ball = reactive({
    x: (arenaLength.value - BALL_SIZE) / 2,
    y: (ARENA_HEIGHT - BALL_SIZE) / 2,
    vx: DIFFICULTIES.normal.ballSpeed,
    vy: DIFFICULTIES.normal.ballSpeed * 0.45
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

  // Headshots: 1 idle, 2 for whoever just scored, 3 for whoever missed. The
  // faces hold for a moment, then go back to idle (or stay when it ends the game).
  type Mood = 1 | 2 | 3;
  const REACTION_MS = 1200;
  const lastPoint = ref<'player' | 'computer' | null>(null);
  const yoshMood = computed<Mood>(() => (lastPoint.value === 'player' ? 2 : lastPoint.value === 'computer' ? 3 : 1));
  const moshMood = computed<Mood>(() => (lastPoint.value === 'computer' ? 2 : lastPoint.value === 'player' ? 3 : 1));
  let reactionTimer = 0;
  const react = (scorer: 'player' | 'computer', hold: boolean) => {
    clearTimeout(reactionTimer);
    lastPoint.value = scorer;
    if (!hold) reactionTimer = window.setTimeout(() => (lastPoint.value = null), REACTION_MS);
  };

  // Round clock, counted from frame times (capped, so a backgrounded tab
  // doesn't lose the round while the game is paused)
  const timeLeft = ref(TIME_LIMIT);
  let roundMs = 0;
  let lastFrame = 0;
  const endByTime = () => {
    const diff = playerScore.value - computerScore.value;
    gameState.value = diff > 0 ? 'won' : diff < 0 ? 'lost' : 'draw';
    if (diff) react(diff > 0 ? 'player' : 'computer', true);
  };

  const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

  const resetBall = (direction: 1 | -1) => {
    rally = 0;
    ball.x = (arenaLength.value - BALL_SIZE) / 2;
    ball.y = (ARENA_HEIGHT - BALL_SIZE) / 2;
    ball.vx = level.value.ballSpeed * direction;
    ball.vy = level.value.ballSpeed * (Math.random() > 0.5 ? 0.55 : -0.55);
  };

  const resetPositions = () => {
    playerY.value = (ARENA_HEIGHT - PADDLE_HEIGHT) / 2;
    computerY.value = (ARENA_HEIGHT - PADDLE_HEIGHT) / 2;
    resetBall(Math.random() > 0.5 ? 1 : -1);
  };

  // START / REMATCH (button or Enter): a 3, 2, 1 countdown (a blip on each
  // number), then the serve
  const COUNT_FROM = 3;
  const count = ref(COUNT_FROM);
  let countTimer = 0;
  const startGame = () => {
    playSfx('cursor');
    playerScore.value = 0;
    computerScore.value = 0;
    clearTimeout(reactionTimer);
    lastPoint.value = null;
    roundMs = 0;
    timeLeft.value = TIME_LIMIT;
    resetPositions();
    count.value = COUNT_FROM;
    gameState.value = 'countdown';
    clearInterval(countTimer);
    countTimer = window.setInterval(() => {
      if (--count.value > 0) return playSfx('cursor');
      clearInterval(countTimer);
      playSfx('charge');
      gameState.value = 'playing';
    }, 1000);
  };

  const scorePoint = (side: 'player' | 'computer') => {
    if (side === 'player') {
      playerScore.value += 1;
      const over = playerScore.value >= WINNING_SCORE;
      if (!over) playSfx('big-hit'); // the winning point plays the win sound instead
      react('player', over);
      if (over) {
        gameState.value = 'won';
        return;
      }
      resetBall(-1);
      return;
    }

    computerScore.value += 1;
    const over = computerScore.value >= WINNING_SCORE;
    if (!over) playSfx('hurt'); // the losing point plays the lose sound instead
    react('computer', over);
    if (over) {
      gameState.value = 'lost';
      return;
    }
    resetBall(1);
  };

  const movePlayer = (step: number) => {
    if (pressedKeys.has('ArrowUp') || pressedKeys.has('w')) {
      playerY.value -= PLAYER_SPEED * step;
    }
    if (pressedKeys.has('ArrowDown') || pressedKeys.has('s')) {
      playerY.value += PLAYER_SPEED * step;
    }

    playerY.value = clamp(playerY.value, 0, ARENA_HEIGHT - PADDLE_HEIGHT);
  };

  const moveComputer = (step: number) => {
    const targetY = ball.y + BALL_SIZE / 2 - PADDLE_HEIGHT / 2 - level.value.reactionOffset;
    const distance = targetY - computerY.value;
    const maxMove = level.value.computerSpeed * step;
    computerY.value += clamp(distance, -maxMove, maxMove);
    computerY.value = clamp(computerY.value, 0, ARENA_HEIGHT - PADDLE_HEIGHT);
  };

  const handlePaddleCollision = () => {
    const ballTop = ball.y;
    const ballBottom = ball.y + BALL_SIZE;
    const playerPaddleRight = PADDLE_MARGIN + PADDLE_WIDTH;
    const computerPaddleLeft = arenaLength.value - PADDLE_MARGIN - PADDLE_WIDTH;

    const hitsPlayer =
      ball.x <= playerPaddleRight &&
      ball.x >= PADDLE_MARGIN - BALL_SIZE &&
      ballBottom >= playerY.value &&
      ballTop <= playerY.value + PADDLE_HEIGHT;

    if (hitsPlayer && ball.vx < 0) {
      const hitPosition = (ball.y + BALL_SIZE / 2 - (playerY.value + PADDLE_HEIGHT / 2)) / (PADDLE_HEIGHT / 2);
      ball.x = playerPaddleRight;
      ball.vx = Math.abs(ball.vx) + 0.35;
      ball.vy = hitPosition * 6.5;
      yoshSwing();
      playSfx('beep');
      if (++rally === RALLY_GOAL) unlock('pong-rally');
    }

    const hitsComputer =
      ball.x + BALL_SIZE >= computerPaddleLeft &&
      ball.x <= arenaLength.value - PADDLE_MARGIN &&
      ballBottom >= computerY.value &&
      ballTop <= computerY.value + PADDLE_HEIGHT;

    if (hitsComputer && ball.vx > 0) {
      const hitPosition = (ball.y + BALL_SIZE / 2 - (computerY.value + PADDLE_HEIGHT / 2)) / (PADDLE_HEIGHT / 2);
      ball.x = computerPaddleLeft - BALL_SIZE;
      ball.vx = -Math.abs(ball.vx) - 0.25;
      ball.vy = hitPosition * 6.5;
      moshSwing();
      playSfx('beep');
    }
  };

  // Speeds are per 120Hz frame (the feel the game was tuned to), scaled by
  // the real frame time so it plays the same at any frame rate. Capped at 3
  // steps so a stall can't carry the ball through a paddle (below 40fps it
  // slows down instead).
  const STEP_MS = 1000 / 120;
  const MAX_STEPS = 3;

  const tick = (now: number) => {
    const frameMs = Math.min(now - lastFrame, 100);
    const step = Math.min(frameMs / STEP_MS, MAX_STEPS);
    lastFrame = now;
    if (gameState.value === 'playing') {
      roundMs += frameMs;
      timeLeft.value = Math.max(0, Math.ceil(TIME_LIMIT - roundMs / 1000));
      if (timeLeft.value === 0) endByTime();
    }

    if (gameState.value === 'playing') {
      movePlayer(step);
      moveComputer(step);

      ball.x += ball.vx * step;
      ball.y += ball.vy * step;

      if (ball.y <= 0 || ball.y + BALL_SIZE >= ARENA_HEIGHT) {
        ball.y = clamp(ball.y, 0, ARENA_HEIGHT - BALL_SIZE);
        ball.vy *= -1;
      }

      handlePaddleCollision();

      if (ball.x + BALL_SIZE < 0) {
        scorePoint('computer');
      } else if (ball.x > arenaLength.value) {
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

    if (event.key === 'Enter' && !['playing', 'countdown'].includes(gameState.value)) {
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

  // Phones: the arena fills the screen's height left over (it changes as the
  // browser's toolbars show and hide), turned a quarter turn, so its length
  // is the frame's height over its width. At least square.
  const PHONE = '(max-width: 767px)';
  const frame = ref<HTMLElement>();
  const fitArena = () => {
    const el = frame.value;
    if (!el) return;
    const { width, height } = el.getBoundingClientRect();
    const length = window.matchMedia(PHONE).matches && width ? Math.max(ARENA_HEIGHT, Math.round((ARENA_HEIGHT * height) / width)) : 900;
    if (length === arenaLength.value) return;
    arenaLength.value = length;
    // between games, re-center the waiting ball on the new court
    if (gameState.value !== 'playing') ball.x = (length - BALL_SIZE) / 2;
  };
  let frameObserver: ResizeObserver | undefined;

  const BEAM_MS = 2100;
  let beamTimer = 0;
  onMounted(() => {
    // preload the swing so the first one doesn't flicker
    for (let i = 2; i <= YOSH_FRAMES; i++) new Image().src = yoshSprite(i);
    for (let i = 2; i <= MOSH_FRAMES; i++) new Image().src = moshSprite(i);
    for (const i of [2, 3]) {
      new Image().src = `/headshots/yosh head shot ${i}.webp`;
      new Image().src = `/headshots/mosh headshot ${i}.webp`;
    }
    new Image().src = '/yoshsprites/sprite wave.webp';
    new Image().src = '/mosh sprites/sprite wave.webp';
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    frameObserver = new ResizeObserver(fitArena);
    if (frame.value) frameObserver.observe(frame.value);
    animationFrame = requestAnimationFrame(tick);
    // the beam-in sound with Yosh's beam (.swordsman's --beam-at)
    beamTimer = window.setTimeout(() => playSfx('beam-in'), lessMotion() ? 0 : BEAM_MS);
  });

  onBeforeUnmount(() => {
    clearTimeout(beamTimer);
    frameObserver?.disconnect();
    window.removeEventListener('keydown', handleKeyDown);
    window.removeEventListener('keyup', handleKeyUp);
    cancelAnimationFrame(animationFrame);
    stopYosh();
    stopMosh();
    clearTimeout(reactionTimer);
    clearInterval(countTimer);
  });
</script>

<style scoped>
  .mystery-page {
    /* the sword waves fly off past the screen's sides; clip them here so
       they don't widen the page (a white strip and sideways scroll on
       phones). hidden for browsers without clip. */
    overflow-x: hidden;
    overflow-x: clip;
    min-height: 100dvh;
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

  /* Desktop: room at the sides for Yosh and Mosh (.swordsman); portrait
     tablets and phones stand them under the arena (see below); landscape
     tablets and phones have no room, so they're hidden */
  @media (min-width: 1025px) {
    .pong-shell {
      --shell-width: min(100vw - 2 * (var(--page-gutter) + 15rem), 1020px);
    }
  }

  @media (max-width: 1024px) and (orientation: landscape) {
    .swordsman {
      display: none;
    }
  }

  /* --- The opening, fight-intro style: the portraits start grey and the
     bars empty; the bars fill from the timer out to the portraits; the
     portraits blink into colour; the arena fades in; then Yosh and Mosh
     beam in. About 2.7s. Fills are `backwards` only, so nothing holds over
     the game's own styles afterwards. --- */
  /* Mega Man X style: the bars load one segment at a time from the tip out
     to the portrait (the right bar is mirrored). The reveal steps 12px at a
     time from the portrait side's origin, so each step uncovers exactly one
     segment of the fill's segment lines; FighterBar.vue counts them. */
  .mystery-page :deep(.fill),
  .mystery-page :deep(.ghost) {
    animation: bar-fill calc(var(--segments, 24) * 35ms) steps(var(--segments, 24)) 0.3s backwards;
  }

  .mystery-page :deep(.portrait) {
    animation: color-blink 0.5s step-end 1.2s backwards;
  }

  .arena,
  .game-message {
    animation: fade-in 0.5s ease-out 1.5s backwards;
  }

  .swordsman img {
    transform-origin: bottom center;
    animation: materialize 0.45s var(--ease-out) calc(var(--beam-at) + 0.18s) backwards;
  }

  /* each streak in its fighter's colour: Yosh reddish orange, Mosh red */
  .swordsman-beam {
    top: 8%;
    bottom: 8%;
    left: var(--beam-x);
    z-index: 1;
    width: 18%;
    animation: beam 0.5s linear var(--beam-at) both;
  }

  .swordsman {
    --beam-at: 2.1s;
    --beam-x: 49%; /* his body's middle in the image (measured) */
    --beam-color: rgba(255, 120, 60, 0.9);
    --beam-glow: rgba(255, 90, 30, 0.8);
  }

  .swordsman.swordsman--mosh {
    --beam-at: 2.25s;
    --beam-x: 48%;
    --beam-color: rgba(255, 70, 90, 0.9);
    --beam-glow: rgba(230, 30, 60, 0.8);
  }

  @keyframes bar-fill {
    from {
      clip-path: inset(0 0 0 calc(var(--segments, 24) * 12px));
    }
    to {
      clip-path: inset(0);
    }
  }

  /* grey, colour, grey, colour, grey, colour: a few hard blinks */
  @keyframes color-blink {
    0% {
      filter: grayscale(1) brightness(0.7);
    }
    20% {
      filter: none;
    }
    35% {
      filter: grayscale(1) brightness(0.7);
    }
    55% {
      filter: none;
    }
    70% {
      filter: grayscale(1) brightness(0.7);
    }
    85%,
    100% {
      filter: none;
    }
  }

  @keyframes fade-in {
    from {
      opacity: 0;
    }
  }

  .back-button {
    position: absolute;
    bottom: var(--page-gutter);
    left: var(--page-gutter);
    z-index: 100;
  }

  .hud {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
    gap: 0.75rem;
    /* the timer sits between the portraits' middles, where the bars end */
    align-items: center;
    margin-bottom: 1rem;
  }

  /* round clock: a gold-rimmed hex plate with chrome digits (the digit
     gradient is clipped to the text, the plate's fills the box) */
  .timer {
    --digits: linear-gradient(#fffbe0, #ffd21f 50%, #ff7a00);

    padding: 3px;
    background: linear-gradient(#fff6c8, #e2ad1c 40%, #8a5c00 75%, #e2ad1c);
    clip-path: polygon(14px 0, calc(100% - 14px) 0, 100% 50%, calc(100% - 14px) 100%, 14px 100%, 0 50%);
  }

  .timer span {
    display: block;
    padding: 0.55rem 1.1rem;
    clip-path: inherit;
    background:
      var(--digits),
      linear-gradient(#22348a, #070b24);
    -webkit-background-clip: text, border-box;
    background-clip: text, border-box;
    color: transparent;
    font-size: 1.75rem;
    line-height: 1;
  }

  /* last ten seconds: red, blinking */
  .timer.low {
    --digits: linear-gradient(#ffd9d0, #ff3b2f 50%, #9c0c0c);
  }

  .timer.low span {
    animation: timer-blink 0.5s step-end infinite;
  }

  @keyframes timer-blink {
    50% {
      opacity: 0.4;
    }
  }

  .arena {
    position: relative;
    width: 100%;
    aspect-ratio: var(--length) / 520;
    overflow: hidden;
    border: 4px solid #d5e7ff;
    background:
      linear-gradient(90deg, rgba(50, 150, 255, 0.14), transparent 38%, transparent 62%, rgba(255, 50, 50, 0.12)),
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
    width: calc(18 / var(--length) * 100%);
    height: calc(118 / 520 * 100%);
    border-radius: 2px;
  }

  /* Yosh (the player) is blue, Mosh red */
  .paddle--player {
    left: calc(32 / var(--length) * 100%);
    background: linear-gradient(180deg, #9ed8ff, #168dff 55%, #003f91);
    box-shadow: 0 0 1rem rgba(45, 151, 255, 0.85);
  }

  .paddle--computer {
    right: calc(32 / var(--length) * 100%);
    background: linear-gradient(180deg, #ff9b9b, #ff1f3d 55%, #8f0016);
    box-shadow: 0 0 1rem rgba(255, 45, 76, 0.85);
  }

  .ball {
    width: calc(18 / var(--length) * 100%);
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

  .swordsman img {
    display: block;
    height: 100%;
  }

  /* Mirror image at the right gutter, flipped to face the arena. The 800x800
     frames are drawn facing right and their swings fill nearly the whole
     width, so the image's edge is his edge. Sized so he stands as tall as Yosh:
     Yosh's standing art is 546 of his image's 1073px at 220px (112px), Mosh's
     is 644 of 800px. */
  .swordsman--mosh {
    --sprite-height: 139px;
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
    --wave-height: 139px;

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

  @media (max-width: 1024px) and (orientation: landscape) {
    .wave {
      display: none;
    }
  }

  /* Portrait tablets and phones: the fighters stand on a row under the
     arena, Yosh at the left gutter and Mosh at the right (the same sides as
     desktop; on tablets that's about the arena's edges), and their waves fly
     across that row. The frame's bottom margin makes room for them, so the
     centered page lifts the game up (phones shrink it all, see below).
     --row is the row's middle: their visible art is about 112px tall
     (swings reach a bit higher) and centered in each image. */
  @media (max-width: 1024px) and (orientation: portrait) {
    .arena-frame {
      --row: calc(100% + 3rem + 60px);

      margin-bottom: calc(3.5rem + 120px);
    }

    .swordsman,
    .wave {
      top: var(--row);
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

  /* the countdown: big red pixel numbers in the middle of the arena, each
     slamming in from large */
  .countdown {
    position: absolute;
    inset: 4px;
    display: grid;
    place-items: center;
    pointer-events: none;
  }

  .countdown span {
    font-size: clamp(5rem, 18vw, 11rem);
    line-height: 1;
    color: #ff2b2b;
    text-shadow:
      0.3rem 0.3rem 0 #5c0001,
      0.6rem 0.6rem 0 #000;
    animation: count-in 0.25s steps(4) backwards;
  }

  @keyframes count-in {
    from {
      opacity: 0;
      transform: scale(2);
    }
  }

  .game-message h2 {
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

  /* Difficulty: a retro menu row along the bottom of the start / game over
     screen; the pick is gold with a pointer. Native radios (hidden) keep it
     keyboard and screen reader friendly. */
  .difficulty {
    position: absolute;
    bottom: 1.25rem;
    display: flex;
    gap: 1.5rem;
    margin: 0;
    padding: 0;
    border: 0;
    font-size: 0.7rem;
  }

  .difficulty legend {
    float: left;
    margin-right: 0.5rem;
    color: #7f93b8;
  }

  .difficulty label {
    position: relative;
    color: #ccf2fd;
    cursor: pointer;
    text-shadow: 0.15rem 0.15rem 0 #000;
  }

  .difficulty input {
    position: absolute;
    opacity: 0;
    pointer-events: none;
  }

  .difficulty input:checked + span {
    color: #ffcc00;
  }

  .difficulty input:checked + span::before {
    content: '\25B6';
    position: absolute;
    right: calc(100% + 0.4rem);
    font-size: 0.55rem;
    animation: timer-blink 1s step-end infinite;
  }

  .difficulty input:focus-visible + span {
    outline: 2px solid #ffcc00;
    outline-offset: 4px;
  }

  @media (hover: hover) {
    .difficulty label:hover span {
      color: #ffcc00;
    }
  }

  /* Phones: play vertically. The frame is the tall box; the arena is laid
     out wide (its length set by the script to the frame's shape) and turned a quarter turn
     counter-clockwise to fill it (the player at the bottom, Mosh at the top). It
     spans the HUD's full width and the screen's height left over. */
  @media (max-width: 767px) {
    /* Back at the top left like the other pages (at the bottom it covered
       the arena, which now runs the HUD's full width and can pass the
       screen's bottom), the game starting under it */
    .mystery-page {
      padding-top: var(--below-back);
    }

    /* a column filling the visible screen (dvh follows the browser's
       toolbars): the HUD, then the arena taking the height left over */
    .mystery-page {
      height: 100dvh;
      flex-direction: column;
      align-items: stretch;
      overflow-y: clip; /* the fighters' sprites have empty space below them */
    }

    .back-button {
      top: var(--page-gutter);
      bottom: auto;
    }

    .pong-shell {
      display: flex;
      flex-direction: column;
      flex: 1;
      min-height: 0;
      width: 100%;
    }

    /* the frame also leaves room under it for the fighters' row (smaller
       here: 70% size, about 78px tall) */
    .arena-frame {
      --row: calc(100% + 1.25rem + 40px);
      /* the frame is narrower than the shell here; the fighters' gutter
         positions measure from it (100cqw: the frame is the container) */
      --shell-width: 100cqw;

      /* the HUD's full width, so the arena's edges line up with the
         portraits, and the height left over (the script sets the court's
         length to match) */
      container-type: size;
      flex: 1;
      min-height: 0;
      width: 100%;
      margin-bottom: calc(1.75rem + 80px);
    }

    .swordsman {
      --sprite-height: 154px;
    }

    .swordsman--mosh {
      --sprite-height: 97px;
    }

    .wave--yosh {
      --wave-height: 154px;
    }

    .wave--mosh {
      --wave-height: 97px;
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

    /* the countdown: big red pixel numbers in the middle of the arena, each
     slamming in from large */
  .countdown {
    position: absolute;
    inset: 4px;
    display: grid;
    place-items: center;
    pointer-events: none;
  }

  .countdown span {
    font-size: clamp(5rem, 18vw, 11rem);
    line-height: 1;
    color: #ff2b2b;
    text-shadow:
      0.3rem 0.3rem 0 #5c0001,
      0.6rem 0.6rem 0 #000;
    animation: count-in 0.25s steps(4) backwards;
  }

  @keyframes count-in {
    from {
      opacity: 0;
      transform: scale(2);
    }
  }

  .game-message h2 {
      font-size: clamp(1.5rem, 9vw, 3rem);
    }

    /* above the player's paddle, which sits at the bottom here; wraps inside
       narrow arenas */
    .difficulty {
      inset-inline: 0.5rem;
      bottom: 4rem;
      flex-wrap: wrap;
      justify-content: center;
      gap: 0.75rem 1.5rem;
      font-size: 0.6rem;
    }

    .difficulty legend {
      width: 100%;
      margin: 0 0 0.25rem;
      text-align: center;
    }

    .hud {
      gap: 0.4rem;
    }

    .timer span {
      padding: 0.45rem 0.8rem;
      font-size: 1rem;
    }
  }
</style>
