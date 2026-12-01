<template>
  <div class="resume">
    <header class="head">
      <div>
        <h2 class="name">{{ resume.name }}</h2>
        <p class="role">{{ resume.role }}</p>
      </div>
      <a class="download" :href="RESUME_PDF" download @click="unlock('hire-me')">
        <span><span aria-hidden="true">&#9660;</span> Download PDF</span>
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

  /* chrome blue like "JoshCodes" */
  .name {
    margin: 0;
    font: italic 900 2.25rem/1 'Saira', sans-serif;
    background: linear-gradient(
      178deg,
      #235ba0 1%,
      #7294bc 35%,
      #bccede 47%,
      #a9bdd8 50%,
      #16529c 50%,
      #6388ba 83%,
      #cddae5 98%
    );
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
    filter: drop-shadow(0 0 0.15rem #000);
  }

  .role {
    margin: 0.35rem 0 0;
    font: 12px/1.2 'Press Start 2P', monospace;
    color: #fef187;
    text-shadow: 2px 2px 0 var(--navy);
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
      font-size: 10px;
    }

    .download > span {
      font-size: 10px;
    }
  }
</style>
