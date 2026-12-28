import { CURRICULUM, LAB_TOTALS } from '@/lib/site/curriculumData'
import { FOUNDERS, SITE_DESCRIPTION, SITE_NAME, SITE_URL } from '@/lib/site/seo'

/*
 * Structured data (schema.org JSON-LD): tells Google, in its own vocabulary, what ABITA is, who makes it and what
 * the curriculum covers. Invisible on the page. Everything here must stay true to what the site says.
 */

const ORG = {
  '@type': 'Organization',
  '@id': `${SITE_URL}/#org`,
  name: 'AImySchool',
  url: SITE_URL,
  founder: FOUNDERS.map((f) => ({ '@type': 'Person', name: f.name, sameAs: [f.linkedin] })),
}

const AUDIENCE = { '@type': 'PeopleAudience', suggestedMinAge: 9, suggestedMaxAge: 16 }

function Json({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />
}

/** Home: the website, the organisation and the app. */
export function HomeStructuredData() {
  return (
    <Json
      data={{
        '@context': 'https://schema.org',
        '@graph': [
          ORG,
          { '@type': 'WebSite', '@id': `${SITE_URL}/#website`, url: SITE_URL, name: SITE_NAME, publisher: { '@id': `${SITE_URL}/#org` }, inLanguage: 'en' },
          {
            '@type': 'SoftwareApplication',
            name: SITE_NAME,
            url: `${SITE_URL}/dataset-builder`,
            description: SITE_DESCRIPTION,
            applicationCategory: 'EducationalApplication',
            operatingSystem: 'Web browser',
            isAccessibleForFree: true,
            offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
            audience: AUDIENCE,
            publisher: { '@id': `${SITE_URL}/#org` },
          },
        ],
      }}
    />
  )
}

/** Curriculum: the course and its chapters. */
export function CurriculumStructuredData() {
  return (
    <Json
      data={{
        '@context': 'https://schema.org',
        '@type': 'Course',
        name: 'ABITA AI curriculum for kids',
        description: `A hands-on AI curriculum for children aged 9–16: ${LAB_TOTALS.chapters} chapters, ${LAB_TOTALS.guided} guided labs and ${LAB_TOTALS.challenge} challenge labs, from rule-based AI to machine learning to using AI responsibly. No coding needed.`,
        url: `${SITE_URL}/curriculum`,
        provider: ORG,
        audience: AUDIENCE,
        inLanguage: 'en',
        isAccessibleForFree: true,
        teaches: CURRICULUM.map((c) => c.title),
        syllabusSections: CURRICULUM.map((c, i) => ({ '@type': 'Syllabus', name: `Chapter ${i + 1}: ${c.title}`, description: c.subtitle })),
      }}
    />
  )
}
