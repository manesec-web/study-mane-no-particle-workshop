<script setup>
import { computed, inject, ref, watch } from 'vue'
import { ChevronRight, Search, X } from 'lucide-vue-next'
import { extractCategories, filterParticleGroups } from '../study/particles.js'
import TopBar from '../components/TopBar.vue'

const store = inject('store')
const session = store.session

const searchOpen = ref(false)
const query = ref('')
const activeCategory = ref('')

const categories = computed(() => extractCategories(session.particles))

const groups = computed(() =>
  filterParticleGroups(
    session.particles,
    searchOpen.value ? query.value : '',
    activeCategory.value,
  ),
)

function back() {
  store.send('nav.go', { screen: 'home' })
}

function openParticle(id) {
  store.send('particle.open', { id })
}

function toggleSearch() {
  searchOpen.value = !searchOpen.value
  if (!searchOpen.value) query.value = ''
}

function clearSearch() {
  query.value = ''
}

function selectCategory(category) {
  activeCategory.value = category
}

watch([query, activeCategory], () => window.scrollTo({ top: 0, behavior: 'auto' }))
</script>

<template>
  <section class="learn">
    <TopBar title="助詞學習" @back="back">
      <template #right>
        <button
          class="icon-button"
          type="button"
          aria-label="搜尋"
          :aria-pressed="searchOpen"
          @click="toggleSearch"
        >
          <Search :size="22" aria-hidden="true" />
        </button>
      </template>
    </TopBar>

    <div v-if="searchOpen" class="learn-search">
      <div class="learn-search-box">
        <input
          v-model="query"
          class="learn-search-input"
          type="text"
          placeholder="搜尋助詞、羅馬音、程度或用法說明"
          aria-label="搜尋助詞"
        />
        <button class="learn-search-clear" type="button" aria-label="清空" @click="clearSearch">
          <X :size="18" aria-hidden="true" />
        </button>
      </div>
    </div>

    <div v-if="categories.length > 1" class="learn-tabs" role="tablist" aria-label="助詞分類篩選">
      <button
        class="learn-tab"
        :class="{ 'learn-tab--active': activeCategory === '' }"
        type="button"
        role="tab"
        :aria-selected="activeCategory === ''"
        @click="selectCategory('')"
      >
        全部
      </button>
      <button
        v-for="cat in categories"
        :key="cat"
        class="learn-tab"
        :class="{ 'learn-tab--active': activeCategory === cat }"
        type="button"
        role="tab"
        :aria-selected="activeCategory === cat"
        @click="selectCategory(cat)"
      >
        {{ cat }}
      </button>
    </div>

    <p v-if="groups.length === 0" class="learn-empty">沒有符合的助詞</p>

    <div v-for="group in groups" :key="group.category" class="learn-group">
      <h2 class="learn-category">{{ group.category }} · {{ group.items.length }}</h2>
      <button
        v-for="item in group.items"
        :key="item.id"
        class="learn-row"
        :class="{
          'learn-row--current': item.id === session.currentParticleId,
          'learn-row--compare': item.kind === 'compare',
        }"
        type="button"
        @click="openParticle(item.id)"
      >
        <template v-if="item.kind === 'compare'">
          <span class="learn-compare-body">
            <span class="learn-compare-head">
              <span class="learn-compare-title">
                <span
                  v-for="(part, pIdx) in item.titleParts"
                  :key="pIdx"
                  :class="{ 'learn-hit': part.highlight }"
                >{{ part.text }}</span>
              </span>
              <span
                v-if="item.level"
                class="level-pill"
                :class="`level-pill--${item.levelTone}`"
              >{{ item.level }}</span>
            </span>
            <span class="learn-summary learn-summary--compare">
              <span
                v-for="(part, sIdx) in item.summaryParts"
                :key="sIdx"
                :class="{ 'learn-hit': part.highlight }"
              >{{ part.text }}</span>
            </span>
          </span>
          <ChevronRight class="learn-chevron" :size="18" aria-hidden="true" />
        </template>

        <template v-else>
          <span
            class="learn-badge"
            :class="{ 'learn-badge--compound': item.particle.length >= 3 }"
          >
            <span
              v-for="(part, pIdx) in item.titleParts"
              :key="pIdx"
              :class="{ 'learn-hit': part.highlight }"
            >{{ part.text }}</span>
          </span>
          <span class="learn-meta">
            <span class="learn-meta-top">
              <span class="learn-romaji">{{ item.romaji }}</span>
              <span
                v-if="item.level"
                class="level-pill"
                :class="`level-pill--${item.levelTone}`"
              >{{ item.level }}</span>
            </span>
            <span class="learn-summary">
              <span
                v-for="(part, sIdx) in item.summaryParts"
                :key="sIdx"
                :class="{ 'learn-hit': part.highlight }"
              >{{ part.text }}</span>
            </span>
          </span>
          <ChevronRight class="learn-chevron" :size="18" aria-hidden="true" />
        </template>
      </button>
    </div>
  </section>
</template>

