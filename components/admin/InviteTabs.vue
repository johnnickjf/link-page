<script setup lang="ts">
// Topo comum das telas de /admin/convites (título e assuntos).
const route = useRoute()

const items = computed(() => {
  const path = route.path.replace(/\/$/, '')
  return [
    { label: 'Escrever', to: '/admin/convites', active: path === '/admin/convites' },
    { label: 'Modelos', to: '/admin/convites/modelos', active: path.startsWith('/admin/convites/modelos') },
    { label: 'Enviados', to: '/admin/convites/enviados', active: path.startsWith('/admin/convites/enviados') },
  ]
})
</script>

<template>
  <div>
    <AdminHeader
      title="Convites a parceiros"
      description="E-mails que você escreve para chamar alguém a usar, divulgar ou ser embaixador do LinkLand."
    >
      <template v-if="$slots.actions" #actions><slot name="actions" /></template>
    </AdminHeader>
    <AdminTabs class="mt-5" label="Partes dos convites" :items="items" />
  </div>
</template>
