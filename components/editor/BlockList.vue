<script setup lang="ts">
import { useSortable, moveArrayElement } from '@vueuse/integrations/useSortable'
import type { DropdownMenuItem } from '@nuxt/ui'
import type { Block } from '~/types/api'

// v-model = blocos na ordem atual. Drag vertical reordena o array e emite
// `reorder` (o editor persiste via PATCH /block/reorder).
const blocks = defineModel<Block[]>({ required: true })
const emit = defineEmits<{
  reorder: []
  edit: [block: Block]
  remove: [block: Block]
  toggle: [block: Block]
  duplicate: [block: Block]
  add: []
}>()

const editor = useEditorContext()
const listEl = ref<HTMLElement | null>(null)
useSortable(listEl, blocks, {
  handle: '.drag-handle',
  animation: 150,
  onUpdate: async (e: { oldIndex?: number; newIndex?: number }) => {
    if (e.oldIndex == null || e.newIndex == null) return
    moveArrayElement(blocks, e.oldIndex, e.newIndex)
    await nextTick()
    emit('reorder')
  },
})

const ICONS: Record<Block['type'], string> = {
  link: 'i-lucide-link',
  social: 'i-lucide-at-sign',
  whatsapp: 'i-simple-icons-whatsapp',
  email: 'i-lucide-mail',
  text: 'i-lucide-type',
  image: 'i-lucide-image',
  map: 'i-lucide-map-pin',
  gameid: 'i-lucide-gamepad-2',
  games: 'i-lucide-joystick',
  badges: 'i-lucide-trophy',
  embed: 'i-lucide-tv',
  pix: 'i-simple-icons-pix',
  services: 'i-lucide-tags',
}

function blockTitle(b: Block): string {
  switch (b.type) {
    case 'link': return b.config.label || 'Link'
    case 'social': return networkLabel(b.config.network) || 'Rede social'
    case 'whatsapp': return b.config.label || 'WhatsApp'
    case 'email': return b.config.label || 'E-mail'
    case 'text': return b.config.content || 'Texto'
    case 'image': return b.config.alt || 'Imagem'
    case 'map': return b.config.label || 'Mapa'
    case 'gameid': return PLATFORMS[b.config.platform]?.label ?? 'ID de jogo'
    case 'games': return b.config.title || 'Jogos'
    case 'badges': return b.config.title || 'Conquistas'
    case 'embed': return b.config.label || EMBED_PROVIDERS[b.config.provider]?.label || 'Stream'
    case 'pix': return b.config.label || 'Pix'
    case 'services': return b.config.title || 'Serviços'
  }
}

function blockSubtitle(b: Block): string {
  switch (b.type) {
    case 'link': return b.config.url
    case 'social': return b.config.url
    case 'whatsapp': return b.config.phone
    case 'email': return b.config.email
    case 'text': return 'Texto'
    case 'image': return b.config.url
    case 'map': return b.config.address
    case 'gameid': return b.config.handle
    case 'games': return b.config.items.map((g) => g.name).join(', ')
    case 'badges': return b.config.items.map((x) => x.title).join(', ')
    case 'embed': return b.config.value
    case 'pix': return `Para ${b.config.name}`
    case 'services': return b.config.items.map((x) => x.name).join(', ')
  }
}

function menuItems(block: Block): DropdownMenuItem[][] {
  return [
    [
      {
        label: 'Editar',
        icon: 'i-lucide-pencil',
        onSelect: () => emit('edit', block),
      },
      {
        label: 'Duplicar',
        icon: 'i-lucide-copy',
        onSelect: () => emit('duplicate', block),
      },
    ],
    [
      {
        label: 'Excluir',
        icon: 'i-lucide-trash-2',
        class: 'text-red-500 dark:text-red-400',
        onSelect: () => emit('remove', block),
      },
    ],
  ]
}
</script>

<template>
  <div>
    <div
      v-if="blocks.length === 0"
      class="flex flex-col items-center gap-3 rounded-lg border border-dashed border-gray-300 p-8 text-center dark:border-gray-700"
    >
      <div
        class="flex size-11 items-center justify-center rounded-xl bg-primary-50 text-primary-500 dark:bg-primary-950/60 dark:text-primary-300"
      >
        <UIcon name="i-lucide-blocks" class="size-6" />
      </div>
      <p class="text-sm text-gray-500 dark:text-gray-400">
        {{ editor.assisted ? 'Esta' : 'Sua' }} página ainda não tem blocos.<br />
        Comece adicionando um link, rede social ou WhatsApp.
      </p>
      <UButton size="sm" icon="i-lucide-plus" variant="subtle" @click="emit('add')">
        Adicionar primeiro bloco
      </UButton>
    </div>

    <div ref="listEl" class="space-y-2 overflow-hidden">
      <div
        v-for="block in blocks"
        :key="block.id"
        class="flex items-center gap-2 rounded-lg border border-gray-200 bg-white p-3 transition-colors hover:border-gray-300 dark:border-gray-800 dark:bg-gray-900 dark:hover:border-gray-700"
        :class="{ 'opacity-50': !block.is_active }"
      >
        <!-- Drag handle (touch-none: evita conflito entre arrastar e rolar) -->
        <button
          type="button"
          class="drag-handle shrink-0 cursor-grab touch-none text-gray-500 hover:text-gray-600 active:cursor-grabbing dark:hover:text-gray-300"
          aria-label="Arrastar para reordenar"
        >
          <UIcon name="i-lucide-grip-vertical" class="size-5" />
        </button>

        <!-- Tipo -->
        <div
          class="flex size-8 shrink-0 items-center justify-center rounded-md bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300"
        >
          <UIcon :name="ICONS[block.type]" class="size-4" />
        </div>

        <!-- Título / subtítulo -->
        <div class="min-w-0 flex-1">
          <p class="truncate text-sm font-medium">{{ blockTitle(block) }}</p>
          <p class="truncate text-xs text-gray-500 dark:text-gray-400">
            {{ blockSubtitle(block) }}
          </p>
        </div>

        <!-- Toggle ativo -->
        <USwitch
          :model-value="block.is_active"
          size="sm"
          aria-label="Ativo"
          @update:model-value="emit('toggle', block)"
        />

        <!-- Desktop: botões individuais -->
        <div class="hidden items-center gap-1 sm:flex">
          <UButton
            icon="i-lucide-pencil"
            size="sm"
            variant="ghost"
            color="neutral"
            aria-label="Editar bloco"
            @click="emit('edit', block)"
          />
          <UButton
            icon="i-lucide-copy"
            size="sm"
            variant="ghost"
            color="neutral"
            aria-label="Duplicar bloco"
            @click="emit('duplicate', block)"
          />
          <UButton
            icon="i-lucide-trash-2"
            size="sm"
            variant="ghost"
            color="error"
            aria-label="Excluir bloco"
            @click="emit('remove', block)"
          />
        </div>

        <!-- Mobile: menu de ações compacto -->
        <UDropdownMenu :items="menuItems(block)" class="sm:hidden">
          <UButton
            icon="i-lucide-ellipsis-vertical"
            size="sm"
            variant="ghost"
            color="neutral"
            aria-label="Ações do bloco"
          />
        </UDropdownMenu>
      </div>
    </div>
  </div>
</template>
