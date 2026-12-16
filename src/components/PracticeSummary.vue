<script setup>
import { computed, onMounted } from 'vue'
import { BookOpen, Check, RotateCcw, X } from 'lucide-vue-next'
import TopBar from './TopBar.vue'
import StickyFooter from './StickyFooter.vue'

const props = defineProps({
  active: { type: Object, required: true },
  summary: { type: Object, required: true },
  hasMistakes: { type: Boolean, default: false },
})

const emit = defineEmits(['back', 'retry', 'retry-mistakes', 'open-note'])

const encouragement = computed(() => {
  const acc = props.summary.accuracy
  if (acc === 100) return '全部答對！對這組助詞的語感非常穩固。'
  if (acc >= 80) return '表現很棒！再多留意錯題的語氣差異就更完美了。'
  if (acc >= 60) return '有不錯的基礎，點開錯題的助詞筆記複習一下吧！'
  return '別氣餒，建議回到助詞筆記看看核心印象再挑戰一次。'
})

onMounted(() => {
  if (typeof window !== 'undefined') {
    window.scrollTo({ top: 0, behavior: 'auto' })
  }
})
</script>

<template>
  <section class="summary">
    <TopBar title="練習結果" @back="emit('back')" />

    <div class="summary-body">
      <header class="summary-hero">
        <span class="summary-score">{{ summary.accuracy }}%</span>
        <p class="summary-ratio">答對 {{ summary.correct }} / {{ summary.total }} 題</p>
        <p class="summary-message">{{ encouragement }}</p>
        <button
          v-if="summary.wrong > 0 && hasMistakes"
          class="button ghost summary-mistakes-btn"
          type="button"
          @click="emit('retry-mistakes')"
        >
          <RotateCcw :size="16" aria-hidden="true" />
          <span>立即重練錯題</span>
        </button>
      </header>

      <h2 class="summary-heading">作答回顧</h2>

      <div class="summary-list">
        <article
          v-for="item in summary.results"
          :key="item.key"
          class="summary-item"
          :class="item.correct ? 'summary-item--correct' : 'summary-item--wrong'"
        >
          <div class="summary-item-top">
            <span
              class="summary-status"
              :class="item.correct ? 'summary-status--correct' : 'summary-status--wrong'"
            >
              <Check v-if="item.correct" :size="14" aria-hidden="true" />
              <X v-else :size="14" aria-hidden="true" />
              <span>{{ item.correct ? '正確' : '錯誤' }}</span>
            </span>
            <button
              class="summary-note-btn"
              type="button"
              @click="emit('open-note', item.particleId)"
            >
              <BookOpen :size="14" aria-hidden="true" />
              <span>{{ item.particleLabel }}</span>
            </button>
          </div>

          <p class="summary-sentence">
            <template v-for="(seg, idx) in item.segments" :key="idx">
              <mark v-if="seg.type === 'blank'" class="summary-answer">{{ item.answer }}</mark>
              <template v-else>{{ seg.text }}</template>
            </template>
          </p>

          <p v-if="!item.correct" class="summary-diff">
            你的選擇：<span class="summary-wrong-choice">{{ item.choice ?? '未作答' }}</span>
            · 正確答案：<span class="summary-right-choice">{{ item.answer }}</span>
          </p>

          <p class="summary-explain">{{ item.explanation }}</p>
        </article>
      </div>
    </div>

    <StickyFooter>
      <button class="button ghost summary-btn" type="button" @click="emit('back')">
        返回選單
      </button>
      <button class="button primary summary-btn" type="button" @click="emit('retry')">
        再練一次
      </button>
    </StickyFooter>
  </section>
</template>

<style scoped>
.summary {
  display: flex;
  flex-direction: column;
  min-height: calc(100dvh - 64px);
}

.summary-body {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 6px 0 16px;
}

.summary-hero {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 20px 16px;
  border-radius: 18px;
  border: 1px solid var(--line);
  background: var(--surface);
  box-shadow: var(--shadow-card);
  gap: 8px;
}

.summary-score {
  font-size: 2.5rem;
  font-weight: 800;
  line-height: 1.05;
  color: var(--accent);
}

.summary-ratio {
  margin: 0;
  font-size: 1rem;
  font-weight: 700;
  color: var(--ink);
}

.summary-message {
  margin: 0;
  font-size: 0.88rem;
  line-height: 1.55;
  color: var(--ink-soft);
}

.summary-mistakes-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-top: 4px;
  font-size: 0.86rem;
  font-weight: 600;
  color: var(--tone-red);
  border-color: var(--tone-red-border);
  background: var(--tone-red-bg);
}

.summary-heading {
  margin: 6px 0 0;
  font-size: 0.82rem;
  font-weight: 600;
  letter-spacing: 0.14em;
  color: var(--ink-soft);
}

.summary-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.summary-item {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 14px;
  border-radius: 16px;
  border: 1px solid var(--line);
  background: var(--surface);
}

.summary-item--wrong {
  border-color: var(--tone-red-border);
}

.summary-item-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.summary-status {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 8px;
  border-radius: 999px;
  border: 1px solid var(--line);
  font-size: 0.74rem;
  font-weight: 700;
}

.summary-status--correct {
  color: var(--tone-green);
  background: var(--tone-green-bg);
  border-color: var(--tone-green-border);
}

.summary-status--wrong {
  color: var(--tone-red);
  background: var(--tone-red-bg);
  border-color: var(--tone-red-border);
}

.summary-note-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 9px;
  border-radius: 999px;
  border: 1px solid var(--line);
  background: var(--surface-strong);
  font: inherit;
  font-size: 0.78rem;
  font-weight: 600;
  color: var(--accent);
  cursor: pointer;
}

.summary-note-btn:hover {
  background: var(--accent-tint);
  border-color: var(--accent);
}

.summary-sentence {
  margin: 0;
  font-size: 0.98rem;
  font-weight: 600;
  line-height: 1.6;
  color: var(--ink);
}

.summary-answer {
  background: var(--accent-tint);
  color: var(--accent);
  font-weight: 700;
  padding: 1px 5px;
  margin: 0 2px;
  border-radius: 5px;
}

.summary-diff {
  margin: 0;
  font-size: 0.84rem;
  color: var(--ink-soft);
}

.summary-wrong-choice {
  color: var(--tone-red);
  font-weight: 700;
}

.summary-right-choice {
  color: var(--tone-green);
  font-weight: 700;
}

.summary-explain {
  margin: 0;
  font-size: 0.86rem;
  line-height: 1.55;
  color: var(--ink-soft);
}

.summary-btn {
  flex: 1;
  min-height: 50px;
  font-weight: 600;
}

@media (max-width: 550px) {
  .summary {
    min-height: calc(100dvh - 20px);
  }
}
</style>