<style scoped>
.learn {
  display: flex;
  flex-direction: column;
  min-height: calc(100dvh - 64px);
  padding-bottom: max(18px, env(safe-area-inset-bottom));
}

.learn-search {
  position: sticky;
  top: 48px;
  z-index: 2;
  background: var(--column);
  padding: 4px 0 12px;
}

.learn-search-box {
  position: relative;
}

.learn-search-input {
  width: 100%;
  height: 44px;
  padding: 0 44px 0 14px;
  border: 1px solid var(--line);
  border-radius: 10px;
  background: var(--surface);
  font: inherit;
  font-size: 1rem;
  color: var(--ink);
}

.learn-search-input::placeholder {
  color: var(--ink-soft);
}

.learn-search-input:focus {
  outline: none;
  border-color: var(--accent);
}

.learn-search-clear {
  position: absolute;
  right: 4px;
  top: 50%;
  transform: translateY(-50%);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border: 0;
  background: transparent;
  color: var(--ink-soft);
  border-radius: 8px;
  cursor: pointer;
}

.learn-search-clear:hover {
  background: var(--tint);
  color: var(--ink);
}

.learn-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  padding: 10px 0;
}

.learn-tab {
  padding: 5px 11px;
  border-radius: 999px;
  border: 1px solid var(--line);
  background: var(--surface);
  font: inherit;
  font-size: 0.78rem;
  font-weight: 500;
  color: var(--ink-soft);
  cursor: pointer;
  transition: background 140ms ease, color 140ms ease, border-color 140ms ease;
}

.learn-tab:hover {
  background: var(--tint);
  color: var(--ink);
}

.learn-tab--active {
  background: var(--accent);
  border-color: var(--accent);
  color: var(--accent-ink);
  font-weight: 600;
}

.learn-tab--active:hover {
  background: var(--accent);
  color: var(--accent-ink);
}

.learn-empty {
  margin: 28px 0;
  text-align: center;
  font-size: 0.95rem;
  color: var(--ink-soft);
}

.learn-group {
  margin-top: 6px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.learn-category {
  margin: 10px 0 2px;
  font-size: 0.8rem;
  font-weight: 600;
  letter-spacing: 0.14em;
  color: var(--ink-soft);
}

.learn-row {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  min-height: 60px;
  padding: 10px 12px;
  border: 1px solid var(--line);
  border-radius: 14px;
  background: var(--surface);
  font: inherit;
  color: var(--ink);
  text-align: left;
  cursor: pointer;
  transition: transform 140ms ease, background 140ms ease, border-color 140ms ease;
}

.learn-row:hover {
  background: var(--tint);
  border-color: var(--accent);
}

.learn-row--current {
  background: var(--accent-tint);
  border-color: var(--accent);
}

.learn-badge {
  flex: 0 0 auto;
  min-width: 48px;
  height: 40px;
  padding: 0 8px;
  border-radius: 10px;
  background: var(--accent-tint);
  color: var(--accent);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 1.25rem;
  font-weight: 700;
}

.learn-badge--compound {
  font-size: 0.86rem;
  min-width: 68px;
  max-width: 96px;
  height: auto;
  min-height: 40px;
  padding: 4px 8px;
  line-height: 1.25;
  text-align: center;
}

.learn-meta {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.learn-meta-top {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.learn-romaji {
  font-size: 0.74rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.learn-compare-body {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.learn-compare-head {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.learn-compare-title {
  font-size: 0.96rem;
  font-weight: 700;
  color: var(--accent);
  line-height: 1.35;
}

.learn-summary {
  font-size: 0.88rem;
  color: var(--ink-soft);
  line-height: 1.4;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.learn-summary--compare {
  white-space: normal;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

.level-pill {
  flex: 0 0 auto;
  padding: 1px 7px;
  border-radius: 999px;
  border: 1px solid var(--line);
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  line-height: 1.4;
}

.level-pill--green {
  color: var(--tone-green);
  background: var(--tone-green-bg);
  border-color: var(--tone-green-border);
}

.level-pill--blue {
  color: var(--tone-blue);
  background: var(--tone-blue-bg);
  border-color: var(--tone-blue-border);
}

.level-pill--purple {
  color: var(--tone-purple);
  background: var(--tone-purple-bg);
  border-color: var(--tone-purple-border);
}

.level-pill--red {
  color: var(--tone-red);
  background: var(--tone-red-bg);
  border-color: var(--tone-red-border);
}

.level-pill--amber {
  color: var(--tone-amber);
  background: var(--tone-amber-bg);
  border-color: var(--tone-amber-border);
}

.level-pill--rose {
  color: var(--tone-rose);
  background: var(--tone-rose-bg);
  border-color: var(--tone-rose-border);
}

.level-pill--default {
  color: var(--ink-soft);
  background: var(--surface-strong);
}

.learn-chevron {
  flex: 0 0 auto;
  color: var(--muted);
}

.learn-hit {
  color: var(--error);
  font-weight: 700;
}

@media (max-width: 550px) {
  .learn {
    min-height: calc(100dvh - 20px);
  }
}
</style>
