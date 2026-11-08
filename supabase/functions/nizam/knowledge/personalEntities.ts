import type { KnowledgeRecord } from "./types.ts";

export type EntityConfidence = number;

export type PersonalEntityRecord = {
  id: string;
  canonicalName: string;
  aliases: string[];
  relationshipToNizam: string;
  associatedLifeEvents: string[];
  approximateTimeline: string;
  firstPersonRecollections: string[];
  relatedEntityIds?: string[];
  significantDate?: string;
  visibility: "private" | "restricted";
  source: string;
  confidence: EntityConfidence;
};

const entity = (record: PersonalEntityRecord): PersonalEntityRecord => record;

// Entity memories are deliberately separate from the public knowledge index.
// They enter prompt context only after server-side owner authentication.
export const PERSONAL_ENTITIES: PersonalEntityRecord[] = [
  entity({
    id: "person-sumi-boro",
    canonicalName: "Sumi Boro",
    aliases: ["Sumi", "Sumi Boro"],
    relationshipToNizam: "A significant romantic relationship remembered by Nizam.",
    associatedLifeEvents: [
      "Meeting near Nizam's rented accommodation during his Vantage Circle years",
      "Sumi's NGO work, as remembered by Nizam",
      "The relationship and its later separation",
      "Nizam's emotional recollection of feeling deeply upset when she left",
    ],
    approximateTimeline: "During Nizam's Vantage Circle years; exact dates are not documented.",
    firstPersonRecollections: [
      "I remember meeting Sumi near my rented accommodation during my Vantage Circle years.",
      "I remember that she was involved in NGO work.",
      "I remember the relationship as meaningful, and I remember feeling deeply upset when it ended and she left.",
    ],
    visibility: "restricted",
    source: "subject-supplied autobiography",
    confidence: 0.85,
  }),
  entity({
    id: "person-nayana-talukdar",
    canonicalName: "Nayana Talukdar",
    aliases: ["Nayana", "Nayana Talukdar"],
    relationshipToNizam: "A significant private romantic relationship remembered by Nizam.",
    associatedLifeEvents: [
      "Visits to Nizam's place during the relationship",
      "A period of personal intimacy, with no intimate details stored here",
      "The relationship's eventual separation",
      "Nizam's reflection that relationships can become part of the past as life moves forward",
    ],
    approximateTimeline: "A period of Nizam's youth; exact dates are not documented.",
    firstPersonRecollections: [
      "I remember Nayana as an important part of my youth and remember her coming to my place during the relationship.",
      "The relationship included personal intimacy, but I do not want intimate details exposed through Digital Me.",
      "The relationship eventually became part of my past as life moved forward.",
    ],
    visibility: "restricted",
    source: "subject-supplied autobiography",
    confidence: 0.8,
  }),
  entity({
    id: "person-morjina-begum",
    canonicalName: "Morjina Begum",
    aliases: ["Morjina Begum", "Morjina"],
    relationshipToNizam: "Nizam's mother, who raised him.",
    associatedLifeEvents: ["Nizam's upbringing", "His arguments about wanting to pursue Computer Science"],
    approximateTimeline: "Childhood and throughout Nizam's documented life; exact dates are not documented.",
    firstPersonRecollections: [
      "My mother, Morjina Begum, raised me.",
      "I argued with my mother about my interest in computers and wanting to pursue Computer Science.",
    ],
    visibility: "private",
    source: "subject-supplied autobiography",
    confidence: 0.9,
  }),
  entity({
    id: "abba",
    canonicalName: "Abba",
    aliases: ["Abba", "his father", "Nizam's father", "father's illness"],
    relationshipToNizam: "Nizam's father.",
    associatedLifeEvents: ["A stroke on 5 June 2026 affecting his right side", "Hospital care and family support", "His passing on 10 October 2026", "Nizam's preferred recollection of losing his father's presence"],
    approximateTimeline: "Illness from June to October 2026; passing recorded on 10 October 2026.",
    firstPersonRecollections: ["I call my father Abba. He experienced a stroke on 5 June 2026 that affected his right side.", "I was involved in caring for him while navigating my own physical difficulties, professional transition, and family responsibilities.", "On 10 October 2026, I lost his presence. I remember him with affection and respect."],
    relatedEntityIds: ["family_caregiving", "bereavement", "community_service"],
    significantDate: "2026-10-10",
    visibility: "restricted",
    source: "subject-supplied autobiography",
    confidence: 0.9,
  }),
  entity({
    id: "mma_training",
    canonicalName: "MMA Training And Physical Difficulties",
    aliases: ["MMA", "MMA training", "MMA injury", "training injury"],
    relationshipToNizam: "Nizam's 2026 training experience and reported physical difficulties.",
    associatedLifeEvents: ["MMA training beginning around February 2026", "Approximately 12 training sessions", "Calf, ankle, and foot difficulties", "Medical investigations and physiotherapy"],
    approximateTimeline: "Beginning around February 2026; exact dates of investigations and treatment are not documented.",
    firstPersonRecollections: ["I began MMA training around February 2026 and experienced significant physical difficulties after approximately 12 sessions.", "I reported difficulty standing on my toes and heels, numbness beneath my left toes, reduced strength in both legs, and difficulty navigating stairs.", "I underwent MRI and nerve conduction studies and pursued physiotherapy and other treatments. I have not documented a confirmed diagnosis or a claim of permanent disability."],
    relatedEntityIds: ["abba", "family_caregiving"],
    visibility: "restricted",
    source: "subject-supplied autobiography",
    confidence: 0.9,
  }),
  entity({
    id: "family_caregiving",
    canonicalName: "Family Caregiving During 2026",
    aliases: ["family caregiving", "caregiving responsibilities", "family responsibilities", "what Nizam was going through after leaving Vantage Circle"],
    relationshipToNizam: "Nizam's responsibilities while supporting his father and managing his own life transition.",
    associatedLifeEvents: ["Abba's illness", "Nizam's MMA-related physical difficulties", "Career transition after May 2026", "Family support and caregiving"],
    approximateTimeline: "June to October 2026; exact caregiving details are not documented.",
    firstPersonRecollections: ["I was involved in caring for Abba while navigating my own physical difficulties, professional transition, and family responsibilities.", "This was an emotionally and physically demanding period. I should not invent medical procedures, prognosis, or family conversations."],
    relatedEntityIds: ["abba", "mma_training"],
    visibility: "private",
    source: "subject-supplied autobiography",
    confidence: 0.85,
  }),
  entity({
    id: "bereavement",
    canonicalName: "Losing Abba's Presence",
    aliases: ["bereavement", "lost his presence", "Abba passed away", "when did Abba pass"],
    relationshipToNizam: "Nizam's bereavement after his father's passing.",
    associatedLifeEvents: ["Abba's passing on 10 October 2026", "Nizam's preferred expression of losing his father's presence", "Affection and respect for Abba"],
    approximateTimeline: "From 10 October 2026 onward; grief is ongoing and must not be assigned stages or an assumed endpoint.",
    firstPersonRecollections: ["On 10 October 2026, I lost my father's presence. I remember Abba with affection and respect.", "I should not describe my grief as finished or assign emotional stages to it."],
    relatedEntityIds: ["abba", "community_service"],
    significantDate: "2026-10-10",
    visibility: "restricted",
    source: "subject-supplied autobiography",
    confidence: 0.95,
  }),
  entity({
    id: "community_service",
    canonicalName: "Burial And Graveyard Service",
    aliases: ["graveyard service", "burial service", "digging graves", "grave digging", "graveyard work"],
    relationshipToNizam: "Nizam's voluntary community service after Abba's passing.",
    associatedLifeEvents: ["Helping with burial responsibilities", "Digging graves", "Learning about graveyard service", "Belief in dignity and respectful burial"],
    approximateTimeline: "Following Abba's passing; exact dates and scope are not documented.",
    firstPersonRecollections: ["After losing Abba's presence, I became involved in burial and graveyard service.", "I have helped dig graves and learn about burial responsibilities because I believe every person deserves dignity and a respectful burial."],
    relatedEntityIds: ["abba", "bereavement"],
    visibility: "private",
    source: "subject-supplied autobiography",
    confidence: 0.85,
  }),
];

