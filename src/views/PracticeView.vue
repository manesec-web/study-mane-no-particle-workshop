<script setup>
import { computed, inject, ref } from 'vue'
import { ChevronRight, RotateCcw, Sparkles } from 'lucide-vue-next'
import {
  extractPracticeMetadata,
  selectPracticeQuestions,
  summarizePractice,
} from '../study/practice.js'
import TopBar from '../components/TopBar.vue'
import PracticeQuiz from '../components/PracticeQuiz.vue'
import PracticeSummary from '../components/PracticeSummary.vue'

const store = inject('store')
const session = store.session

const modeTab = ref('fill')
const fillScope = ref('all')
const questionCount = ref(10)
const errorText = ref('')

const meta = computed(() => extractPracticeMetadata(session.particles))
const active = computed(() => session.practice.active)
const stats = computed(() => session.practice.stats)

const overallAccuracy = computed(() => {
  if (!stats.value.totalAnswered) return 0
  return Math.round((stats.value.totalCorrect / stats.value.totalAnswered) * 100)
})

const fillPoolCount = computed(
  () =>
    selectPracticeQuestions(session.particles, {
      mode: 'fill',
      scope: fillScope.value,
      count: 'all',
    }).length,
)

const summary = computed(() => (active.value ? summarizePractice(active.value) : null))

function backHome() {
  errorText.value = ''
  store.send('nav.go', { screen: 'home' })
}

function quitQuiz() {
  errorText.value = ''
  store.send('practice.quit')
}

function startPractice(params) {
  errorText.value = ''
  const res = store.send('practice.start', params)
  if (!res.ok) {
    errorText.value = res.error?.message || '無法開始練習'
  }
}

function handleAnswer(choice) {
  store.send('practice.answer', { choice })
}

function handleNext() {
  store.send('practice.next')
}

function handleOpenNote(particleId) {
  store.send('particle.open', { id: particleId, from: 'practice' })
}

function handleRetry() {
  if (!active.value) return
  startPractice({
    mode: active.value.mode,
    scope: active.value.scope,
    count: active.value.count,
  })
}

function handleRetryMistakes() {
  startPractice({ mode: 'mistakes', count: 'all' })
}

function resetStats() {
  store.send('practice.resetStats')
}
</script>

