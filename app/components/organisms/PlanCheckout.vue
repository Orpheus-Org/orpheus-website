<script
  setup
  lang="ts"
>
/**
 * PlanCheckout - the /planes "contratar" dialog, ported from the approved artifact:
 * 1 · Tus datos → 2 · Ventanilla de cobro → 3 · Invitación.
 *
 * Nothing here touches card data. Two pieces are still POR DEFINIR and come from
 * runtime config, so wiring them later needs no code change:
 * - `planesPagoUrl`: the payment gateway (Stripe Checkout link, etc.). Until it's
 *   set, "Pago en línea" is shown but disabled and SPEI is the only method.
 * - `planesWebhookUrl`: Make webhook that receives `plan.contratado` and sends the
 *   portal invitation. Until it's set, the request isn't sent anywhere and the
 *   final screen says the team will get in touch.
 */
import { brandConfig, serviceLines } from '~/config/brand'
import { mxn, TARIFAS } from '~/config/tarifas'
import { TERMINOS_VERSION } from '~/config/terminos'

const blanco = brandConfig.light.neutral
const lima = serviceLines.ia

const props = defineProps<{ cod: string | null }>()
const emit = defineEmits<{ close: [] }>()

const { t } = useLocale()
const config = useRuntimeConfig()
const pagoUrl = computed(() => config.public.planesPagoUrl as string)
const webhookUrl = computed(() => config.public.planesWebhookUrl as string)

const papelBg = brandConfig.light.background
const papelBase = brandConfig.light.base

const IVA = 0.16

interface Plan {
  cod: string
  tipo: 'membresia' | 'servicio'
  nombre: string
  resumen: string
  precio: number
  max?: number
  linea: keyof typeof serviceLines
  incluye: string[]
  no: string[]
}

/** Services exclude the same four conditions everywhere (artifact's `srvNo`). */
const srvNo = TARIFAS.condiciones
  .filter(([titulo]) =>
    ['Herramientas externas', 'Producción externa', 'Consumo de IA', 'Cambios de alcance'].includes(
      titulo
    )
  )
  .map(([titulo, desc]) =>
    titulo === 'Consumo de IA'
      ? `${titulo}: lo que exceda el límite de 100 créditos o tokens se cotiza aparte.`
      : `${titulo}: ${desc}`
  )

function listaDesde(texto: string) {
  return texto
    .split(/,\s*|\s+y\s+/)
    .filter(Boolean)
    .map((x) => x.charAt(0).toUpperCase() + x.slice(1))
}

const planes: Record<string, Plan> = {}
TARIFAS.membresias.forEach((m) => {
  planes[m.cod] = {
    cod: m.cod,
    tipo: 'membresia',
    nombre: m.nombre,
    resumen: m.resumen,
    precio: m.precio,
    linea: m.linea,
    incluye: m.incluye,
    no: m.no,
  }
})
TARIFAS.servicios.forEach((s) => {
  planes[s.cod] = {
    cod: s.cod,
    tipo: 'servicio',
    nombre: s.nombre,
    resumen: s.incluye,
    precio: s.min,
    max: s.max,
    linea: s.linea,
    incluye: listaDesde(s.incluye),
    no: srvNo,
  }
})

const plan = computed(() => (props.cod ? (planes[props.cod] ?? null) : null))

const dialogRef = ref<HTMLDialogElement | null>(null)
const paso = ref<1 | 2 | 3>(1)
const error = ref('')

const datos = reactive({
  empresa: '',
  contacto: '',
  correo: '',
  whatsapp: '',
  giro: '',
  ciudad: '',
  objetivo: '',
  factura: false,
  razon: '',
  rfc: '',
  cp: '',
  uso: 'G03 · Gastos en general',
  vendedor: '',
  acepto: false,
})
const metodo = ref<'en-linea' | 'spei'>('spei')
const aceptoTyc = ref(false)
const referencia = ref('')
const vence = ref<Date | null>(null)
const enviado = ref(false)

const subtotal = computed(() =>
  plan.value ? (plan.value.tipo === 'membresia' ? plan.value.precio : plan.value.precio * 0.5) : 0
)
const iva = computed(() => subtotal.value * IVA)
const total = computed(() => subtotal.value + iva.value)
const venceTexto = computed(() =>
  vence.value
    ? new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'long', year: 'numeric' }).format(
        vence.value
      )
    : ''
)

