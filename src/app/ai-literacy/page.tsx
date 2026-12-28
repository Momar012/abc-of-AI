import type { Metadata } from 'next'
import Link from 'next/link'
import SiteHeader from '@/components/site/SiteHeader'
import SiteFooter from '@/components/site/SiteFooter'
import FinalCta from '@/components/site/FinalCta'
import { TryAbitaButton } from '@/components/site/SiteButtons'
import { SITE_URL } from '@/lib/site/seo'

export const metadata: Metadata = {
  title: 'What Is Practical AI Literacy? A Guide for Parents and Teachers',
  alternates: { canonical: '/ai-literacy' },
  description:
    'Practical AI literacy means children understand how AI works by building and testing it, not just using it. What it is, why it matters and how to teach it, ages 9–16.',
}

/*
 * abita.app/ai-literacy: the guide that targets "AI literacy" / "practical AI literacy" searches.
 * Plain server-rendered text (no animation), so search engines and slow phones get it instantly.
 * Keep every claim true: no invented statistics.
 */

const GRAD = 'bg-gradient-to-r from-violet-300 via-fuchsia-200 to-teal-200 bg-clip-text text-transparent'

const ABILITIES = [
  {
    title: 'Explain that AI learns from examples',
    body: 'They know an AI model is trained on data, and that what it learns depends on the examples it was given.',
    where: 'Chapters 4–5',
  },
  {
    title: 'Know when rules are enough, and when they are not',
    body: 'They have built rule-based systems themselves, and felt the moment rules become too many to write by hand.',
    where: 'Chapters 2–3',
  },
  {
    title: 'Test an AI and judge how good it is',
    body: 'They try a model on new examples, measure how often it is right, and don’t take a confident answer as a correct one.',
    where: 'Chapter 6',
  },
  {
    title: 'Find out why AI gets things wrong',
    body: 'They trace mistakes back to missing, unbalanced or mislabelled data, then fix the data and train again.',
    where: 'Chapter 7',
  },
  {
    title: 'Question AI and use it responsibly',
    body: 'They spot bias, think about fairness and privacy, and decide when to trust an answer and when to check it.',
    where: 'Chapter 11 (coming soon)',
  },
]

const COMPARE = [
  { knowing: 'Watching a video that explains labelled data', doing: 'Collecting pictures of cats and dogs, labelling them and training a model on them' },
  { knowing: 'Hearing that AI can be biased', doing: 'Training a model on unbalanced examples and watching it get one group wrong' },
  { knowing: 'Being told to check AI’s answers', doing: 'Testing their own model on new examples and measuring its accuracy' },
  { knowing: 'Learning the word “algorithm”', doing: 'Building a working rule-based system, then finding where the rules break' },
]

const FAQ = [
  {
    q: 'What is AI literacy?',
    a: 'AI literacy is the knowledge and skills to understand how artificial intelligence works, use it wisely and think critically about what it produces. It includes knowing that AI learns from data, that it can be wrong or biased, and when to trust or question its answers.',
  },
  {
    q: 'What is the difference between AI literacy and practical AI literacy?',
    a: 'AI literacy can be taught by reading and watching. Practical AI literacy is learned by doing: children collect data, train models, test them and fix their mistakes. The ideas stick because they have seen them happen in something they built.',
  },
  {
    q: 'Is AI literacy the same as learning to code?',
    a: 'No. Coding is one way to build AI, but children can understand how AI works without first learning a programming language. In ABITA, children build and train AI visually, so the focus stays on the ideas rather than on syntax.',
  },
  {
    q: 'What age should children start learning about AI?',
    a: 'Children meet AI long before they study it, so the earlier they understand it the better. ABITA is designed for ages 9–16: younger children follow the guided labs step by step, and older students go further with the challenge labs.',
  },
  {
    q: 'How can I teach my child about AI at home?',
    a: 'Let them build something. In ABITA, a child can train a model to tell two kinds of animals apart, test it and see where it goes wrong, all in the browser. Sit with them for the first lab; after that, most children carry on by themselves.',
  },
  {
    q: 'Is ABITA free, and do children need an account?',
    a: 'ABITA is free to use. Children don’t need an account, an email address or a password, and their projects are saved on their own device.',
  },
]

