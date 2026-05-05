<script setup lang="ts">
import Layout from './core/shell/Layout.vue'
import type { FrontendModuleConfig } from './core/types.js'

defineProps<{ modules: FrontendModuleConfig[] }>()
</script>

<template>
  <Layout :modules="modules" />
</template>