watch(
  () => props.cod,
  (cod) => {
    if (!cod || !plan.value) return
    paso.value = 1
    error.value = ''
    metodo.value = pagoUrl.value ? 'en-linea' : 'spei'
    nextTick(() => dialogRef.value?.showModal())
  }
)

function cerrar() {
  dialogRef.value?.close()
}
function onClose() {
  emit('close')
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const RFC_RE = /^[A-ZÑ&]{3,4}\d{6}[A-Z0-9]{3}$/i

function enviarDatos() {
  if (!datos.empresa.trim() || !datos.contacto.trim()) {
    error.value = t('planes.checkout.errFaltan') as string
    return
  }
  if (!EMAIL_RE.test(datos.correo.trim())) {
    error.value = t('planes.checkout.errCorreo') as string
    return
  }
  if (datos.whatsapp.trim() && datos.whatsapp.replace(/\D/g, '').length < 10) {
    error.value = t('planes.checkout.errWhatsapp') as string
    return
  }
  if (
    datos.factura &&
    (!datos.razon.trim() || !RFC_RE.test(datos.rfc.trim()) || !/^\d{5}$/.test(datos.cp.trim()))
  ) {
    error.value = t('planes.checkout.errFactura') as string
    return
  }
  if (!datos.acepto) {
    error.value = t('planes.checkout.errAcepto') as string
    return
  }
  error.value = ''
  referencia.value = `OS-${plan.value!.cod.replace('-', '')}-${Date.now().toString().slice(-5)}`
  const lim = new Date()
  lim.setDate(lim.getDate() + 7)
  vence.value = lim
  aceptoTyc.value = false
  paso.value = 2
}

async function cobrar() {
  if (!aceptoTyc.value) {
    error.value = t('planes.checkout.errTyc') as string
    return
  }
  error.value = ''
  if (metodo.value === 'en-linea' && pagoUrl.value) {
    window.location.href = pagoUrl.value
    return
  }
  const p = plan.value!
  const registro = {
    evento: 'plan.contratado',
    fecha: new Date().toISOString(),
    plan: { cod: p.cod, tipo: p.tipo, nombre: p.nombre, precio: p.precio },
    cliente: {
      empresa: datos.empresa.trim(),
      contacto: datos.contacto.trim(),
      correo: datos.correo.trim().toLowerCase(),
      whatsapp: datos.whatsapp.trim(),
      giro: datos.giro.trim(),
      ciudad: datos.ciudad.trim(),
      objetivo: datos.objetivo.trim(),
      vendedor: datos.vendedor.trim() || null,
      factura: datos.factura
        ? {
            razon: datos.razon.trim(),
            rfc: datos.rfc.trim().toUpperCase(),
            cp: datos.cp.trim(),
            uso: datos.uso,
          }
        : null,
    },
    terminos: { version: TERMINOS_VERSION, aceptado: new Date().toISOString() },
    pago: {
      metodo: metodo.value,
      referencia: referencia.value,
      vence: vence.value?.toISOString().slice(0, 10),
      subtotal: subtotal.value,
      iva: iva.value,
      total: total.value,
      estado: 'en revisión',
    },
  }
  enviado.value = false
  if (webhookUrl.value) {
    try {
      await fetch(webhookUrl.value, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(registro),
      })
      enviado.value = true
    } catch {
      error.value = t('planes.checkout.errAviso') as string
    }
  }
  paso.value = 3
}
</script>

