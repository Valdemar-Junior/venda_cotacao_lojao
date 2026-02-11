<script setup lang="ts">
await navigateTo('/vendas')
</script>

<template>
  <div class="redirect-container">
    <p>Carregando sistema...</p>
  </div>
</template>

<style scoped>
.redirect-container {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 100vh;
  font-family: sans-serif;
  color: #666;
}
</style>
