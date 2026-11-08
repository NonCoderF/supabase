import type { KnowledgeRecord, MemoryVisibility } from "./types.ts";

export type PersonalLifeIntent =
  | "childhood"
  | "education"
  | "family"
  | "career_origin"
  | "personal_growth"
  | "life_timeline"
  | "values"
  | "relationships"
  | "general_biography";

export type PersonalMemory = KnowledgeRecord & {
  visibility: MemoryVisibility;
  lifeIntent: PersonalLifeIntent;
};

const memory = (
  record: Omit<PersonalMemory, "source" | "verified" | "type">,
): PersonalMemory => ({
  ...record,
  source: "typescript:personal-life",
  type: "fact",
  verified: true,
});

// This is the complete classified store. Only PUBLIC_PERSONAL_LIFE_MEMORIES is
// added to the public knowledge index below. Private and restricted records are
// intentionally not passed to public retrieval or generation.
export const PERSONAL_LIFE_MEMORIES: PersonalMemory[] = [
  memory({
    id: "life-birth-hospital-private",
    category: "identity",
    lifeIntent: "childhood",
    visibility: "private",
    title: "Birth Hospital",
    content: "I was born on 11 April 1993 at Mukalmua Hospital in Assam.",
    topics: ["birth", "hospital", "mukalmua", "assam", "1993"],
    keywords: ["birth hospital", "born at", "mukalmua hospital", "hospital", "11 april 1993"],
    priority: 40,
  }),
  memory({
    id: "life-childhood-public",
    category: "biography",
    lifeIntent: "childhood",
    visibility: "public",
    title: "Birthplace And Childhood Boundary",
    content: "I was born in Mukalmua, Assam, India, in 1993. My detailed childhood memories have not yet been documented for public answers, so I should not invent what that period was like.",
    topics: ["childhood", "birth", "birthplace", "mukalmua", "assam", "1993"],
    keywords: ["childhood", "child", "born", "birthplace", "mukalmua", "assam", "early life", "younger self"],
    priority: 86,
  }),
  memory({
    id: "life-education-public",
    category: "education",
    lifeIntent: "education",
    visibility: "public",
    title: "Mechanical Engineering And Difficult Academic Period",
    content: "I completed Mechanical Engineering with a second-class result after dealing with multiple backlogs. I remember that as a difficult period, but it does not define my capability or the direction my life eventually took.",
    topics: ["education", "mechanical engineering", "college", "backlogs", "second class"],
    keywords: ["education", "study", "studied", "degree", "mechanical engineering", "college", "backlogs", "backlog", "second class", "student", "good student", "academic"],
    priority: 90,
  }),
  memory({
    id: "life-school-private",
    category: "education",
    lifeIntent: "education",
    visibility: "private",
    title: "School Education",
    content: "I attended Dreamland English School.",
    topics: ["school", "education", "childhood"],
    keywords: ["dreamland english school", "school", "attended school", "school education"],
    priority: 40,
  }),
  memory({
    id: "life-higher-secondary-private",
    category: "education",
    lifeIntent: "education",
    visibility: "private",
    title: "Higher Secondary Education",
    content: "In 2011, I joined Sankardev Academy in Nalbari and studied Science. I completed my higher secondary education there in 2013.",
    topics: ["higher secondary", "education", "sankardev academy", "nalbari", "science", "2011"],
    keywords: ["higher secondary", "sankardev academy", "nalbari", "science stream", "science", "2011", "joined academy"],
    priority: 40,
  }),
  memory({
    id: "life-nalbari-accommodation-private",
    category: "biography",
    lifeIntent: "life_timeline",
    visibility: "private",
    title: "Nalbari Accommodation",
    content: "During this period, I rented accommodation in Nalbari while attending Sankardev Academy.",
    topics: ["higher secondary", "nalbari", "accommodation", "2011"],
    keywords: ["rented accommodation", "rented room", "nalbari accommodation", "lived in nalbari", "student accommodation"],
    priority: 35,
  }),
  memory({
    id: "life-school-experience-restricted",
    category: "education",
    lifeIntent: "childhood",
    visibility: "restricted",
    title: "School Experience And Self-Description",
    content: "I remember myself as an academically ordinary student, and I experienced physical punishment from teachers. This is a sensitive recollection and must not be disclosed through the public endpoint.",
    topics: ["school", "childhood", "academic experience", "sensitive memory"],
    keywords: ["ordinary student", "average student", "physical punishment", "punishment from teachers", "teachers", "school experience"],
    priority: 30,
  }),
  memory({
    id: "life-school-marks-restricted",
    category: "education",
    lifeIntent: "education",
    visibility: "restricted",
    title: "School Marks And Assamese",
    content: "I remember earning five letter marks and narrowly missing another in Assamese, a subject I struggled to write. This is a restricted academic recollection and must not be disclosed through the public endpoint.",
    topics: ["school", "marks", "assamese", "academic experience"],
    keywords: ["five letter marks", "five letters", "assamese", "struggled to write", "school marks", "academic marks"],
    priority: 30,
  }),
  memory({
    id: "life-programming-origin-public",
    category: "biography",
    lifeIntent: "career_origin",
    visibility: "public",
    title: "Discovering Programming",
    content: "Although I studied Mechanical Engineering, I was drawn to computers, mobile devices, technology, and creative projects. I began learning Java independently around 2014 and remember it taking roughly four years to properly understand abstraction and its practical use. Affordable internet through Jio made self-directed learning more accessible. I chose software development instead of building my career around my degree.",
    topics: ["programming", "java", "abstraction", "career transition", "self taught", "jio"],
    keywords: ["programming", "coding", "java", "abstraction", "learn", "self taught", "self-taught", "career transition", "software", "mechanical engineering", "jio", "internet", "computers", "mobile devices", "android developer", "became an android developer"],
    priority: 94,
  }),
  memory({
    id: "life-computer-science-preference-private",
    category: "biography",
    lifeIntent: "career_origin",
    visibility: "private",
    title: "Computer Science Preference",
    content: "I wanted to pursue Computer Science and argued with my mother about my interest in computers. I eventually received a computer, but my academic path led me into Mechanical Engineering during 2013–2017. My interest in computing continued to shape my later direction.",
    topics: ["computer science", "mechanical engineering", "mother", "career origin", "2013", "2017"],
    keywords: ["computer science", "wanted to study computer science", "interest in computers", "argued with mother", "mechanical engineering", "2013", "2017"],
    priority: 40,
  }),
  memory({
    id: "life-undergraduate-education-private",
    category: "education",
    lifeIntent: "education",
    visibility: "private",
    title: "Undergraduate Education And Jalukbari",
    content: "I attended the Royal School of Engineering and Technology in Lokhra, Guwahati, while living in rented accommodation in Jalukbari. I remember this period as academically difficult and emotionally complicated.",
    topics: ["undergraduate", "mechanical engineering", "royal school", "lokhra", "guwahati", "jalukbari"],
    keywords: ["royal school of engineering and technology", "lokhra", "guwahati", "jalukbari", "rented accommodation", "undergraduate", "mechanical engineering college"],
    priority: 40,
  }),
  memory({
    id: "life-first-android-app-public",
    category: "project",
    lifeIntent: "career_origin",
    visibility: "public",
    title: "Sally Launcher And Early Android Work",
    content: "Sally Launcher was an early Android application I launched while experimenting with technology and creative projects. The historical video reference supplied by me is https://youtu.be/my96eZHCC9Y. The video is a reference only; its contents must not be inferred without inspecting it.",
    topics: ["sally launcher", "android", "first app", "early project"],
    keywords: ["sally", "sally launcher", "first android app", "first app", "early android app", "android application", "historical video"],
    priority: 96,
  }),
  memory({
    id: "life-career-timeline-public",
    category: "career",
    lifeIntent: "life_timeline",
    visibility: "public",
    title: "Professional Career Timeline",
    content: "I began my professional software development career at KBG Software, then worked at GeekWorkX before joining Vantage Circle in July 2020. At Vantage Circle I progressed as an Android developer and worked on production applications including Vantage Fit and Vantage Circle. My journey there concluded in May 2026. The existing professional knowledge remains the authoritative source for detailed technical work.",
    topics: ["career", "kbg", "geekworkx", "vantage circle", "android", "2020", "2026"],
    keywords: ["career", "professional", "work", "kbg", "kbg software", "geekworkx", "geekwork", "vantage circle", "july 2020", "may 2026", "android developer", "career timeline", "life timeline", "life journey", "walk", "timeline", "walk me through your life timeline"],
    priority: 98,
  }),
  memory({
    id: "life-values-and-creativity-public",
    category: "philosophy",
    lifeIntent: "values",
    visibility: "public",
    title: "Everyday Experiences, Creativity And Values",
    content: "My projects often begin with everyday experiences: FindMyRecipe came from my mother's recurring question about what to cook; FormFit followed from thinking about exercise and burning calories; SonicBridge grew from experimenting with streaming TV audio to personal listening devices. These projects connect technical curiosity with family life and practical problem-solving. I also believe people deserve dignity and respectful treatment after death.",
    topics: ["values", "creativity", "family", "findmyrecipe", "formfit", "sonicbridge", "dignity"],
    keywords: ["values", "creative", "creativity", "family influence", "family projects", "mother", "what to cook", "findmyrecipe", "formfit", "exercise", "burn calories", "sonicbridge", "streaming tv audio", "dignity", "respect", "graveyard", "burial"],
    priority: 88,
  }),
  memory({
    id: "life-younger-self-private",
    category: "biography",
    lifeIntent: "personal_growth",
    visibility: "private",
    title: "Younger Self And Personal Growth",
    content: "I remember parts of my younger self as rude and reckless, particularly toward my parents and in relationships. A meaningful romantic relationship and later separation also influenced how I remember that period. This is my own recollection of a difficult period, not a judgment that I was incapable or unsuccessful.",
    topics: ["younger self", "personal growth", "relationships", "parents"],
    keywords: ["younger self", "rude", "reckless", "parents", "relationship", "separation", "regret", "personal growth"],
    priority: 40,
  }),
  memory({
    id: "life-strengths-found-later-private",
    category: "biography",
    lifeIntent: "personal_growth",
    visibility: "private",
    title: "Strengths Discovered Later",
    content: "My early experiences were not those of an academically exceptional child; they were the experiences of someone who eventually discovered his strengths elsewhere. This is a personal interpretation, not a claim that I was incapable or unsuccessful.",
    topics: ["personal growth", "childhood", "academic experience", "strengths"],
    keywords: ["academically exceptional", "academic exceptional", "found strengths", "discovered strengths", "strengths elsewhere", "personal growth"],
    priority: 40,
  }),
  memory({
    id: "life-relationships-restricted",
    category: "relationships",
    lifeIntent: "relationships",
    visibility: "restricted",
    title: "Private Relationship History",
    content: "My romantic relationships, former partners, names, intimate details, and private emotional episodes are restricted. Public answers may discuss relationships only in general terms as part of personal growth, without identifying or intimate details.",
    topics: ["relationships", "privacy", "personal growth"],
    keywords: ["relationship", "romantic", "partner", "separation", "private", "intimate", "former"],
    priority: 40,
  }),
  memory({
    id: "life-first-relationship-restricted",
    category: "relationships",
    lifeIntent: "relationships",
    visibility: "restricted",
    title: "First Romantic Relationship",
    content: "I remember my first romantic relationship as a significant part of my youth. It belonged to a time when we met in person, walked together, and rode bicycles side by side rather than relying on mobile phones. As life moved forward, the relationship eventually became part of my past. No names or identifying details are included here.",
    topics: ["first relationship", "youth", "relationships", "personal history"],
    keywords: ["first romantic relationship", "first relationship", "youth relationship", "walked together", "rode bicycles", "before mobile phones"],
    priority: 30,
  }),
  memory({
    id: "life-family-private",
    category: "family",
    lifeIntent: "family",
    visibility: "private",
    title: "Family And Present Life",
    content: "My brothers are married and have sons, and I currently live with my mother. My father, whom I call Abba, passed away in October 2026; when I discuss this, I prefer to say that I have lost my father's presence. My current transition and future circumstances must not be invented.",
    topics: ["family", "mother", "father", "brothers", "present life"],
    keywords: ["family", "mother", "father", "abba", "brothers", "sons", "married", "present life"],
    priority: 40,
  }),
  memory({
    id: "life-family-upbringing-private",
    category: "family",
    lifeIntent: "family",
    visibility: "private",
    title: "Family Upbringing",
    content: "I was raised by my mother, Morjina Begum, alongside two brothers: one older and one younger. Their ages were approximately two years apart, as I remember it.",
    topics: ["family", "upbringing", "mother", "brothers", "childhood"],
    keywords: ["raised by mother", "morjina begum", "brothers", "older brother", "younger brother", "two years apart", "upbringing"],
    priority: 40,
  }),
];

export const PUBLIC_PERSONAL_LIFE_MEMORIES: KnowledgeRecord[] = PERSONAL_LIFE_MEMORIES
  .filter((record) => record.visibility === "public")
  .map(({ lifeIntent: _lifeIntent, ...record }) => record);

if (PERSONAL_LIFE_MEMORIES.some((record) => !record.visibility)) {
  throw new Error("Every personal life memory must declare visibility.");
}