<template>
  <dialog
    ref="dialogRef"
    class="pl-dlg"
    aria-labelledby="dlg-t"
    @close="onClose"
    @click.self="cerrar"
  >
    <div
      v-if="plan"
      class="pl-dlg-in"
    >
      <button
        type="button"
        class="pl-x"
        :aria-label="t('planes.checkout.cerrar') as string"
        @click="cerrar"
      >
        ×
      </button>
      <ol
        class="pl-steps"
        :aria-label="t('planes.checkout.pasos') as string"
      >
        <li
          v-for="n in [1, 2, 3]"
          :key="n"
          :class="n === paso ? 'on' : n < paso ? 'ok' : ''"
        >
          {{ t(`planes.checkout.paso${n}`) }}
        </li>
      </ol>
      <div class="pl-resumen">
        <span
          ><span class="pl-cod"
            ><span
              class="pn-dot"
              :style="{ '--c': serviceLines[plan.linea] }"
              aria-hidden="true"
            />{{ plan.cod }} ·
            {{
              plan.tipo === 'membresia'
                ? t('planes.checkout.membresia')
                : t('planes.checkout.servicio')
            }}</span
          ><br /><b>{{ plan.nombre }}</b></span
        >
        <span class="dato"
          >{{
            plan.tipo === 'membresia'
              ? `${mxn(plan.precio)} ${t('planes.checkout.alMes')}`
              : `${t('planes.checkout.desde')} ${mxn(plan.precio)}`
          }}
          + IVA</span
        >
      </div>

      <!-- 1 · Tus datos -->
      <form
        v-if="paso === 1"
        class="pl-paso"
        novalidate
        @submit.prevent="enviarDatos"
      >
        <h2
          id="dlg-t"
          class="pl-h"
        >
          {{ t('planes.checkout.paso1') }}
        </h2>
        <p class="caption">{{ t('planes.checkout.datosNota') }}</p>
        <div class="pl-form">
          <label class="campo"
            ><span>{{ t('planes.checkout.empresa') }}</span><input
              v-model="datos.empresa"
              autocomplete="organization"
              required
            /></label
          >
          <label class="campo"
            ><span>{{ t('planes.checkout.contacto') }}</span><input
              v-model="datos.contacto"
              autocomplete="name"
              required
            /></label
          >
          <label class="campo"
            ><span>{{ t('planes.checkout.correo') }}</span><input
              v-model="datos.correo"
              type="email"
              autocomplete="email"
              required
            /></label
          >
          <label class="campo"
            ><span>WhatsApp</span><input
              v-model="datos.whatsapp"
              type="tel"
              autocomplete="tel"
              inputmode="tel"
              :placeholder="t('planes.checkout.diezDigitos') as string"
            /></label
          >
          <label class="campo"
            ><span>{{ t('planes.checkout.giro') }}</span><input
              v-model="datos.giro"
              :placeholder="t('planes.checkout.giroEj') as string"
            /></label
          >
          <label class="campo"
            ><span>{{ t('planes.checkout.ciudad') }}</span><input
              v-model="datos.ciudad"
              autocomplete="address-level2"
            /></label
          >
          <label class="campo ancho"
            ><span
              >{{ t('planes.checkout.objetivo') }}
              <i class="op">{{ t('planes.checkout.opcional') }}</i></span
            ><textarea
              v-model="datos.objetivo"
              rows="2"
            />
          </label>
          <label class="ancho pl-check"
            ><input
              v-model="datos.factura"
              type="checkbox"
            />
            {{ t('planes.checkout.factura') }}</label
          >
          <div
            v-if="datos.factura"
            class="ancho pl-fiscal"
          >
            <label class="campo"
              ><span>{{ t('planes.checkout.razon') }}</span><input v-model="datos.razon" /></label
            >
            <label class="campo"
              ><span>RFC</span><input
                v-model="datos.rfc"
                autocapitalize="characters"
                maxlength="13"
              /></label
            >
            <label class="campo"
              ><span>{{ t('planes.checkout.cp') }}</span><input
                v-model="datos.cp"
                inputmode="numeric"
                maxlength="5"
              /></label
            >
            <label class="campo"
              ><span>{{ t('planes.checkout.uso') }}</span
              ><select v-model="datos.uso">
                <option>G03 · Gastos en general</option>
                <option>I04 · Equipo de cómputo</option>
                <option>S01 · Sin efectos fiscales</option>
              </select></label
            >
          </div>
          <label class="campo ancho"
            ><span
              >{{ t('planes.checkout.vendedor') }}
              <i class="op">{{ t('planes.checkout.opcional') }}</i></span
            ><input
              v-model="datos.vendedor"
              :placeholder="t('planes.checkout.vendedorEj') as string"
            /></label
          >
          <label class="ancho pl-check"
            ><input
              v-model="datos.acepto"
              type="checkbox"
              required
            />
            {{ t('planes.checkout.leiAlcance') }}</label
          >
        </div>
        <p
          class="pl-err"
          role="alert"
        >
          {{ error }}
        </p>
        <div class="pl-acc">
          <button
            class="pill pill--solid"
            type="submit"
          >
            {{ t('planes.checkout.continuar') }}
          </button>
        </div>
      </form>

      <!-- 2 · Ventanilla de cobro -->
      <form
        v-else-if="paso === 2"
        class="pl-paso"
        novalidate
        @submit.prevent="cobrar"
      >
        <h2
          id="dlg-t"
          class="pl-h"
        >
          {{ t('planes.checkout.paso2') }}
        </h2>
        <div class="pl-desglose">
          <div>
            <span
              >{{ plan.nombre }} ·
              {{
                plan.tipo === 'membresia'
                  ? t('planes.checkout.primerMes')
                  : t('planes.checkout.anticipo')
              }}<span class="nota">{{
                plan.tipo === 'membresia'
                  ? t('planes.checkout.renueva')
                  : t('planes.checkout.precioBase', { n: mxn(plan.precio) })
              }}</span></span
            ><span class="dato">{{ mxn(subtotal) }}</span>
          </div>
          <div>
            <span>IVA 16%</span><span class="dato">{{ mxn(iva) }}</span>
          </div>
          <div class="tot">
            <span>{{ t('planes.checkout.totalHoy') }}</span
            ><span class="dato">{{ mxn(total) }}</span>
          </div>
        </div>
        <fieldset class="pl-metodos">
          <legend class="label">{{ t('planes.checkout.formaPago') }}</legend>
          <label :class="{ off: !pagoUrl }"
            ><input
              v-model="metodo"
              type="radio"
              value="en-linea"
              :disabled="!pagoUrl"
            /><span
              ><b>{{ t('planes.checkout.enLinea') }}</b
              ><small>{{
                pagoUrl ? t('planes.checkout.enLineaNota') : t('planes.checkout.enLineaPendiente')
              }}</small></span
            ></label
          >
          <label
            ><input
              v-model="metodo"
              type="radio"
              value="spei"
            /><span
              ><b>{{ t('planes.checkout.spei') }}</b
              ><small>{{ t('planes.checkout.speiNota') }}</small></span
            ></label
          >
        </fieldset>
        <div
          v-if="metodo === 'spei'"
          class="pl-spei"
        >
          <span class="caption">{{ t('planes.checkout.clabe') }}</span>
          <TbdChip :label="t('planes.checkout.clabePendiente') as string" />
          <span class="caption"
            >{{ t('planes.checkout.referencia') }}: <b class="dato">{{ referencia }}</b></span
          >
          <span class="caption">{{ t('planes.checkout.fechaLimite', { fecha: venceTexto }) }}</span>
        </div>
        <details class="pl-alcance">
          <summary>{{ t('planes.checkout.queIncluye', { plan: plan.nombre }) }}</summary>
          <div class="pl-alcance-cols">
            <div>
              <span class="label">{{ t('planes.incluye') }}</span>
              <ul class="pl-li">
                <li
                  v-for="x in plan.incluye"
                  :key="x"
                >
                  <span
                    class="pl-si"
                    aria-hidden="true"
                    >✓</span
                  >{{ x }}
                </li>
              </ul>
            </div>
            <div>
              <span class="label">{{ t('planes.noIncluye') }}</span>
              <ul class="pl-li">
                <li
                  v-for="x in plan.no"
                  :key="x"
                >
                  <span
                    class="pl-no"
                    aria-hidden="true"
                    >×</span
                  >{{ x }}
                </li>
              </ul>
            </div>
          </div>
        </details>
        <div class="pl-tyc-wrap">
          <span class="label">{{ t('planes.terminosTitulo') }}</span>
          <div
            class="pl-tyc"
            tabindex="0"
            role="region"
            :aria-label="t('planes.terminosTitulo') as string"
          >
            <TerminosTexto />
          </div>
          <label class="pl-check"
            ><input
              v-model="aceptoTyc"
              type="checkbox"
            />
            {{ t('planes.checkout.aceptoTyc', { version: TERMINOS_VERSION }) }}
            <b>{{ datos.correo }}</b>.</label
          >
        </div>
        <p
          class="pl-err"
          role="alert"
        >
          {{ error }}
        </p>
        <div class="pl-acc">
          <button
            class="pill"
            type="button"
            @click="paso = 1"
          >
            {{ t('planes.checkout.regresar') }}
          </button>
          <button
            class="pill pill--cta"
            type="submit"
          >
            {{
              metodo === 'spei'
                ? t('planes.checkout.yaTransferi')
                : `${t('planes.checkout.pagar')} ${mxn(total)}`
            }}
          </button>
        </div>
      </form>

      <!-- 3 · Invitación -->
      <div
        v-else
        class="pl-paso pl-listo"
      >
        <span
          class="pl-ok"
          aria-hidden="true"
          >✓</span
        >
        <h2
          id="dlg-t"
          class="pl-h"
        >
          {{ t('planes.checkout.recibimos') }}
        </h2>
        <p>
          {{
            enviado
              ? t('planes.checkout.listoEnviado', { correo: datos.correo })
              : t('planes.checkout.listoSinEnvio', { correo: datos.correo })
          }}
          {{ t('planes.checkout.referencia') }}: <span class="dato">{{ referencia }}</span>.
        </p>
        <p
          v-if="error"
          class="pl-err"
          role="alert"
        >
          {{ error }}
        </p>
        <ul class="pl-sig">
          <li>{{ t('planes.checkout.sig1') }}</li>
          <li>{{ t('planes.checkout.sig2') }}</li>
          <li>{{ t('planes.checkout.sig3') }}</li>
        </ul>
        <div class="pl-acc">
          <NuxtLink
            class="pill pill--solid"
            to="/"
            >{{
              t('planes.checkout.volver')
            }}</NuxtLink
          >
        </div>
      </div>
    </div>
  </dialog>
