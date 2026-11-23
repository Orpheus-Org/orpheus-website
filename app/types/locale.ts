import { z } from 'zod'

/**
 * Locale Messages Schema
 *
 * Defines the structure every `locales/*.json` file must conform to. Pattern follows
 * Holy-Fun-Yeah/hfy-website's established approach (Zod schema + per-locale JSON +
 * a `useLocale()` composable wrapper), adapted to this repo's i18n engine
 * (`nuxt-i18n-micro` — see nuxt.config.ts) and scoped to Orpheus's actual sections
 * rather than copied verbatim from that project's schema.
 *
 * Grows incrementally: add a namespace here only once the component that needs it is
 * actually being built (see the landing-page task list) — don't pre-guess copy for
 * sections not yet built. `common`, `nav`, `footer`, and `brief` are populated now
 * (content pulled directly from the orpheus-mocks source); `hero`, `enfoque`, `casos`,
 * `equipo`, `servicios`, `metodologia` get added as those components are built.
 *
 * Note: the brand's two slogans ("Rooted in creativity..." / "Build today...") are
 * NOT translatable content — the brand manual requires them always in English,
 * verbatim ("Siempre en inglés, con la redacción exacta"). They live in
 * `brandConfig.tagline` (app/config/brand.ts), not in locale files.
 *
 * Benefits of the schema (same as hfy-website's rationale):
 * - Compile-time TypeScript checking via `LocaleMessages`
 * - Runtime validation (see tests/locale.test.ts) catches missing/mistyped keys
 * - Every locale file is guaranteed to carry the same keys
 */