<template>
  <PracticeQuiz
    v-if="active && !active.finished"
    :active="active"
    @back="quitQuiz"
    @answer="handleAnswer"
    @next="handleNext"
    @open-note="handleOpenNote"
  />

  <PracticeSummary
    v-else-if="active && active.finished && summary"
    :active="active"
    :summary="summary"
    :has-mistakes="stats.mistakes.length > 0"
    @back="quitQuiz"
    @retry="handleRetry"
    @retry-mistakes="handleRetryMistakes"
    @open-note="handleOpenNote"
  />

  <section v-else class="practice">
    <TopBar title="練習" @back="backHome" />

    <div class="practice-body">
      <div class="stats-card">
        <div class="stats-grid">
          <div class="stat-item">
            <span class="stat-value">{{ stats.totalAnswered }}</span>
            <span class="stat-label">已作答</span>
          </div>
          <div class="stat-item">
            <span class="stat-value">{{ overallAccuracy }}%</span>
            <span class="stat-label">正確率</span>
          </div>
          <div class="stat-item">
            <span class="stat-value">{{ stats.bestStreak }}</span>
            <span class="stat-label">最佳連對</span>
          </div>
        </div>
        <button
          v-if="stats.totalAnswered > 0 || stats.mistakes.length > 0"
          class="stats-reset"
          type="button"
          @click="resetStats"
        >
          重設紀錄
        </button>
      </div>

      <button
        v-if="stats.mistakes.length > 0"
        class="mistakes-card"
        type="button"
        @click="startPractice({ mode: 'mistakes', count: 'all' })"
      >
        <span class="mistakes-icon">
          <RotateCcw :size="18" aria-hidden="true" />
        </span>
        <span class="mistakes-meta">
          <span class="mistakes-title">錯題重練 · {{ stats.mistakes.length }} 題待複習</span>
          <span class="mistakes-desc">答對後將自動移出錯題本</span>
        </span>
        <ChevronRight class="mistakes-chevron" :size="18" aria-hidden="true" />
      </button>

      <div class="mode-tabs" role="tablist" aria-label="練習模式切換">
        <button
          class="mode-tab"
          :class="{ 'mode-tab--active': modeTab === 'fill' }"
          type="button"
          role="tab"
          :aria-selected="modeTab === 'fill'"
          @click="modeTab = 'fill'"
        >
          助詞填空
        </button>
        <button
          class="mode-tab"
          :class="{ 'mode-tab--active': modeTab === 'compare' }"
          type="button"
          role="tab"
          :aria-selected="modeTab === 'compare'"
          @click="modeTab = 'compare'"
        >
          易混淆比較
        </button>
      </div>

      <p v-if="errorText" class="practice-error" role="alert">{{ errorText }}</p>

      <div v-if="modeTab === 'fill'" class="setup-panel">
        <div class="setup-block">
          <h2 class="setup-heading">出題範圍（共 {{ fillPoolCount }} 題）</h2>
          <div class="pill-group" role="group" aria-label="級別與全部範圍">
            <button
              class="filter-pill"
              :class="{ 'filter-pill--active': fillScope === 'all' }"
              type="button"
              @click="fillScope = 'all'"
            >
              全部
            </button>
            <button
              v-for="item in meta.levels"
              :key="item.level"
              class="filter-pill"
              :class="{ 'filter-pill--active': fillScope === item.level }"
              type="button"
              @click="fillScope = item.level"
            >
              {{ item.level }}
            </button>
          </div>
          <div class="pill-group" role="group" aria-label="助詞分類範圍">
            <button
              v-for="item in meta.categories"
              :key="item.category"
              class="filter-pill"
              :class="{ 'filter-pill--active': fillScope === item.category }"
              type="button"
              @click="fillScope = item.category"
            >
              {{ item.category }}
            </button>
          </div>
        </div>

        <div class="setup-block">
          <h2 class="setup-heading">每次題數</h2>
          <div class="pill-group" role="group" aria-label="題數選擇">
            <button
              v-for="n in [5, 10, 20]"
              :key="n"
              class="filter-pill"
              :class="{ 'filter-pill--active': questionCount === n }"
              type="button"
              @click="questionCount = n"
            >
              {{ n }} 題
            </button>
          </div>
        </div>

        <button
          class="button primary start-cta"
          type="button"
          :disabled="fillPoolCount === 0"
          @click="startPractice({ mode: 'fill', scope: fillScope, count: questionCount })"
        >
          開始填空練習
        </button>
      </div>

      <div v-else class="setup-panel">
        <div class="compare-mix-card">
          <div class="compare-mix-head">
            <Sparkles class="compare-mix-icon" :size="18" aria-hidden="true" />
            <div>
              <p class="compare-mix-title">全部易混淆綜合（共 {{ meta.compareCount }} 題）</p>
              <p class="compare-mix-desc">混合 {{ meta.compareTopics.length }} 個專題的實戰例句，訓練瞬間語感切換</p>
            </div>
          </div>
          <div class="compare-mix-actions">
            <button
              v-for="n in [10, 20]"
              :key="n"
              class="filter-pill"
              :class="{ 'filter-pill--active': questionCount === n }"
              type="button"
              @click="questionCount = n"
            >
              {{ n }} 題
            </button>
            <button
              class="button primary compare-mix-cta"
              type="button"
              @click="startPractice({ mode: 'compare', scope: 'all', count: questionCount })"
            >
              開始綜合比較
            </button>
          </div>
        </div>

        <h2 class="setup-heading">指定比較專題</h2>
        <div class="compare-list">
          <button
            v-for="topic in meta.compareTopics"
            :key="topic.id"
            class="compare-row"
            type="button"
            @click="startPractice({ mode: 'compare', scope: topic.id, count: 'all' })"
          >
            <span class="compare-row-body">
              <span class="compare-row-title">{{ topic.title }}</span>
              <span class="compare-row-summary">{{ topic.summary }}</span>
            </span>
            <span class="compare-row-count">{{ topic.count }} 題</span>
            <ChevronRight class="compare-row-chevron" :size="18" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.practice {
  display: flex;
  flex-direction: column;
  min-height: calc(100dvh - 64px);
  padding-bottom: max(20px, env(safe-area-inset-bottom));
}

.practice-body {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding-top: 6px;
}

.stats-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 14px 16px;
  border-radius: 16px;
  border: 1px solid var(--line);
  background: var(--surface);
  box-shadow: var(--shadow-card);
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
  text-align: center;
}

