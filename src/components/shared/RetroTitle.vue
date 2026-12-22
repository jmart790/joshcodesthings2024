<template>
  <h1 class="retro-title"><slot /></h1>
</template>

<style scoped>
  /* A page's visible <h1>, in chrome blue like "JoshCodes" on the home page.
     It slides in at a slant as the page opens. The page sets its margin (left
     unset here so the page's rule can't lose on CSS order) and can retime the
     slide with --title-delay. (Comments stay out of the template: one before
     the root would make it a fragment in dev and drop the page's class.) */
  .retro-title {
    font: italic 900 clamp(2.5rem, 7vw, 4rem) / 0.9 'Saira', sans-serif;
    letter-spacing: 0.03em;
    background: linear-gradient(
      178deg,
      #235ba0 1%,
      #4170ac 14%,
      #7294bc 35%,
      #bccede 47%,
      #a9bdd8 50%,
      #16529c 50%,
      #235ba0 71%,
      #6388ba 83%,
      #a8bcd7 95%,
      #cddae5 98%
    );
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
    -webkit-text-stroke: 0.01em #94a0b9;
    filter: drop-shadow(0 0 0.2rem #000) drop-shadow(0 0 1.2rem #1660f37c);
    animation: title-in 0.25s steps(5) var(--title-delay, 0.15s) backwards;
  }

  @keyframes title-in {
    from {
      opacity: 0;
      transform: translateX(-60px) skewX(-20deg);
    }
  }
</style>
