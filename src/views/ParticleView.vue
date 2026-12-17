<script setup>
import { computed, inject, onMounted, watch } from 'vue'
import { ChevronLeft, ChevronRight, Sparkles } from 'lucide-vue-next'
import { findParticle, levelTone, neighborParticles } from '../study/particles.js'
import { countForParticle } from '../study/practice.js'
import TopBar from '../components/TopBar.vue'
import StickyFooter from '../components/StickyFooter.vue'
import CopyLink from '../components/CopyLink.vue'
import MarkdownBlocks from '../components/MarkdownBlocks.vue'

const store = inject('store')
const session = store.session

const particle = computed(() => findParticle(session.particles, session.currentParticleId))
const neighbors = computed(() =>
  neighborParticles(session.particles, session.currentParticleId),
)
const practiceCount = computed(() =>
  particle.value ? countForParticle(session.particles, particle.value.id) : 0,
)
const showPracticeButton = computed(
  () => Boolean(particle.value && session.returnScreen !== 'practice' && practiceCount.value > 0),
)

const topTitle = computed(() => {
  if (!particle.value) return '助詞筆記'
  return particle.value.kind === 'compare'
    ? particle.value.particle
    : `助詞「${particle.value.particle}」`
})

const glyphSizeClass = computed(() => {
  if (!particle.value) return ''
  const len = particle.value.particle.length
  if (particle.value.kind === 'compare' || len >= 6) return 'particle-glyph--long'
  if (len >= 3) return 'particle-glyph--medium'
  return ''
})

watch(
  () => session.currentParticleId,
  () => window.scrollTo({ top: 0, behavior: 'auto' }),
)

onMounted(() => window.scrollTo({ top: 0, behavior: 'auto' }))

function back() {
  store.send('nav.go', { screen: session.returnScreen || 'learn' })
}

function practiceThis() {
  if (!particle.value) return
  store.send('practice.start', {
    mode: particle.value.kind === 'compare' ? 'compare' : 'fill',
    scope: particle.value.id,
    count: 'all',
  })
}

function goPrev() {
  store.send('particle.prev')
}

function goNext() {
  store.send('particle.next')
}
</script>

<template>
  <section class="particle-page">
    <TopBar
      :title="topTitle"
      align="left"
      @back="back"
    >
      <template #right>
        <CopyLink v-if="particle" :particle-id="particle.id" />
      </template>
    </TopBar>

    <div v-if="particle" class="particle-body">
      <header class="particle-hero">
        <div class="particle-glyph-wrap">
          <span class="particle-glyph" :class="glyphSizeClass">{{ particle.particle }}</span>
        </div>
        <div class="particle-tags">
          <span
            v-if="particle.level"
            class="tag"
            :class="`tag--${levelTone(particle.level)}`"
          >{{ particle.level }}</span>
          <span class="tag">{{ particle.category }}</span>
          <span v-if="particle.romaji" class="tag">{{ particle.romaji }}</span>
          <span class="tag">{{ neighbors.index + 1 }} / {{ neighbors.total }}</span>
        </div>
        <p v-if="particle.summary" class="particle-summary">{{ particle.summary }}</p>
        <button
          v-if="showPracticeButton"
          class="particle-practice-btn"
          type="button"
          @click="practiceThis"
        >
          <Sparkles :size="15" aria-hidden="true" />
          <span>練習此篇 · {{ practiceCount }} 題</span>
        </button>
      </header>

      <MarkdownBlocks :blocks="particle.blocks" />
    </div>

    <div v-else class="particle-empty">
      <p>找不到此助詞頁面。</p>
      <button class="button primary" type="button" @click="back">返回列表</button>
    </div>

    <StickyFooter v-if="particle">
      <button
        class="button ghost controls-button"
        type="button"
        :disabled="!neighbors.prev"
        @click="goPrev"
      >
        <ChevronLeft class="controls-icon" :size="18" aria-hidden="true" />
        <span class="controls-label">{{ neighbors.prev ? `上一個 · ${neighbors.prev.particle}` : '上一個' }}</span>
      </button>
      <button
        class="button ghost controls-button"
        type="button"
        :disabled="!neighbors.next"
        @click="goNext"
      >
        <span class="controls-label">{{ neighbors.next ? `下一個 · ${neighbors.next.particle}` : '下一個' }}</span>
        <ChevronRight class="controls-icon" :size="18" aria-hidden="true" />
      </button>
    </StickyFooter>
  </section>
</template>

<style scoped>
.particle-page {
  display: flex;
  flex-direction: column;
  min-height: calc(100dvh - 64px);
}

.particle-body {
  flex: 1;
  padding: 8px 0 16px;
}

.particle-hero {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 18px 16px;
  margin-bottom: 12px;
  border-radius: 18px;
  border: 1px solid var(--line);
  background: var(--surface);
  box-shadow: var(--shadow-card);
  gap: 10px;
}

.particle-glyph-wrap {
  min-width: 72px;
  min-height: 72px;
  max-width: 100%;
  padding: 14px 18px;
  border-radius: 20px;
  background: var(--accent-tint);
  color: var(--accent);
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.particle-glyph {
  font-size: 2.35rem;
  font-weight: 700;
  line-height: 1;
  word-break: keep-all;
}

.particle-glyph--medium {
  font-size: 1.75rem;
  line-height: 1.2;
}

.particle-glyph--long {
  font-size: 1.35rem;
  line-height: 1.35;
}

.particle-tags {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  justify-content: center;
}

.tag--green {
  color: var(--tone-green);
  background: var(--tone-green-bg);
  border-color: var(--tone-green-border);
  font-weight: 600;
}

.tag--blue {
  color: var(--tone-blue);
  background: var(--tone-blue-bg);
  border-color: var(--tone-blue-border);
  font-weight: 600;
}

.tag--purple {
  color: var(--tone-purple);
  background: var(--tone-purple-bg);
  border-color: var(--tone-purple-border);
  font-weight: 600;
}

.tag--red {
  color: var(--tone-red);
  background: var(--tone-red-bg);
  border-color: var(--tone-red-border);
  font-weight: 600;
}

.tag--amber {
  color: var(--tone-amber);
  background: var(--tone-amber-bg);
  border-color: var(--tone-amber-border);
  font-weight: 600;
}

.tag--rose {
  color: var(--tone-rose);
  background: var(--tone-rose-bg);
  border-color: var(--tone-rose-border);
  font-weight: 600;
}

.particle-summary {
  margin: 2px 0 0;
  font-size: 0.94rem;
  color: var(--ink-soft);
  line-height: 1.55;
}

.particle-practice-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 14px;
  margin-top: 2px;
  border-radius: 999px;
  border: 1px solid var(--tone-green-border);
  background: var(--tone-green-bg);
  color: var(--accent);
  font: inherit;
  font-size: 0.82rem;
  font-weight: 600;
  cursor: pointer;
  transition: background 140ms ease, border-color 140ms ease;
}

.particle-practice-btn:hover {
  background: var(--accent-tint);
  border-color: var(--accent);
}

.particle-empty {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 14px;
  color: var(--ink-soft);
}

.controls-button {
  flex: 1;
  min-width: 0;
  min-height: 50px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
}

.controls-icon {
  flex-shrink: 0;
}

.controls-label {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

@media (max-width: 550px) {
  .particle-page {
    min-height: calc(100dvh - 20px);
  }
}
</style>
