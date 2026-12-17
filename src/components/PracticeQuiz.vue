<script setup>
import { computed, watch } from 'vue'
import { BookOpen, Check, ChevronRight, X } from 'lucide-vue-next'
import TopBar from './TopBar.vue'
import StickyFooter from './StickyFooter.vue'

const props = defineProps({
  active: { type: Object, required: true },
})

const emit = defineEmits(['back', 'answer', 'next', 'open-note'])

const current = computed(() => props.active.questions[props.active.index] ?? null)

const quizTitle = computed(() => {
  if (props.active.mode === 'mistakes') return '錯題重練'
  if (props.active.mode === 'compare') {
    if (props.active.scope !== 'all' && current.value) {
      return current.value.particleLabel
    }
    return '易混淆比較'
  }
  return '助詞填空'
})

const progressPercent = computed(() => {
  const total = props.active.questions.length
  if (!total) return 0
  const completed = props.active.index + (props.active.answered ? 1 : 0)
  return Math.round((completed / total) * 100)
})

const isCorrect = computed(
  () => Boolean(props.active.answered && current.value && props.active.selectedOption === current.value.answer),
)

const optionColsClass = computed(() => {
  const count = current.value?.options?.length ?? 0
  if (count === 3) return 'quiz-options--three'
  return ''
})

function optionStateClass(option) {
  if (!props.active.answered || !current.value) return ''
  if (option === current.value.answer) {
    return 'quiz-option--correct'
  }
  if (option === props.active.selectedOption) {
    return 'quiz-option--wrong'
  }
  return 'quiz-option--dim'
}

watch(
  () => props.active.index,
  () => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' })
    }
  },
)
</script>

<template>
  <section class="quiz">
    <TopBar :title="quizTitle" align="left" @back="emit('back')">
      <template #right>
        <span class="quiz-counter">
          {{ active.index + 1 }} / {{ active.questions.length }}
        </span>
      </template>
    </TopBar>

    <div class="quiz-track" aria-hidden="true">
      <div class="quiz-fill" :style="{ width: `${progressPercent}%` }"></div>
    </div>

    <div v-if="current" class="quiz-body">
      <article class="quiz-card">
        <div class="quiz-tags">
          <span
            v-if="current.level"
            class="level-pill"
            :class="`level-pill--${current.levelTone}`"
          >{{ current.level }}</span>
          <span class="tag">{{ current.category }}</span>
          <span v-if="current.scenario" class="tag tag--scenario">情境：{{ current.scenario }}</span>
        </div>

        <p class="quiz-sentence">
          <template v-for="(seg, idx) in current.segments" :key="idx">
            <span
              v-if="seg.type === 'blank'"
              class="quiz-blank"
              :class="{
                'quiz-blank--correct': active.answered && isCorrect,
                'quiz-blank--wrong': active.answered && !isCorrect,
              }"
            >{{ active.answered ? current.answer : '（　）' }}</span>
            <template v-else>{{ seg.text }}</template>
          </template>
        </p>

        <p class="quiz-translation">{{ current.promptTranslation }}</p>
      </article>

      <div class="quiz-options" :class="optionColsClass" role="group" aria-label="助詞選項">
        <button
          v-for="option in current.options"
          :key="option"
          class="quiz-option"
          :class="optionStateClass(option)"
          type="button"
          :disabled="active.answered"
          @click="emit('answer', option)"
        >
          <span class="quiz-option-text">{{ option }}</span>
          <Check
            v-if="active.answered && option === current.answer"
            class="quiz-option-icon"
            :size="18"
            aria-hidden="true"
          />
          <X
            v-else-if="active.answered && option === active.selectedOption && option !== current.answer"
            class="quiz-option-icon"
            :size="18"
            aria-hidden="true"
          />
        </button>
      </div>

      <article
        v-if="active.answered"
        class="quiz-feedback"
        :class="isCorrect ? 'quiz-feedback--correct' : 'quiz-feedback--wrong'"
        role="status"
      >
        <div class="quiz-feedback-head">
          <span class="quiz-feedback-badge">
            {{ isCorrect ? '答對了！' : `正確答案：${current.answer}` }}
          </span>
          <span v-if="current.usageHeading" class="quiz-feedback-usage">
            {{ current.usageHeading }}
          </span>
        </div>
        <p class="quiz-feedback-text">{{ current.explanation }}</p>
        <button
          class="quiz-note-link"
          type="button"
          @click="emit('open-note', current.particleId)"
        >
          <BookOpen :size="16" aria-hidden="true" />
          <span>查看「{{ current.particleLabel }}」筆記</span>
          <ChevronRight :size="16" aria-hidden="true" />
        </button>
      </article>
    </div>

    <StickyFooter>
      <button
        class="button primary quiz-next"
        type="button"
        :disabled="!active.answered"
        @click="emit('next')"
      >
        {{
          !active.answered
            ? '請選擇答案'
            : active.index + 1 < active.questions.length
              ? '下一題'
              : '查看結果'
        }}
      </button>
    </StickyFooter>
  </section>
