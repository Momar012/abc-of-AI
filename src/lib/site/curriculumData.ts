/**
 * ABITA's curriculum (from the AImySchool 'AI Literacy for Schools' table): one source for the cards, the projects table,
 * the app demo and the structured data Google reads. Plain data, so both server and browser code can import it.
 */

export type Chapter = {
  title: string
  subtitle: string
  questions: string
  outcome: string
  /** Lab names as students see them. A concept chapter has none: it's taught through discussion and activities. */
  guided: string[]
  challenge: string[]
  guidedMore?: number
  challengeMore?: number
  /** Concept chapter: what happens in place of labs. */
  concept?: string
  /** Not in the app yet. */
  soon?: boolean
}

/** The 11 chapters, from AImySchool's "AI Literacy for Schools" (page 5). One source for the cards and the table. */
export const CURRICULUM: Chapter[] = [
  {
    title: 'Understanding Intelligence',
    subtitle: 'Humans vs machines',
    questions: 'What makes humans intelligent? What is artificial intelligence? How can machines exhibit intelligent behaviour?',
    outcome: 'Understanding the fundamentals',
    guided: [],
    challenge: [],
    concept: 'Discussion and activities',
  },
  {
    title: 'Rule-Based AI',
    subtitle: 'Making decisions with rules',
    questions: 'How can we make machines take decisions using rules, logic and conditions?',
    outcome: 'Building intelligent systems',
    guided: ['Bright Idea', 'Breeze Maker', 'Hot Room Rescue'],
    guidedMore: 14,
    challenge: ['VIP Gatekeeper', 'Fort Knox Door', 'Smart Greenhouse'],
    challengeMore: 8,
  },
  {
    title: 'When Rules Fail',
    subtitle: 'The limits of rules',
    questions: 'What happens when a problem becomes too complex to solve using predefined rules? Why do machines need to learn?',
    outcome: 'Discovering the need for machine learning',
    guided: ['Spam Spotter', 'The Sneaky Spammer'],
    challenge: ['Outsmart the Spammers'],
    challengeMore: 1,
  },
  {
    title: 'How Machines Learn',
    subtitle: 'From data to AI models',
    questions: 'How do machines learn from data instead of rules? What is an AI model?',
    outcome: 'Exploring how machines learn',
    guided: [],
    challenge: [],
    concept: 'Discussion and activities',
  },
  {
    title: 'Your First AI Model',
    subtitle: 'Data, labels and training',
    questions: 'What is data? How do we label it and prepare it to teach a machine? How do we train our first model?',
    outcome: 'Building the foundations of machine learning',
    guided: ['Data Detective', 'Label Lab', 'Brain Boot-Up'],
    challenge: ['Lion or Tiger?', 'Fruit Whisperer'],
    challengeMore: 1,
  },
  {
    title: 'Testing Your AI Model',
    subtitle: 'Predictions and accuracy',
    questions: 'How do we test an AI model on new data? How accurate are its predictions, and how do we know?',
    outcome: 'Building AI-powered systems',
    guided: ['Test Day', 'Truth Check'],
    challenge: ['Wildlife Watch', 'Traffic Spotter'],
    challengeMore: 2,
  },
  {
    title: 'Inside the AI’s Brain',
    subtitle: 'Patterns, mistakes, improvement',
    questions: 'Why does AI make mistakes? How can we identify its limitations and improve its performance?',
    outcome: 'Developing critical understanding of AI',
    guided: [],
    challenge: ['AI Engineer Challenge'],
  },
  {
    title: 'AI with Text',
    subtitle: 'Teaching AI to read words',
    questions: 'How can AI read words? How can it spot moods and catch spam or fake news?',
    outcome: 'Teaching AI to understand language',
    guided: ['Mood Reader', 'Spam Shield'],
    challenge: ['Fake News Buster'],
  },
  {
    title: 'AI Without a Teacher',
    subtitle: 'Finding patterns alone',
    questions: 'Can AI learn without labelled examples? How does it find groups and patterns by itself?',
    outcome: 'Discovering unsupervised learning',
    guided: ['Pet Pattern Finder', 'Fruit Sorter', 'Word Grouper'],
    challenge: ['Nature Explorer', 'Vehicle Organiser', 'Subject Sorter'],
    challengeMore: 1,
  },
  {
    title: 'AI That Talks Back',
    subtitle: 'How language models (LLMs) understand words',
    questions: 'How does AI generate content? What are the fundamental ideas behind tools like ChatGPT?',
    outcome: 'Understanding modern AI technologies',
    guided: ['Text Brain', 'Q&A Chatbot Builder', 'Word Predictor'],
    challenge: ['School Help Bot', 'Story Spinner', 'Quiz Master'],
    soon: true,
  },
  {
    title: 'Smart, Safe & Fair',
    subtitle: 'Using AI responsibly',
    questions: 'Can AI be unfair or biased? How should we use AI honestly, safely and with care for others?',
    outcome: 'Becoming a responsible AI citizen',
    guided: ['Case study: Biased Data', 'Case study: Deepfake Detective', 'Case study: Privacy Check'],
    challenge: ['Fair or Unfair?', 'Trust Test'],
    soon: true,
  },
]

export const LAB_TOTALS = { chapters: 11, guided: 31, challenge: 32 }
