<template>
  <div class="resume">
    <header class="head">
      <div>
        <h2 class="name">{{ resume.name }}</h2>
        <p class="role">{{ resume.role }}</p>
      </div>
      <a class="download" :href="RESUME_PDF" download @click="unlock('hire-me')">
        <span>
          <!-- the contact tab's pixel arrow turned down, in the L / R buttons'
               gold: light left half, dark right half -->
          <svg class="download-arrow" viewBox="0 0 7 6" shape-rendering="crispEdges" aria-hidden="true">
            <path fill="#fef187" d="M0 0h1v2H0zM1 0h1v3H1zM2 0h1v5H2zM3 0h1v6H3z" />
            <path fill="#a87400" d="M4 0h1v5H4zM5 0h1v3H5zM6 0h1v2H6z" />
          </svg>
          Download PDF
        </span>
      </a>
    </header>

    <p class="summary">{{ resume.summary }}</p>

    <section v-for="group in resume.skills" :key="group.group" class="group">
      <h3 class="group-title">{{ group.group }}</h3>
      <ul class="chips">
        <li v-for="item in group.items" :key="item" class="chip">{{ item }}</li>
      </ul>
    </section>

    <section class="group">
      <h3 class="group-title">Education</h3>
      <ul class="education">
        <li v-for="school in resume.education" :key="school.school">
          <strong>{{ school.school }}</strong>
          <span>{{ school.detail }}</span>
        </li>
      </ul>
    </section>

    <p class="more">
      The full story, job by job, is on
      <router-link to="/work-history" @click="playSfx('charge')">History Man's stage</router-link>.
    </p>
  </div>
</template>

<script setup lang="ts">
  import { resume, RESUME_PDF } from '../../data/resume';
  import { unlock } from '../../state/achievements';
  import { playSfx } from '../../state/sfx';
</script>

<style scoped>
  .head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    margin-bottom: 1.25rem;
  }

  /* gold like the Trophies tab's percentage */
  .name {
    margin: 0;
    font: italic 900 2.25rem/1 'Saira', sans-serif;
    background: var(--gold-text);
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
    filter: drop-shadow(2px 2px 0 var(--navy));
  }

  /* like the trophy toast's description: white italic text over the home
     title's red spike, which shoots out from the left (AchievementToast.vue).
     isolation keeps the spike under the text but over the panel. */
  .role {
    position: relative;
    isolation: isolate;
    width: fit-content;
    margin: 0.4rem 0 0;
    font: italic 600 1.1rem/1.25 'Saira', sans-serif;
    color: #fff;
    text-shadow: 1px 1px 0 var(--navy);
  }

  .role::before {
    content: '';
    position: absolute;
    z-index: -1;
    top: 50%; /* its top edge runs through the middle of the text */
    left: -10px;
    width: calc(100% + 24px);
    height: calc(50% + 6px);
    background: #940001;
    clip-path: polygon(0 0, 100% 0, 11% 100%);
    transform-origin: left center;
    transform: skewX(-5deg);
    animation: spike-in 0.4s cubic-bezier(0.25, 1, 0.5, 1) 0.3s backwards;
  }

  @keyframes spike-in {
    from {
      transform: skewX(-5deg) scaleX(0);
      opacity: 0;
    }
  }

  /* gold like the title's "Things.Com", in a slanted chrome plate */
  .download {
    --shape: polygon(12px 0, 100% 0, calc(100% - 12px) 100%, 0 100%);

    padding: 3px;
    background: var(--chrome);
    clip-path: var(--shape);
    text-decoration: none;
  }

  .download > span {
    display: block;
    padding: 0.85rem 1.5rem;
    background: var(--joshcodes);
    clip-path: var(--shape);
    font: 12px/1 'Press Start 2P', monospace;
    color: #fef187;
    text-shadow:
      1px 1px 0 var(--navy),
      -1px -1px 0 var(--navy),
      2px 2px 0 var(--navy);
  }

  .download-arrow {
    width: 14px; /* 2px per pixel */
    height: 12px;
    margin-right: 0.4rem;
    vertical-align: -1px;
    filter: drop-shadow(2px 2px 0 var(--navy));
  }

  /* nudges down on hover and focus, like the contact tab's arrows */
  .download:hover .download-arrow,
  .download:focus-visible .download-arrow {
    animation: nudge-down 0.6s step-end infinite;
  }

  @keyframes nudge-down {
    50% {
      translate: 0 4px;
    }
  }

  .download:hover > span {
    color: #fff;
  }

  .download:focus-visible {
    outline: none;
    background: #ffcc00;
  }

  .summary {
    margin: 0 0 1.5rem;
    font-size: 1rem;
    font-weight: 500;
    line-height: 1.5;
    color: #dbe4f5;
  }

  .group {
    margin-bottom: 1.25rem;
  }

  .group-title {
    margin: 0 0 0.6rem;
    font: 10px/1 'Press Start 2P', monospace;
    text-transform: uppercase;
    color: #6388ba;
  }

  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  /* slanted tags */
  .chip {
    padding: 0.35rem 0.9rem;
    clip-path: polygon(6px 0, 100% 0, calc(100% - 6px) 100%, 0 100%);
    background: rgba(35, 91, 160, 0.45);
    font-size: 0.9rem;
    font-weight: 700;
    font-style: italic;
    color: #fff;
  }

  .education {
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .education li {
    display: flex;
    flex-direction: column;
    font-style: italic;
  }

  .education strong {
    font-weight: 800;
    color: #fff;
  }

  .education span {
    font-weight: 500;
    color: #b9c6e6;
  }

  .more {
    margin: 1.5rem 0 0;
    font-style: italic;
    color: #b9c6e6;
  }

  .more a {
    color: #fef187;
  }

  @media (max-width: 767px) {
    .name {
      font-size: 1.75rem;
    }

    .role {
      font-size: 1rem;
    }

    .download > span {
      font-size: 10px;
    }
  }
</style>