export const localeSchema = z.object({
  common: z.object({
    loading: z.string(),
    error: z.string(),
    readMore: z.string(),
  }),

  nav: z.object({
    nosotros: z.string(),
    servicios: z.string(),
    portafolio: z.string(),
    metodologia: z.string(),
    contacto: z.string(),
    accesoClientes: z.string(),
    agendaDiagnostico: z.string(),
  }),

  footer: z.object({
    correoLabel: z.string(),
    whatsappLabel: z.string(),
    instagramLabel: z.string(),
    baseLabel: z.string(),
    baseValue: z.string(),
    volverArriba: z.string(),
    // orpheus-mocks' own convention for content not finalized yet (README: "marcados
    // POR DEFINIR") — reused here rather than inventing placeholder copy.
    placeholder: z.string(),
  }),

  // Siguiente paso — the static CTA in #contacto (the Client Brief trigger). The
  // footer itself (.pie) is `footer` above; this is just the cta-final block.
  contacto: z.object({
    eyebrow: z.string(),
    cta: z.string(),
    nota: z.string(),
  }),

  // Human-readable service line names — the 6 colored slugs/hex values live in
  // app/config/brand.ts `serviceLines`; display text lives here. Order matches the
  // slugs, not necessarily the display order any one section uses them in (see
  // `hero.ledger.lineasOrder` for the mock's specific pill ordering).
  services: z.object({
    lines: z.object({
      estrategia: z.string(),
      contenido: z.string(),
      ia: z.string(),
      desarrollo: z.string(),
      marca: z.string(),
      automatizacion: z.string(),
    }),
  }),

  // Enfoque y metodología — content pulled directly from orpheus-mocks/.../index.html's
  // #enfoque section.
  enfoque: z.object({
    senal: z.object({
      label: z.string(),
      nota: z.string(),
    }),
    headline: z.string(),
    modos: z.object({
      estrategico: z.object({
        titlePlain: z.string(),
        titleAccent: z.string(),
        body: z.string(),
      }),
      ejecucion: z.object({
        title: z.string(),
        body: z.string(),
      }),
    }),
    ruta: z.array(
      z.object({
        num: z.string(),
        title: z.string(),
        body: z.string(),
        dato: z.string(),
      })
    ),
    cita: z.object({
      lead: z.string(),
      accent: z.string(),
    }),
  }),

  // Capacidades y colaboradores — content pulled directly from
  // orpheus-mocks/.../index.html's #equipo section.
  equipo: z.object({
    senal: z.object({
      label: z.string(),
      nota: z.string(),
    }),
    headline: z.string(),
    personas: z.array(
      z.object({
        variant: z.enum(['meet', 'nombre']),
        accentLine: z
          .enum(['estrategia', 'contenido', 'ia', 'desarrollo', 'marca', 'automatizacion'])
          .optional(),
        headlineLine1: z.string().optional(),
        headlineLine2: z.string().optional(),
        wordmark: z.string().optional(),
        sticker: z.string(),
        stickerLine: z.enum([
          'estrategia',
          'contenido',
          'ia',
          'desarrollo',
          'marca',
          'automatizacion',
        ]),
        propsLabel: z.string().optional(),
        note: z.string(),
        photoPending: z.string(),
        role: z.string(),
        name: z.string(),
        bio: z.string(),
        bioPending: z.string().optional(),
        tags: z.array(
          z.object({
            n: z.number(),
            label: z.string(),
            line: z.enum([
              'estrategia',
              'contenido',
              'ia',
              'desarrollo',
              'marca',
              'automatizacion',
            ]),
          })
        ),
      })
    ),
    herramientas: z.object({
      label: z.string(),
      value: z.string(),
    }),
  }),

  // Servicios y contacto (tab folder + pricing) — content pulled directly from
  // orpheus-mocks/.../index.html's #servicios section.
  servicios: z.object({
    senal: z.object({
      label: z.string(),
    }),
    headline: z.string(),
    tabs: z.array(
      z.object({
        line: z.enum(['estrategia', 'contenido', 'ia', 'desarrollo', 'marca', 'automatizacion']),
        n: z.number(),
        shortLabel: z.string(),
        panelLabel: z.string(),
        title: z.string(),
        description: z.string(),
        items: z.array(
          z.object({
            label: z.string(),
            dato: z.string(),
          })
        ),
      })
    ),
    pricing: z.object({
      principal: z.object({
        eyebrow: z.string(),
        title: z.string(),
        items: z.array(z.string()),
        pricingLabel: z.string(),
        pricingPending: z.string(),
      }),
      proyecto: z.object({
        eyebrow: z.string(),
        title: z.string(),
        items: z.array(z.string()),
        pricingLabel: z.string(),
        pricingPending: z.string(),
      }),
    }),
  }),

  // Casos de estudio — content pulled directly from orpheus-mocks/.../index.html's
  // #casos section (the 4 líneas: estrategia/marketing/ia/desarrollo).
  casos: z.object({
    senal: z.object({ label: z.string() }),
    headline: z.string(),
    caption: z.string(),
    indice: z.array(
      z.object({
        n: z.number(),
        line: z.enum(['estrategia', 'contenido', 'ia', 'desarrollo', 'marca', 'automatizacion']),
        label: z.string(),
        sublabel: z.string(),
        href: z.string(),
      })
    ),
    estrategia: z.object({
      label: z.string(),
      title: z.string(),
      caption: z.string(),
      casos: z.array(
        z.object({
          id: z.string(),
          dark: z.boolean().optional(),
          clientName: z.string(),
          labelMeta: z.string(),
          tags: z.array(
            z.object({
              n: z.number(),
              label: z.string(),
              line: z.enum([
                'estrategia',
                'contenido',
                'ia',
                'desarrollo',
                'marca',
                'automatizacion',
              ]),
            })
          ),
          lead: z.string(),
          reto: z.string(),
          solucion: z.string(),
          resultadoPending: z.string(),
          photos: z.array(z.string()),
        })
      ),
    }),
    marketing: z.object({
      label: z.string(),
      title: z.string(),
      caption: z.string(),
      disciplinas: z.array(
        z.object({
          n: z.string(),
          title: z.string(),
          pending: z.string().optional(),
        })
      ),
      showcase: z.object({
        label: z.string(),
        title: z.string(),
        filtros: z.object({
          todo: z.string(),
          propia: z.string(),
          direccion: z.string(),
          externa: z.string(),
        }),
        tipos: z.array(
          z.object({
            tipo: z.enum(['propia', 'direccion', 'externa']),
            label: z.string(),
            desc: z.string(),
          })
        ),
        frames: z.array(
          z.object({
            tipo: z.enum(['propia', 'direccion', 'externa']),
            caption: z.string(),
          })
        ),
      }),
    }),
    ia: z.object({
      label: z.string(),
      title: z.string(),
      caption: z.string(),
      proyectos: z.array(
        z.object({
          id: z.string(),
          wide: z.boolean().optional(),
          tagString: z.string(),
          indexCode: z.string(),
          name: z.string(),
          leadPending: z.string(),
          stack: z.string().optional(),
          stackPending: z.string(),
          resultadoPending: z.string(),
        })
      ),
    }),
    desarrollo: z.object({
      label: z.string(),
      title: z.string(),
      caption: z.string(),
      grupos: z.array(
        z.object({
          title: z.string(),
          proyectos: z.array(
            z.object({
              id: z.string(),
              tray: z.boolean().optional(),
              kindLabel: z.string(),
              tagString: z.string().optional(),
              indexCode: z.string().optional(),
              name: z.string(),
              leadPending: z.string(),
              lead: z.string().optional(),
              stack: z.string().optional(),
              stackPending: z.string(),
              resultadoPending: z.string(),
            })
          ),
        })
      ),
    }),
  }),

  // Portada / hero — content pulled directly from orpheus-mocks/.../index.html's
  // #portada section. The English slogan itself ("Rooted in creativity...") is NOT
  // here — it's brandConfig.tagline (see note below) — only the Spanish copy around it.
  hero: z.object({
    meta: z.object({
      portfolioLabel: z.string(),
      locationLabel: z.string(),
    }),
    deckSide: z.object({
      projectLabel: z.string(),
      projectsLabel: z.string(),
    }),
    ledger: z.object({
      estudio: z.object({
        title: z.string(),
        members: z.array(z.string()),
        placeholderRole: z.string(),
        operatingSince: z.string(),
      }),
      clientes: z.object({
        title: z.string(),
        names: z.array(z.string()),
      }),
      lineas: z.object({
        title: z.string(),
      }),
    }),
    posicion: z.object({
      lead: z.string(),
      paragraph1: z.string(),
      paragraph2: z.string(),
      cta: z.string(),
    }),
    transicion: z.object({
      pre: z.string(),
      postLabel: z.string(),
      postHeadlineLine1: z.string(),
      postHeadlineLine2: z.string(),
    }),
  }),

  // Client Brief — the landing page's contact form. Full 6-step wizard, content taken
  // directly from orpheus-mocks/.../index.html's PASOS array (exact field labels/help
  // text), not paraphrased.
  brief: z.object({
    eyebrow: z.string(),
    title: z.string(),
    intro: z.string(),
    help: z.string(),
    start: z.string(),
    back: z.string(),
    previous: z.string(),
    next: z.string(),
    submit: z.string(),
    requiredError: z.string(),
    emailError: z.string(),
    correoOWhatsapp: z.string(),
    steps: z.object({
      contact: z.object({
        title: z.string(),
        help: z.string(),
        fields: z.object({
          name: z.string(),
          role: z.string(),
          company: z.string(),
          city: z.string(),
          email: z.string(),
          whatsapp: z.string(),
          website: z.string(),
          websitePlaceholder: z.string(),
        }),
      }),
      business: z.object({
        title: z.string(),
        help: z.string(),
        fields: z.object({
          industry: z.string(),
          yearsOperating: z.string(),
          teamSize: z.string(),
          teamSizeOptions: z.array(z.string()),
          averageTicket: z.string(),
          averageTicketPlaceholder: z.string(),
          mainProducts: z.string(),
          idealClient: z.string(),
        }),
      }),
      situation: z.object({
        title: z.string(),
        help: z.string(),
        fields: z.object({
          reason: z.string(),
          channels: z.string(),
          channelOptions: z.array(z.string()),
          tools: z.string(),
          toolsPlaceholder: z.string(),
        }),
      }),
      needs: z.object({
        title: z.string(),
        help: z.string(),
        fields: z.object({
          services: z.string(),
          serviceOptions: z.array(z.string()),
          problem: z.string(),
          attempted: z.string(),
        }),
      }),
      goals: z.object({
        title: z.string(),
        help: z.string(),
        fields: z.object({
          goal3m: z.string(),
          goal12m: z.string(),
          successMetric: z.string(),
          successMetricPlaceholder: z.string(),
        }),
      }),
      investment: z.object({
        title: z.string(),
        help: z.string(),
        fields: z.object({
          investmentRange: z.string(),
          investmentOptions: z.array(z.string()),
          startDate: z.string(),
          decisionMaker: z.string(),
        }),
      }),
    }),
    schedule: z.object({
      title: z.string(),
      help: z.string(),
      thanks: z.string(),
      diaLabel: z.string(),
      horaLabel: z.string(),
      backToReview: z.string(),
      gcalCta: z.string(),
      gcalCtaAgain: z.string(),
      agendaPrompt: z.string(),
      agendaLinkText: z.string(),
    }),
    thanks: z.object({
      eyebrow: z.string(),
      defaultName: z.string(),
      body: z.string(),
      dateClause: z.string(),
      closeCta: z.string(),
    }),
  }),

  // Platform login/activation — content pulled from orpheus-mocks' portal.html
  // `.acceso` screen (renderAcceso), minus the prototype-only "la contraseña no
  // se valida" note, which describes mock behavior, not the real app.
  acceso: z.object({
    arte: z.object({
      headlineLine1: z.string(),
      headlineLine2: z.string(),
      body: z.string(),
    }),
    login: z.object({
      eyebrow: z.string(),
      title: z.string(),
      correoLabel: z.string(),
      correoPlaceholder: z.string(),
      passwordLabel: z.string(),
      submit: z.string(),
      invitationLink: z.string(),
      invalidCredentials: z.string(),
    }),
    activar: z.object({
      eyebrow: z.string(),
      title: z.string(),
      body: z.string(),
      password1Label: z.string(),
      password1Placeholder: z.string(),
      password2Label: z.string(),
      submit: z.string(),
      haveAccountLink: z.string(),
    }),
    errors: z.object({
      emailInvalid: z.string(),
      passwordTooShort: z.string(),
      passwordMismatch: z.string(),
    }),
  }),
})

/** TypeScript type derived from the Zod schema — matches every `locales/*.json` shape. */
export type LocaleMessages = z.infer<typeof localeSchema>

/** Supported locale codes. Widen this (and add a `locales/<code>.json`) to go multilingual. */
export type LocaleCode = 'es'

/** Locale metadata (matches nuxt.config.ts `i18n.locales`). */
export interface LocaleInfo {
  code: LocaleCode
  iso: string
  name: string
}

export const SUPPORTED_LOCALES: LocaleInfo[] = [{ code: 'es', iso: 'es-MX', name: 'Español' }]

/**
 * Validate a locale JSON file against the schema.
 * @throws if validation fails — see tests/locale.test.ts for where this runs.
 */
export function validateLocale(data: unknown, locale: string): LocaleMessages {
  const result = localeSchema.safeParse(data)
  if (!result.success) {
    const issues = result.error.issues
      .map((i) => `  - ${i.path.join('.')}: ${i.message}`)
      .join('\n')
    throw new Error(`Locale validation failed for "${locale}":\n${issues}`)
  }
  return result.data
}

/** Check if a locale code is supported. */
export function isValidLocale(code: string): code is LocaleCode {
  return SUPPORTED_LOCALES.some((l) => l.code === code)
}
