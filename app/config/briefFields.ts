import type { BriefState, BriefStepId } from '~/types/brief'

/**
 * Client Brief field catalog — structural (which field, what input type, which
 * locale key holds its label/placeholder/options) ported from orpheus-mocks'
 * step definitions. The actual label text lives in locales/es.json `brief.steps.*`
 * (already written — see app/types/locale.ts), not here.
 */
export interface BriefFieldConfig {
  id: keyof BriefState
  type: 'text' | 'email' | 'tel' | 'textarea' | 'pills-single' | 'pills-multi'
  labelKey: string
  placeholderKey?: string
  optionsKey?: string
  required?: boolean
  /** Renders at half width next to the following/preceding half field — the
   * mock's "fila" two-up layout. */
  half?: boolean
}

export const BRIEF_STEP_FIELDS: Record<BriefStepId, BriefFieldConfig[]> = {
  contact: [
    {
      id: 'nombre',
      type: 'text',
      labelKey: 'brief.steps.contact.fields.name',
      required: true,
      half: true,
    },
    { id: 'puesto', type: 'text', labelKey: 'brief.steps.contact.fields.role', half: true },
    {
      id: 'empresa',
      type: 'text',
      labelKey: 'brief.steps.contact.fields.company',
      required: true,
      half: true,
    },
    { id: 'ciudad', type: 'text', labelKey: 'brief.steps.contact.fields.city', half: true },
    { id: 'correo', type: 'email', labelKey: 'brief.steps.contact.fields.email', half: true },
    { id: 'whatsapp', type: 'tel', labelKey: 'brief.steps.contact.fields.whatsapp', half: true },
    {
      id: 'web',
      type: 'text',
      labelKey: 'brief.steps.contact.fields.website',
      placeholderKey: 'brief.steps.contact.fields.websitePlaceholder',
    },
  ],
  business: [
    { id: 'giro', type: 'text', labelKey: 'brief.steps.business.fields.industry', half: true },
    {
      id: 'anios',
      type: 'text',
      labelKey: 'brief.steps.business.fields.yearsOperating',
      half: true,
    },
    {
      id: 'equipo',
      type: 'pills-single',
      labelKey: 'brief.steps.business.fields.teamSize',
      optionsKey: 'brief.steps.business.fields.teamSizeOptions',
    },
    {
      id: 'ticket',
      type: 'text',
      labelKey: 'brief.steps.business.fields.averageTicket',
      placeholderKey: 'brief.steps.business.fields.averageTicketPlaceholder',
    },
    { id: 'productos', type: 'textarea', labelKey: 'brief.steps.business.fields.mainProducts' },
    { id: 'cliente_ideal', type: 'textarea', labelKey: 'brief.steps.business.fields.idealClient' },
  ],
  situation: [
    { id: 'motivo', type: 'textarea', labelKey: 'brief.steps.situation.fields.reason' },
    {
      id: 'canales',
      type: 'pills-multi',
      labelKey: 'brief.steps.situation.fields.channels',
      optionsKey: 'brief.steps.situation.fields.channelOptions',
    },
    {
      id: 'herramientas',
      type: 'text',
      labelKey: 'brief.steps.situation.fields.tools',
      placeholderKey: 'brief.steps.situation.fields.toolsPlaceholder',
    },
  ],
  needs: [
    {
      id: 'servicios',
      type: 'pills-multi',
      labelKey: 'brief.steps.needs.fields.services',
      optionsKey: 'brief.steps.needs.fields.serviceOptions',
    },
    { id: 'problema', type: 'textarea', labelKey: 'brief.steps.needs.fields.problem' },
    { id: 'intentado', type: 'textarea', labelKey: 'brief.steps.needs.fields.attempted' },
  ],
  goals: [
    { id: 'obj_3m', type: 'text', labelKey: 'brief.steps.goals.fields.goal3m', half: true },
    { id: 'obj_12m', type: 'text', labelKey: 'brief.steps.goals.fields.goal12m', half: true },
    {
      id: 'exito',
      type: 'text',
      labelKey: 'brief.steps.goals.fields.successMetric',
      placeholderKey: 'brief.steps.goals.fields.successMetricPlaceholder',
    },
  ],
  investment: [
    {
      id: 'inversion',
      type: 'pills-single',
      labelKey: 'brief.steps.investment.fields.investmentRange',
      optionsKey: 'brief.steps.investment.fields.investmentOptions',
    },
    {
      id: 'arranque',
      type: 'text',
      labelKey: 'brief.steps.investment.fields.startDate',
      half: true,
    },
    {
      id: 'decision',
      type: 'text',
      labelKey: 'brief.steps.investment.fields.decisionMaker',
      half: true,
    },
  ],
}

export const BRIEF_STEP_ORDER: BriefStepId[] = [
  'contact',
  'business',
  'situation',
  'needs',
  'goals',
  'investment',
]