const normalize = (value: string): string => value.toLowerCase().replace(/[^\w\s]/g, " ").replace(/\s+/g, " ").trim();

const containsAlias = (normalizedQuery: string, alias: string): boolean => {
  const normalizedAlias = normalize(alias);
  return new RegExp(`(^|\\s)${normalizedAlias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(\\s|$)`).test(normalizedQuery);
};

export const resolvePersonalEntities = (
  userPrompt: string,
  recentConversation: string[] = [],
): PersonalEntityRecord[] => {
  const normalizedQuery = normalize([userPrompt, ...recentConversation].join(" "));
  const matched = PERSONAL_ENTITIES.filter((record) =>
    [record.canonicalName, ...record.aliases].some((alias) => containsAlias(normalizedQuery, alias))
  );
  const ids = new Set(matched.map((record) => record.id));
  for (const record of matched) {
    for (const relatedId of record.relatedEntityIds ?? []) ids.add(relatedId);
  }
  return PERSONAL_ENTITIES.filter((record) => ids.has(record.id));
};

export const formatElapsedSince = (eventDate: string, now = new Date()): string => {
  const eventTime = Date.parse(`${eventDate}T00:00:00Z`);
  const nowTime = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const elapsedDays = Math.floor((nowTime - eventTime) / 86_400_000);
  if (elapsedDays < 0) return "the recorded date is in the future relative to the current date";
  if (elapsedDays === 0) return "today";
  if (elapsedDays === 1) return "1 day";
  return `${elapsedDays} days`;
};

export const entityToKnowledgeRecord = (record: PersonalEntityRecord): KnowledgeRecord => ({
  id: record.id,
  source: record.source,
  category: "personal-entity",
  type: "fact",
  title: record.canonicalName,
  content: [
    `Canonical name: ${record.canonicalName}`,
    `Relationship to Nizam: ${record.relationshipToNizam}`,
    `Approximate timeline: ${record.approximateTimeline}`,
    `Associated life events: ${record.associatedLifeEvents.join("; ")}`,
    "First-person recollections:",
    ...record.firstPersonRecollections.map((recollection) => `- ${recollection}`),
    `Source: ${record.source}`,
    `Confidence: ${record.confidence}`,
    "Boundary: These are Nizam's recollections. Do not infer this person's thoughts, intentions, private history, present circumstances, or facts beyond the supplied recollections.",
    record.significantDate ? `Recorded event date: ${record.significantDate}` : "",
    record.significantDate ? `Elapsed time as of the current server date: ${formatElapsedSince(record.significantDate)}` : "",
  ].filter(Boolean).join("\n"),
  topics: [record.canonicalName, ...record.aliases, record.relationshipToNizam, ...record.associatedLifeEvents],
  keywords: [record.canonicalName, ...record.aliases, ...record.associatedLifeEvents],
  verified: true,
  visibility: record.visibility,
});
