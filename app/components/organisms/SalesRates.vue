<script setup lang="ts">
/** The price list, read-only, straight from `app/config/tarifas.ts` (portal mock,
 * `panelTarifas`). */
import { serviceLines } from '~/config/brand'
import { TARIFAS } from '~/config/tarifas'
import { mxn, rango } from '~/utils/salesFormat'

const { t } = useLocale()
const tv = (key: string, params?: Record<string, string | number>) =>
  t(`workspace.ventas.tarifas.${key}`, params) as string
</script>

<template>
  <div class="v-panel">
    <p class="suave">{{ tv('description', { version: TARIFAS.version }) }}</p>

    <BaseCard>
      <span class="label suave">{{ tv('servicesLabel') }}</span>
      <h2 class="v-titulo">{{ tv('servicesTitle') }}</h2>
      <div class="tabla-wrap">
        <table class="v-tabla">
          <thead>
            <tr>
              <th>{{ tv('colCode') }}</th>
              <th>{{ tv('colService') }}</th>
              <th>{{ tv('colIncludes') }}</th>
              <th class="num">{{ tv('colPrice') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="service in TARIFAS.servicios"
              :key="service.cod"
            >
              <td><CatalogPill :code="service.cod" /></td>
              <td>
                <b>{{ service.nombre }}</b>
              </td>
              <td>
                {{ service.incluye }}
                <ul
                  v-if="'modalidades' in service && service.modalidades"
                  class="modalidades"
                >
                  <li
                    v-for="mode in service.modalidades"
                    :key="mode.cod"
                  >
                    <b>{{ mode.nombre }}</b> · {{ mxn(mode.precio) }}
                    <span
                      v-if="mode.nota"
                      class="suave chico"
                      >{{ mode.nota }}</span
                    >
                  </li>
                </ul>
              </td>
              <td class="num precio-col">
                {{ rango(service.min, service.max) }}
                <small v-if="'estimado' in service && service.estimado">{{ tv('estimado') }}</small>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p class="suave chico">{{ TARIFAS.notaOIA }}</p>
      <p class="suave chico">{{ TARIFAS.notaServicios }}</p>
    </BaseCard>

    <div>
      <span class="label suave">{{ tv('membershipsLabel') }}</span>
      <h2 class="v-titulo mem-titulo">{{ tv('membershipsTitle') }}</h2>
      <div class="cards">
        <BaseCard
          v-for="plan in TARIFAS.membresias"
          :key="plan.cod"
          class="mem"
          :style="{ '--c': serviceLines[plan.linea] }"
        >
          <div class="t-head">
            <CatalogPill :code="plan.cod" />
            <span class="precio"
              >{{ mxn(plan.precio) }}<small> {{ tv('perMonth') }}</small></span
            >
          </div>
          <h3 class="v-titulo">{{ plan.nombre }}</h3>
          <p class="suave">{{ plan.resumen }}</p>
          <details>
            <summary>{{ tv('details') }}</summary>
            <span class="label suave">{{ tv('includes') }}</span>
            <ul>
              <li
                v-for="line in plan.incluye"
                :key="line"
              >
                {{ line }}
              </li>
            </ul>
            <span class="label suave">{{ tv('excludes') }}</span>
            <ul class="no">
              <li
                v-for="line in plan.no"
                :key="line"
              >
                {{ line }}
              </li>
            </ul>
            <p
              v-if="'nota' in plan && plan.nota"
              class="suave chico"
            >
              {{ plan.nota }}
            </p>
          </details>
        </BaseCard>
      </div>
      <p class="suave chico nota-mem">{{ TARIFAS.notaMembresias }}</p>
    </div>

    <BaseCard>
      <span class="label suave">{{ tv('conditionsLabel') }}</span>
      <div class="v-cond">
        <div
          v-for="[title, body] in TARIFAS.condiciones"
          :key="title"
        >
          <b>{{ title }}</b>
          <p>{{ body }}</p>
        </div>
      </div>
    </BaseCard>
  </div>
</template>

<style scoped>
.precio-col {
  white-space: nowrap;
}
.precio-col small {
  display: block;
  color: var(--ws-gray);
}
.modalidades {
  list-style: none;
  padding: 0;
  margin: 8px 0 0;
}
.modalidades .suave {
  display: block;
}
.mem-titulo {
  margin: 4px 0 12px;
}
.mem {
  border-top: 6px solid var(--c);
  display: grid;
  gap: 10px;
  align-content: start;
}
.precio {
  font: 400 34px/1 var(--font-logo);
}
.precio small {
  font: 500 13px var(--font-primary);
  color: var(--ws-gray);
}
details summary {
  cursor: pointer;
  font-weight: 600;
  font-size: 13.5px;
}
details .label {
  margin-top: 10px;
}
ul {
  margin: 6px 0 4px;
  padding-left: 18px;
  font-size: 13.5px;
  display: grid;
  gap: 3px;
}
ul.no li {
  color: var(--ws-gray);
}
.nota-mem {
  margin-top: 10px;
}
</style>