</template>

<style scoped>
.pl-dlg {
  /* Tailwind's preflight zeroes <dialog>'s UA margin; restore centering. */
  margin: auto;
  width: min(760px, calc(100vw - 24px));
  max-height: calc(100dvh - 24px);
  padding: 0;
  border: 1.5px solid v-bind('papelBase');
  border-radius: 6px;
  background: v-bind('papelBg');
  color: v-bind('papelBase');
}
.pl-dlg::backdrop {
  background: color-mix(in srgb, v-bind('papelBase') 55%, transparent);
}
.pl-dlg-in {
  position: relative;
  padding: clamp(20px, 3vw, 36px);
  display: grid;
  gap: 18px;
}
.pl-x {
  position: absolute;
  top: 10px;
  right: 12px;
  border: 0;
  background: transparent;
  color: inherit;
  font-size: 28px;
  line-height: 1;
  cursor: pointer;
}
.pl-steps {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  font-family: var(--font-secondary);
  font-size: 12px;
}
.pl-steps li {
  border: 1px solid color-mix(in srgb, v-bind('papelBase') 30%, transparent);
  border-radius: 999px;
  padding: 6px 10px;
  opacity: 0.6;
}
.pl-steps li.on {
  background: v-bind('papelBase');
  color: v-bind('papelBg');
  opacity: 1;
}
.pl-steps li.ok {
  opacity: 1;
}
.pl-resumen {
  display: flex;
  justify-content: space-between;
  align-items: end;
  gap: 16px;
  flex-wrap: wrap;
  border-top: 6px solid v-bind('papelBase');
  padding-top: 12px;
}
.pl-resumen b {
  font-family: var(--font-logo);
  font-weight: 400;
  font-size: clamp(22px, 2.4vw, 30px);
  text-transform: uppercase;
}
.pl-cod,
.label {
  font-family: var(--font-headers);
  font-weight: 700;
  font-size: 11px;
  letter-spacing: 0.2em;
  text-transform: uppercase;
}
.pn-dot {
  display: inline-block;
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: var(--c);
  box-shadow: 0 0 0 1.5px currentColor;
  margin-right: 8px;
  vertical-align: -1px;
}
.dato {
  font-family: var(--font-secondary);
}
.pl-paso {
  display: grid;
  gap: 16px;
}
.pl-h {
  font-family: var(--font-logo);
  font-weight: 400;
  font-size: clamp(28px, 3vw, 40px);
  line-height: 0.95;
  text-transform: uppercase;
}
.caption {
  font-size: 14px;
  opacity: 0.8;
}
.pl-form {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
}
.campo {
  display: grid;
  gap: 6px;
}
.campo > span {
  font-family: var(--font-headers);
  font-weight: 700;
  font-size: 11px;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}
