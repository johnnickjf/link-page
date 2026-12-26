<script setup lang="ts">
import type { ServicesConfig } from '~/types/api'

const props = defineProps<{ config: ServicesConfig }>()

// Pedido de horário: abre embaixo do serviço tocado. As datas só existem no
// navegador, porque o servidor pode estar em outro dia.
const openIndex = ref<number | null>(null)
const days = ref<string[]>([])
const day = ref('')
const period = ref<string>(BOOKING_PERIODS[0])
const uid = useId()

function toggle(index: number): void {
  if (openIndex.value === index) {
    openIndex.value = null
    return
  }
  days.value = nextDays()
  if (!days.value.includes(day.value)) day.value = days.value[0]!
  openIndex.value = index
}
</script>

<template>
  <section class="lp-card" data-testid="services-block">
    <h2 v-if="config.title" class="lp-card__title">{{ config.title }}</h2>
    <ul class="lp-services">
      <li v-for="(item, i) in config.items" :key="i" class="lp-service">
        <div class="lp-service__row">
          <span class="lp-service__text">
            <span class="lp-service__name">{{ item.name }}</span>
            <span v-if="item.details" class="lp-service__details">{{ item.details }}</span>
            <span class="lp-service__price">{{ item.price ? priceLabel(item.price) : 'A combinar' }}</span>
          </span>
          <button
            v-if="props.config.booking"
            type="button"
            class="lp-mini"
            :aria-expanded="openIndex === i"
            :aria-controls="`${uid}-${i}`"
            :aria-label="`Marcar ${item.name}`"
            @click="toggle(i)"
          >
            <UIcon name="i-lucide-calendar" class="size-4 shrink-0" />
            Marcar
          </button>
          <a
            v-else
            :href="serviceUrl(config.phone, item)"
            target="_blank"
            rel="noopener noreferrer"
            class="lp-mini"
            :aria-label="`Pedir ${item.name} no WhatsApp`"
          >
            <UIcon name="i-simple-icons-whatsapp" class="size-4 shrink-0" />
            Pedir
          </a>
        </div>

        <div v-if="openIndex === i" :id="`${uid}-${i}`" class="lp-booking">
          <label class="lp-booking__label" :for="`${uid}-day`">Que dia fica bom?</label>
          <select :id="`${uid}-day`" v-model="day" class="lp-booking__select">
            <option v-for="d in days" :key="d" :value="d">{{ d }}</option>
          </select>
          <fieldset>
            <legend class="lp-booking__label">E o período?</legend>
            <div class="lp-booking__periods">
              <label v-for="p in BOOKING_PERIODS" :key="p" class="lp-booking__period">
                <input v-model="period" type="radio" :name="`${uid}-period`" :value="p" class="sr-only" >
                <span>{{ p }}</span>
              </label>
            </div>
          </fieldset>
          <a
            :href="serviceUrl(config.phone, item, { day, period })"
            target="_blank"
            rel="noopener noreferrer"
            class="lp-mini lp-mini--wide"
          >
            <UIcon name="i-simple-icons-whatsapp" class="size-4 shrink-0" />
            Pedir horário no WhatsApp
          </a>
          <p class="lp-booking__help">O horário é confirmado na conversa.</p>
        </div>
      </li>
    </ul>
  </section>
</template>
