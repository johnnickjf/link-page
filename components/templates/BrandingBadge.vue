<template>
  <a
    href="/"
    class="mt-12 flex flex-col items-center gap-1.5 text-center text-xs opacity-90 transition-opacity hover:opacity-100"
    style="color: var(--lp-text)"
    aria-label="Criado com LinkLand — crie sua conta gratuitamente"
  >
    <div class="flex items-center gap-1.5">
      <span aria-hidden="true">Criado por</span>
      <!-- Ícone oficial do app (o L sobre o fundo #261254), como está no arquivo da
           marca. Leva o próprio fundo, então funciona em qualquer cor ou imagem que
           o dono escolher para a página; o wordmark não cabe aqui (mínimo de 96 px). -->
      <img
        src="/favicon.svg"
        alt=""
        width="14"
        height="14"
        class="size-3.5 shrink-0"
        aria-hidden="true"
      >
      <span class="font-semibold" aria-hidden="true">LinkLand</span>
    </div>
    <span class="text-[11px]" style="color: var(--lp-badge-accent, var(--lp-accent))" aria-hidden="true">
      Crie sua conta gratuitamente →
    </span>
  </a>
</template>