.op {
  font-style: normal;
  font-weight: 400;
  letter-spacing: 0;
  text-transform: none;
  opacity: 0.65;
}
.campo input,
.campo textarea,
.campo select {
  font: inherit;
  font-size: 16px;
  padding: 10px 12px;
  border: 1.5px solid v-bind('papelBase');
  border-radius: 4px;
  background: v-bind('blanco');
  color: v-bind('papelBase');
}
.ancho {
  grid-column: 1 / -1;
}
.pl-fiscal {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
}
.pl-check {
  display: flex;
  gap: 10px;
  align-items: flex-start;
  font-size: 15px;
}
.pl-check input {
  margin-top: 4px;
}
.pl-err {
  color: var(--color-brand-accent);
  font-weight: 600;
  min-height: 1em;
  margin: 0;
}
.pl-acc {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
  justify-content: flex-end;
}
.pill {
  display: inline-flex;
  align-items: center;
  border-radius: 999px;
  padding: 11px 20px;
  font-family: var(--font-primary);
  font-weight: 500;
  font-size: 16px;
  line-height: 1;
  text-decoration: none;
  white-space: nowrap;
  border: 1.5px solid currentColor;
  background: transparent;
  color: inherit;
  cursor: pointer;
}
.pill--solid {
  background: v-bind('papelBase');
  border-color: v-bind('papelBase');
  color: v-bind('papelBg');
}
.pill--cta {
  background: var(--color-brand-accent);
  border-color: var(--color-brand-accent);
  color: v-bind('papelBg');
}
.pl-desglose {
  display: grid;
  border-top: 1px solid v-bind('papelBase');
}
.pl-desglose > div {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  padding: 10px 0;
  border-bottom: 1px solid color-mix(in srgb, v-bind('papelBase') 24%, transparent);
}
.pl-desglose .nota {
  display: block;
  font-size: 13px;
  opacity: 0.7;
}
.pl-desglose .tot {
  font-weight: 700;
  font-size: 18px;
}
.pl-metodos {
  border: 0;
  padding: 0;
  margin: 0;
  display: grid;
  gap: 10px;
}
.pl-metodos label {
  display: flex;
  gap: 10px;
  align-items: flex-start;
  border: 1.5px solid v-bind('papelBase');
  border-radius: 6px;
  padding: 12px 14px;
  cursor: pointer;
}
.pl-metodos label.off {
  opacity: 0.55;
  cursor: not-allowed;
}
.pl-metodos small {
  display: block;
  font-size: 13px;
  opacity: 0.75;
}
.pl-spei {
  display: grid;
  gap: 8px;
  justify-items: start;
  padding: 14px;
  background: v-bind('blanco');
  border-radius: 6px;
}
.pl-alcance summary {
  cursor: pointer;
  font-weight: 600;
}
.pl-alcance-cols {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
  margin-top: 12px;
}
.pl-li {
  list-style: none;
  margin: 8px 0 0;
  padding: 0;
  display: grid;
  gap: 6px;
  font-size: 14px;
}
.pl-li li {
  display: grid;
  grid-template-columns: 18px minmax(0, 1fr);
}
.pl-tyc-wrap {
  display: grid;
  gap: 10px;
}
.pl-tyc {
  max-height: 220px;
  overflow: auto;
  border: 1px solid color-mix(in srgb, v-bind('papelBase') 30%, transparent);
  padding: 14px;
  background: v-bind('blanco');
}
.pl-listo {
  justify-items: start;
}
.pl-ok {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: v-bind('lima');
  font-size: 24px;
  font-weight: 700;
}
.pl-sig {
  margin: 0;
  padding-left: 1.2em;
  display: grid;
  gap: 6px;
}
@media (max-width: 560px) {
  .pl-form,
  .pl-fiscal,
  .pl-alcance-cols {
    grid-template-columns: 1fr;
  }
}
</style>
