<script setup lang="ts">
</script>

<template>
  <header class="app-header">
    <div class="brand">
      <img src="/branding/logo.svg" alt="Bridge2AI" class="logo" />
      <span class="title">Bridge Template</span>
    </div>
  </header>
</template>

<style lang="scss" scoped>
.app-header {
  display: flex; align-items: center;
  height: 56px; padding: 0 1rem;
  background: #0f172a; color: #f8fafc;
  border-bottom: 1px solid #1e293b;
}
.brand { display: flex; align-items: center; gap: .75rem; }
.logo { height: 28px; }
.title { font-weight: 600; letter-spacing: .02em; }
</style>
