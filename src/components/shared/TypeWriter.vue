<template>
  <div class="typewriter">{{ displayedText }}</div>
</template>

<script setup>
  import { lessMotion } from '../../state/settings';
  import { ref, onMounted, watch } from 'vue';

  const props = defineProps({
    text: {
      type: String,
      required: true
    },
    speed: {
      type: Number,
      default: 100
    },
    delay: {
      type: Number,
      default: 0
    }
  });

  const displayedText = ref('');
  let intervalId = null;

  // less motion: the whole line at once
  const reduceMotion = lessMotion();

  const startTyping = () => {
    displayedText.value = '';
    clearInterval(intervalId);
    if (reduceMotion) {
      displayedText.value = props.text;
      return;
    }

    let charIndex = 0;
    intervalId = setInterval(() => {
      if (charIndex < props.text.length) {
        displayedText.value += props.text.charAt(charIndex);
        charIndex++;
      } else {
        clearInterval(intervalId);
      }
    }, props.speed);
  };

  onMounted(() => {
    if (reduceMotion) return startTyping(); // nothing to wait for either
    setTimeout(() => {
      startTyping();
    }, props.delay);
  });

  watch(
    () => props.text,
    () => {
      startTyping();
    }
  );
</script>

<style scoped>
  .typewriter {
    overflow: hidden;
  }
</style>