</template>

<style scoped>
.quiz {
  display: flex;
  flex-direction: column;
  min-height: calc(100dvh - 64px);
}

.quiz-counter {
  flex: 0 0 auto;
  font-size: 0.84rem;
  font-weight: 700;
  color: var(--ink-soft);
  letter-spacing: 0.04em;
  padding: 0 6px;
}

.quiz-track {
  height: 5px;
  border-radius: 999px;
  background: var(--track);
  overflow: hidden;
  margin: 4px 0 14px;
}

.quiz-fill {
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, var(--progress-from), var(--progress-to));
  transition: width 220ms var(--ease-turn);
}

.quiz-body {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding-bottom: 12px;
}

.quiz-card {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 18px 16px;
  border-radius: 18px;
  border: 1px solid var(--line);
  background: var(--surface);
  box-shadow: var(--shadow-card);
}

.quiz-tags {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.level-pill {
  flex: 0 0 auto;
  padding: 2px 8px;
  border-radius: 999px;
  border: 1px solid var(--line);
  font-size: 0.72rem;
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

.tag--scenario {
  color: var(--note);
  background: var(--tone-amber-bg);
  border-color: var(--tone-amber-border);
}

.quiz-sentence {
  margin: 0;
  font-size: 1.22rem;
  font-weight: 600;
  line-height: 1.75;
  color: var(--ink);
  word-break: break-word;
}

.quiz-blank {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 54px;
  padding: 1px 8px;
  margin: 0 3px;
  border-radius: 8px;
  border: 1.5px dashed var(--accent);
  background: var(--accent-tint);
  color: var(--accent);
  font-weight: 700;
  vertical-align: baseline;
}

.quiz-blank--correct {
  border-style: solid;
  border-color: var(--tone-green-border);
  background: var(--tone-green-bg);
  color: var(--tone-green);
}

.quiz-blank--wrong {
  border-style: solid;
  border-color: var(--tone-red-border);
  background: var(--tone-red-bg);
  color: var(--tone-red);
}

.quiz-translation {
  margin: 0;
  font-size: 0.92rem;
  line-height: 1.6;
  color: var(--ink-soft);
}

.quiz-options {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.quiz-options--three {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.quiz-option {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 54px;
  padding: 10px 12px;
  border-radius: 14px;
  border: 1.5px solid var(--line);
  background: var(--surface);
  font: inherit;
  font-size: 1.05rem;
  font-weight: 700;
  color: var(--ink);
  cursor: pointer;
  transition: transform 140ms ease, background 140ms ease, border-color 140ms ease, opacity 140ms ease;
}

.quiz-option:hover:not(:disabled) {
  background: var(--tint);
  border-color: var(--accent);
}

.quiz-option:disabled {
  cursor: default;
}

.quiz-option--correct {
  border-color: var(--tone-green-border);
  background: var(--tone-green-bg);
  color: var(--tone-green);
}

.quiz-option--wrong {
  border-color: var(--tone-red-border);
  background: var(--tone-red-bg);
  color: var(--tone-red);
}

.quiz-option--dim {
  opacity: 0.45;
}

.quiz-option-text {
  word-break: keep-all;
}

.quiz-option-icon {
  flex-shrink: 0;
}

.quiz-feedback {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 14px 16px;
  border-radius: 16px;
  border: 1px solid var(--line);
  background: var(--surface);
}

.quiz-feedback--correct {
  border-color: var(--tone-green-border);
  background: var(--tone-green-bg);
}

.quiz-feedback--wrong {
  border-color: var(--tone-red-border);
  background: var(--tone-red-bg);
}

.quiz-feedback-head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 6px;
}

.quiz-feedback-badge {
  font-size: 0.96rem;
  font-weight: 700;
  color: var(--ink);
}

.quiz-feedback--correct .quiz-feedback-badge {
  color: var(--tone-green);
}

.quiz-feedback--wrong .quiz-feedback-badge {
  color: var(--tone-red);
}

.quiz-feedback-usage {
  font-size: 0.78rem;
  font-weight: 600;
  color: var(--ink-soft);
}

.quiz-feedback-text {
  margin: 0;
  font-size: 0.9rem;
  line-height: 1.6;
  color: var(--ink);
}

.quiz-note-link {
  align-self: flex-start;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  margin-top: 2px;
  border: 1px solid var(--line);
  border-radius: 10px;
  background: var(--surface);
  font: inherit;
  font-size: 0.82rem;
  font-weight: 600;
  color: var(--accent);
  cursor: pointer;
  transition: background 140ms ease, border-color 140ms ease;
}

.quiz-note-link:hover {
  background: var(--accent-tint);
  border-color: var(--accent);
}

.quiz-next {
  width: 100%;
  min-height: 52px;
  font-size: 1rem;
  font-weight: 600;
  letter-spacing: 0.08em;
}

@media (max-width: 550px) {
  .quiz {
    min-height: calc(100dvh - 20px);
  }

  .quiz-options--three {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
