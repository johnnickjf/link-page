<script setup lang="ts">
import type { PageInvite } from '~/types/api'

// "Fulano te convidou": aparece só para quem chegou pelo botão Convidar de uma página.
// O desconto só é citado enquanto o cupom estiver ativo.
defineProps<{ dark?: boolean }>()
const emit = defineEmits<{ loaded: [invite: PageInvite] }>()

const route = useRoute()
const { capture, get, fetchInvite } = usePageInvite()
const invite = ref<PageInvite | null>(null)

onMounted(async () => {
  capture(route.query)
  const slug = get()
  if (!slug) return
  invite.value = await fetchInvite(slug)
  if (invite.value) emit('loaded', invite.value)
})
</script>

<template>
  <div
    v-if="invite"
    class="flex items-center gap-3 rounded-2xl px-4 py-3 text-sm"
    :class="dark ? 'bg-white/10 text-white ring-1 ring-white/20' : 'bg-pink-100 text-gray-900'"
    data-testid="invite-banner"
  >
    <UIcon name="i-lucide-gift" class="size-5 shrink-0" :class="dark ? 'stage-check' : 'text-pink-700'" aria-hidden="true" />
    <p class="min-w-0 text-pretty">
      <strong class="font-semibold break-words">{{ invite.title }}</strong> te convidou para o LinkLand.
      <template v-if="invite.coupon">
        Você ganha <strong class="font-semibold">{{ invite.discount }}</strong>, só no plano mensal.
      </template>
    </p>
  </div>
</template>
