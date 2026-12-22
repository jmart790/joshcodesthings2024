<template>
  <!-- A stage-clear mark: a pixel-art check on a dark HUD plate, drawn as
       whole pixels (crispEdges) so it stays blocky at any size. -->
  <div class="cleared-check" aria-hidden="true">
    <svg viewBox="0 0 10 7" shape-rendering="crispEdges">
      <path
        class="check"
        d="M8 0h2v1H8zM7 1h2v1H7zM6 2h2v1H6zM0 3h2v1H0zM5 3h2v1H5zM1 4h2v1H1zM4 4h2v1H4zM2 5h3v1H2zM3 6h1v1H3z"
      />
      <!-- lit top pixels, like the bevel on the game's HUD icons -->
      <path class="shine" d="M8 0h2v1H8zM0 3h1v1H0z" />
    </svg>
  </div>
</template>

<style scoped>
  .cleared-check {
    position: absolute;
    top: var(--check-inset, 8px);
    left: var(--check-inset, 8px);
    z-index: 20; /* over the card's scanlines */
    display: grid;
    place-items: center;
    width: var(--check-size, 28px);
    aspect-ratio: 1;
    box-sizing: border-box;
    background: #000119;
    border: 2px solid #9ca1be;
    box-shadow:
      inset -2px -2px 0 #3b404b,
      inset 2px 2px 0 #81849d,
      2px 2px 0 #000;
  }

  svg {
    width: 70%;
    filter: drop-shadow(1px 1px 0 #004d00); /* a dark green pixel shadow */
  }

  .check {
    fill: rgb(9, 255, 0);
  }

  .shine {
    fill: #c8ffc0;
  }
</style>
