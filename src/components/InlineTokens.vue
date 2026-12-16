<script setup>
defineProps({
  tokens: { type: Array, default: () => [] },
})
</script>

<template>
  <template v-for="(token, idx) in tokens" :key="idx">
    <mark v-if="token.type === 'mark'" class="md-hit">{{ token.text }}</mark>
    <strong v-else-if="token.type === 'strong'" class="md-strong">{{ token.text }}</strong>
    <code v-else-if="token.type === 'code'" class="md-code">{{ token.text }}</code>
    <em v-else-if="token.type === 'em'">{{ token.text }}</em>
    <template v-else>{{ token.text }}</template>
  </template>
</template>

<style scoped>
.md-hit {
  background: var(--accent-tint);
  color: var(--accent);
  font-weight: 700;
  padding: 1px 4px;
  margin: 0 1px;
  border-radius: 5px;
}

.md-strong {
  font-weight: 700;
  color: var(--ink);
}

.md-code {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 0.86em;
  padding: 1px 5px;
  border-radius: 5px;
  background: var(--surface-strong);
  color: var(--highlight);
}
</style>