.stat-item {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.stat-value {
  font-size: 1.3rem;
  font-weight: 800;
  color: var(--accent);
}

.stat-label {
  font-size: 0.74rem;
  color: var(--ink-soft);
  letter-spacing: 0.06em;
}

.stats-reset {
  align-self: flex-end;
  border: 0;
  background: transparent;
  padding: 2px 6px;
  font: inherit;
  font-size: 0.74rem;
  color: var(--muted);
  cursor: pointer;
}

.stats-reset:hover {
  color: var(--ink);
}

.mistakes-card {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  padding: 12px 14px;
  border-radius: 16px;
  border: 1px solid var(--tone-red-border);
  background: var(--tone-red-bg);
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition: transform 140ms ease, border-color 140ms ease;
}

.mistakes-icon {
  width: 38px;
  height: 38px;
  border-radius: 10px;
  background: var(--surface);
  color: var(--tone-red);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
}

.mistakes-meta {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.mistakes-title {
  font-size: 0.94rem;
  font-weight: 700;
  color: var(--tone-red);
}

.mistakes-desc {
  font-size: 0.78rem;
  color: var(--ink-soft);
}

.mistakes-chevron {
  flex: 0 0 auto;
  color: var(--tone-red);
}

.mode-tabs {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
  padding: 4px;
  border-radius: 14px;
  border: 1px solid var(--line);
  background: var(--surface-strong);
}

.mode-tab {
  min-height: 40px;
  border: 0;
  border-radius: 10px;
  background: transparent;
  font: inherit;
  font-size: 0.92rem;
  font-weight: 600;
  color: var(--ink-soft);
  cursor: pointer;
  transition: background 140ms ease, color 140ms ease;
}

.mode-tab--active {
  background: var(--surface);
  color: var(--accent);
  box-shadow: var(--shadow-card);
}

.practice-error {
  margin: 0;
  padding: 10px 12px;
  border-radius: 12px;
  border: 1px solid var(--tone-red-border);
  background: var(--tone-red-bg);
  color: var(--tone-red);
  font-size: 0.86rem;
}

.setup-panel {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.setup-block {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.setup-heading {
  margin: 2px 0 0;
  font-size: 0.8rem;
  font-weight: 600;
  letter-spacing: 0.12em;
  color: var(--ink-soft);
}

.pill-group {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.filter-pill {
  padding: 6px 12px;
  border-radius: 999px;
  border: 1px solid var(--line);
  background: var(--surface);
  font: inherit;
  font-size: 0.8rem;
  font-weight: 500;
  color: var(--ink-soft);
  cursor: pointer;
  transition: background 140ms ease, color 140ms ease, border-color 140ms ease;
}

.filter-pill:hover {
  background: var(--tint);
  color: var(--ink);
}

.filter-pill--active {
  background: var(--accent);
  border-color: var(--accent);
  color: var(--accent-ink);
  font-weight: 600;
}

.filter-pill--active:hover {
  background: var(--accent);
  color: var(--accent-ink);
}

.start-cta {
  width: 100%;
  min-height: 54px;
  margin-top: 4px;
  font-size: 1rem;
  font-weight: 600;
  letter-spacing: 0.1em;
}

.compare-mix-card {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px;
  border-radius: 16px;
  border: 1px solid var(--line);
  background: var(--surface);
  box-shadow: var(--shadow-card);
}

.compare-mix-head {
  display: flex;
  align-items: flex-start;
  gap: 10px;
}

.compare-mix-icon {
  flex: 0 0 auto;
  margin-top: 2px;
  color: var(--accent);
}

.compare-mix-title {
  margin: 0;
  font-size: 0.96rem;
  font-weight: 700;
  color: var(--ink);
}

.compare-mix-desc {
  margin: 2px 0 0;
  font-size: 0.82rem;
  color: var(--ink-soft);
  line-height: 1.45;
}

.compare-mix-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.compare-mix-cta {
  margin-left: auto;
  min-height: 40px;
  font-size: 0.88rem;
  font-weight: 600;
}

.compare-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.compare-row {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 12px;
  border-radius: 14px;
  border: 1px solid var(--line);
  background: var(--surface);
  font: inherit;
  color: var(--ink);
  text-align: left;
  cursor: pointer;
  transition: background 140ms ease, border-color 140ms ease;
}

.compare-row:hover {
  background: var(--tint);
  border-color: var(--accent);
}

.compare-row-body {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.compare-row-title {
  font-size: 0.94rem;
  font-weight: 700;
  color: var(--accent);
}

.compare-row-summary {
  font-size: 0.8rem;
  color: var(--ink-soft);
  line-height: 1.4;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.compare-row-count {
  flex: 0 0 auto;
  padding: 2px 8px;
  border-radius: 999px;
  background: var(--accent-tint);
  color: var(--accent);
  font-size: 0.74rem;
  font-weight: 700;
}

.compare-row-chevron {
  flex: 0 0 auto;
  color: var(--muted);
}

@media (max-width: 550px) {
  .practice {
    min-height: calc(100dvh - 20px);
  }
}
</style>
