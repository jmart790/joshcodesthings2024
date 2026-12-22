<template>
  <div class="contact">
    <h2 class="heading">Open a channel</h2>
    <p class="intro">Want to talk front end, retro games, or a role? Reach Josh here.</p>

    <ul class="channels">
      <li v-for="contact in contacts" :key="contact.label">
        <a
          class="channel"
          :href="contact.href"
          :target="contact.href.startsWith('http') ? '_blank' : undefined"
          :rel="contact.href.startsWith('http') ? 'noopener noreferrer' : undefined"
          @click="unlock('say-hello')"
        >
          <span class="channel-inner">
            <span class="channel-label">{{ contact.label }}</span>
            <span class="channel-value">{{ contact.value }}</span>
            <!-- pixel arrow in the L / R buttons' gold, lit like their bevel:
                 light top half, dark bottom half -->
            <svg class="channel-arrow" viewBox="0 0 6 7" shape-rendering="crispEdges" aria-hidden="true">
              <path fill="#fef187" d="M0 0h2v1H0zM0 1h3v1H0zM0 2h5v1H0zM0 3h6v1H0z" />
              <path fill="#a87400" d="M0 4h5v1H0zM0 5h3v1H0zM0 6h2v1H0z" />
            </svg>
          </span>
        </a>
      </li>
    </ul>
  </div>
</template>

<script setup lang="ts">
  import { contacts } from '../../data/resume';
  import { unlock } from '../../state/achievements';
</script>

<style scoped>
  .heading {
    margin: 0 0 0.5rem;
    font: 14px/1.2 'Press Start 2P', monospace;
    text-transform: uppercase;
    background: var(--gold-text);
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
    filter: drop-shadow(2px 2px 0 var(--navy));
  }

  .intro {
    margin: 0 0 1.5rem;
    font-size: 1rem;
    font-weight: 600;
    font-style: italic;
    color: #b9c6e6;
  }

  .channels {
    display: flex;
    flex-direction: column;
    gap: 1rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  /* each channel: a slanted chrome plate (frame, then the screen inset in
     it) that lights up like the title */
  .channel {
    --shape: polygon(14px 0, 100% 0, calc(100% - 14px) 100%, 0 100%);

    display: block;
    padding: 3px;
    background: var(--chrome);
    clip-path: var(--shape);
    color: #fff;
    text-decoration: none;
  }

  .channel-inner {
    display: grid;
    grid-template-columns: 9rem minmax(0, 1fr) auto;
    align-items: center;
    gap: 1rem;
    padding: 1rem 2rem;
    background: linear-gradient(#0b1647, #000119);
    clip-path: var(--shape);
  }

  .channel-label {
    font: 12px/1 'Press Start 2P', monospace;
    text-transform: uppercase;
    color: #fef187;
  }

  .channel-value {
    overflow-wrap: anywhere;
    font-size: 1.1rem;
    font-weight: 700;
    font-style: italic;
  }

  .channel-arrow {
    width: 12px; /* 2px per pixel, near equilateral (6 wide, 7 tall) */
    height: 14px;
    filter: drop-shadow(2px 2px 0 var(--navy));
  }

  .channel:hover .channel-inner,
  .channel:focus-visible .channel-inner {
    background: var(--joshcodes);
  }

  .channel:focus-visible {
    outline: none;
    background: #ffcc00;
  }

  .channel:hover .channel-value,
  .channel:focus-visible .channel-value {
    text-shadow: 1px 1px 0 var(--navy);
  }

  .channel:hover .channel-arrow,
  .channel:focus-visible .channel-arrow {
    animation: nudge 0.6s step-end infinite;
  }

  @keyframes nudge {
    50% {
      translate: 4px 0;
    }
  }

  @media (max-width: 767px) {
    .channel-inner {
      grid-template-columns: minmax(0, 1fr) auto;
      gap: 0.35rem 0.5rem;
      padding: 0.8rem 1rem;
    }

    .channel-label {
      grid-column: 1;
      font-size: 10px;
    }

    .channel-value {
      grid-column: 1;
      font-size: 0.8rem;
    }

    .channel-arrow {
      grid-column: 2;
      grid-row: 1 / span 2;
    }
  }
</style>
