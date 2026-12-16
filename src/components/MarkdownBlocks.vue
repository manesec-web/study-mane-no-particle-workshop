<script setup>
import InlineTokens from './InlineTokens.vue'

defineProps({
  blocks: { type: Array, default: () => [] },
})
</script>

<template>
  <div class="md-body">
    <template v-for="(block, idx) in blocks" :key="idx">
      <h2 v-if="block.type === 'heading' && block.level === 2" class="md-h2">
        <InlineTokens :tokens="block.tokens" />
      </h2>
      <h3 v-else-if="block.type === 'heading' && block.level === 3" class="md-h3">
        <InlineTokens :tokens="block.tokens" />
      </h3>
      <h4 v-else-if="block.type === 'heading'" class="md-h4">
        <InlineTokens :tokens="block.tokens" />
      </h4>

      <p v-else-if="block.type === 'paragraph'" class="md-p">
        <InlineTokens :tokens="block.tokens" />
      </p>

      <component
        :is="block.ordered ? 'ol' : 'ul'"
        v-else-if="block.type === 'list'"
        class="md-list"
      >
        <li v-for="(itemLines, itemIdx) in block.items" :key="itemIdx" class="md-li">
          <span
            v-for="(lineTokens, lineIdx) in itemLines"
            :key="lineIdx"
            :class="lineIdx === 0 ? 'md-li-main' : 'md-li-sub'"
          >
            <InlineTokens :tokens="lineTokens" />
          </span>
        </li>
      </component>

      <blockquote v-else-if="block.type === 'blockquote'" class="md-quote">
        <p v-for="(lineTokens, lineIdx) in block.lines" :key="lineIdx" class="md-quote-line">
          <InlineTokens :tokens="lineTokens" />
        </p>
      </blockquote>

      <div v-else-if="block.type === 'table'" class="md-table-wrap">
        <table class="md-table">
          <thead>
            <tr>
              <th v-for="(cell, cIdx) in block.headers" :key="cIdx">
                <InlineTokens :tokens="cell" />
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(row, rIdx) in block.rows" :key="rIdx">
              <td v-for="(cell, cIdx) in row" :key="cIdx">
                <InlineTokens :tokens="cell" />
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <span v-else-if="block.type === 'hr'" class="hrule md-hr" aria-hidden="true"></span>
    </template>
  </div>
</template>

<style scoped>
.md-body {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.md-h2 {
  margin: 14px 0 2px;
  padding-bottom: 6px;
  border-bottom: 1px solid var(--line);
  font-size: 1.05rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  color: var(--accent);
}

.md-h3 {
  margin: 10px 0 0;
  font-size: 0.96rem;
  font-weight: 700;
  color: var(--ink);
}

.md-h4 {
  margin: 8px 0 0;
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--ink-soft);
}

.md-p {
  margin: 0;
  font-size: 0.95rem;
  line-height: 1.7;
  color: var(--ink);
}

.md-list {
  margin: 0;
  padding-left: 1.25em;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.md-li {
  line-height: 1.65;
  color: var(--ink);
}

.md-li-main {
  display: block;
  font-size: 0.96rem;
}

.md-li-sub {
  display: block;
  margin-top: 2px;
  font-size: 0.85rem;
  color: var(--ink-soft);
}

.md-quote {
  margin: 8px 0 0;
  padding: 12px 14px;
  border-left: 3px solid var(--note);
  border-radius: 0 12px 12px 0;
  background: var(--surface);
  border-top: 1px solid var(--line);
  border-right: 1px solid var(--line);
  border-bottom: 1px solid var(--line);
}

.md-quote-line {
  margin: 0;
  font-size: 0.9rem;
  line-height: 1.65;
  color: var(--note);
}

.md-table-wrap {
  overflow-x: auto;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: var(--surface);
}

.md-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.86rem;
  text-align: left;
}

.md-table th,
.md-table td {
  padding: 9px 11px;
  border-bottom: 1px solid var(--line);
  vertical-align: top;
  line-height: 1.5;
}

.md-table th {
  font-weight: 700;
  color: var(--ink-soft);
  background: var(--surface-strong);
  white-space: nowrap;
}

.md-table tbody tr:last-child td {
  border-bottom: 0;
}

.md-hr {
  margin: 6px 0;
}
</style>