function H2({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <h2 id={id} className="scroll-mt-24 font-heading text-[clamp(26px,3.4vw,36px)] font-extrabold leading-[1.15] tracking-[-0.025em] text-white">
      {children}
    </h2>
  )
}

const P = 'mt-4 text-[17.5px] leading-[1.75] text-white/70'

export default function AiLiteracyPage() {
  const faqData = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  }
  const articleData = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: 'What is practical AI literacy? A guide for parents and teachers',
    url: `${SITE_URL}/ai-literacy`,
    author: [
      { '@type': 'Person', name: 'Omar Afzal' },
      { '@type': 'Person', name: 'Ahmer Mumtaz' },
    ],
    publisher: { '@type': 'Organization', name: 'AImySchool', url: SITE_URL },
    inLanguage: 'en',
  }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqData) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleData) }} />
      <SiteHeader />
      <main>
        <article className="mx-auto max-w-[760px] px-6 pb-[clamp(56px,10svh,104px)] pt-[calc(64px+clamp(40px,10svh,96px))]">
          <div className="text-[13px] font-bold uppercase tracking-[0.16em] text-teal-200/80">A guide for parents and teachers</div>
          <h1 className="mt-4 font-heading font-extrabold text-white" style={{ fontSize: 'clamp(36px, 5.6vw, 60px)', lineHeight: 1.05, letterSpacing: '-0.035em' }}>
            What is <span className={GRAD}>practical AI literacy?</span>
          </h1>

          {/* The short answer first: the part search engines quote */}
          <p className="mt-8 rounded-2xl bg-white/[0.05] p-6 text-[18.5px] leading-[1.7] text-white/85 ring-1 ring-white/[0.1]">
            <strong className="text-white">Practical AI literacy</strong> is the ability to understand how artificial intelligence works, use it wisely
            and question its answers, learned by actually building, training and testing AI rather than only reading or hearing about it.
          </p>

          <nav aria-label="On this page" className="mt-8 text-[15px] text-white/55">
            <span className="font-semibold text-white/70">On this page: </span>
            {[
              ['why', 'Why it matters'],
              ['difference', 'Knowing vs doing'],
              ['skills', 'Five things a child can do'],
              ['how', 'How children learn it'],
              ['faq', 'Questions'],
            ].map(([id, label], i) => (
              <span key={id}>
                {i > 0 && <span aria-hidden> · </span>}
                <a href={`#${id}`} className="underline decoration-white/25 underline-offset-4 hover:text-white">
                  {label}
                </a>
              </span>
            ))}
          </nav>

          <section className="mt-14">
            <H2 id="why">Why AI literacy matters now</H2>
            <p className={P}>
              Children are already using AI. They ask it for help with homework, look up answers with it and, in some cases, talk to it about
              personal things. When we worked with schools in Attock, Pakistan, we found that children were remarkably comfortable using AI, but
              had very little idea how it reached its answers, why it made mistakes or whether it could be trusted.
            </p>
            <p className={P}>
              That gap matters. A child who knows that AI learns from examples, and that those examples can be incomplete or unfair, is far better
              placed to use it well, and to notice when it is confidently wrong.
            </p>
            <p className={P}>
              Schools are responding. Governments are adding AI to the school curriculum, from Punjab and Islamabad in Pakistan to several US
              states. But a curriculum on paper is only the start: the hard part is helping children genuinely understand it.
            </p>
          </section>

          <section className="mt-14">
            <H2 id="difference">Knowing about AI vs. understanding it</H2>
            <p className={P}>
              Most AI lessons explain AI: videos, slides and discussions. That builds awareness, but abstract ideas fade quickly. Practical AI
              literacy turns each idea into something children do.
            </p>
            <div className="mt-6 overflow-hidden rounded-2xl ring-1 ring-white/[0.1]">
              <div className="grid grid-cols-2 bg-white/[0.05] text-[12.5px] font-bold uppercase tracking-[0.12em]">
                <div className="px-4 py-3 text-white/50 sm:px-5">Knowing about AI</div>
                <div className="px-4 py-3 text-teal-200/85 sm:px-5">Practical AI literacy</div>
              </div>
              {COMPARE.map((c) => (
                <div key={c.knowing} className="grid grid-cols-2 border-t border-white/[0.07] text-[15px] leading-[1.55]">
                  <div className="px-4 py-3.5 text-white/55 sm:px-5">{c.knowing}</div>
                  <div className="px-4 py-3.5 text-white/85 sm:px-5">{c.doing}</div>
                </div>
              ))}
            </div>
          </section>

          <section className="mt-14">
            <H2 id="skills">Five things a practically AI-literate child can do</H2>
            <ol className="mt-6 space-y-3">
              {ABILITIES.map((a, i) => (
                <li key={a.title} className="flex gap-4 rounded-2xl bg-white/[0.04] p-5 ring-1 ring-white/[0.08]">
                  <span className="font-heading text-[22px] font-extrabold leading-none text-violet-300">{i + 1}</span>
                  <div>
                    <h3 className="font-heading text-[18px] font-extrabold leading-snug text-white">{a.title}</h3>
                    <p className="mt-1 text-[15.5px] leading-[1.6] text-white/65">{a.body}</p>
                    <p className="mt-2 text-[13px] font-semibold text-teal-200/80">In ABITA: {a.where}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <section className="mt-14">
            <H2 id="how">How children learn it: by building AI</H2>
            <p className={P}>
              In the real world, AI is built in steps: collect data, train a model, test it, find its mistakes and improve it. Children can follow
              the very same steps without first learning to code.
            </p>
            <p className={P}>
              That is how ABITA works. Every concept follows three steps: children <strong className="text-white">learn</strong> the idea, use it in
              a <strong className="text-white">guided lab</strong>, then prove it on their own in a <strong className="text-white">challenge</strong>.
              The path runs from rule-based systems to machine learning, testing, AI with text and using AI responsibly.
            </p>
            <p className={P}>
              For example, in chapter 5 a child labels pictures of cats and dogs and trains their first AI model on them. Then, in the challenge{' '}
              <em>Lion or Tiger?</em>, they play a data labeller at a wildlife company and build a labelled dataset of their own, with no
              step-by-step help. In the next chapter, they test models on new examples and measure how accurate they are.
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <TryAbitaButton />
              <Link
                href="/curriculum"
                className="inline-flex h-[52px] items-center justify-center gap-2 rounded-full bg-white/[0.07] px-7 text-[17px] font-semibold text-white ring-1 ring-white/15 transition-colors hover:bg-white/[0.13]"
              >
                See the curriculum <span aria-hidden>→</span>
              </Link>
            </div>
          </section>

          <section className="mt-14 grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl bg-white/[0.04] p-6 ring-1 ring-white/[0.08]">
              <h2 className="font-heading text-[20px] font-extrabold text-white">For parents</h2>
              <p className="mt-2 text-[15.5px] leading-[1.6] text-white/65">
                No setup and no account. Sit with your child for the first lab, then let them explore. Ask them to explain why their AI got
                something wrong: that conversation is where the learning shows.
              </p>
            </div>
            <div className="rounded-2xl bg-white/[0.04] p-6 ring-1 ring-white/[0.08]">
              <h2 className="font-heading text-[20px] font-extrabold text-white">For teachers</h2>
              <p className="mt-2 text-[15.5px] leading-[1.6] text-white/65">
                A structured path you can follow chapter by chapter, with guided labs for the whole class and challenge labs for students who are
                ready to work on their own. It runs in the browser, with no installs.
              </p>
            </div>
          </section>

          <section className="mt-16">
            <H2 id="faq">Questions parents and teachers ask</H2>
            <div className="mt-6 divide-y divide-white/[0.08] border-y border-white/[0.08]">
              {FAQ.map((f) => (
                <details key={f.q} className="group py-5">
                  <summary className="flex cursor-pointer list-none items-start justify-between gap-4 font-heading text-[18px] font-extrabold leading-snug text-white">
                    {f.q}
                    <span aria-hidden className="mt-0.5 text-[22px] leading-none text-white/40 transition-transform group-open:rotate-45">
                      +
                    </span>
                  </summary>
                  <p className="mt-3 text-[16px] leading-[1.7] text-white/70">{f.a}</p>
                </details>
              ))}
            </div>
          </section>
        </article>
        <FinalCta />
      </main>
      <SiteFooter />
    </>
  )
}
