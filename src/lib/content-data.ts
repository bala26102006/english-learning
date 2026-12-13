import { LevelId } from "./utils";

export interface SeedPlacementQuestion {
  code: string;
  kind: "grammar" | "vocab" | "translation" | "speaking" | "situation";
  difficulty: number;
  order: number;
  promptTa?: string;
  promptEn: string;
  contextAudio?: string;
  options?: string[];
  correctIndex?: number;
  accepted?: string[];
  keywords?: string[][];
  requiresPolite?: boolean;
  explanationTa?: string;
  explanationEn?: string;
}

export interface LessonPhrase {
  en: string;
  ta: string;
  noteTa: string;
  noteEn: string;
}

export interface LessonExercise {
  promptTa: string;
  promptEn: string;
  words: string[];
  answer: string[];
  hintTa: string;
  hintEn: string;
}

export interface SeedLesson {
  slug: string;
  level: LevelId;
  order: number;
  titleTa: string;
  titleEn: string;
  descriptionTa: string;
  descriptionEn: string;
  durationMin: number;
  phrases: LessonPhrase[];
  exercise: LessonExercise;
  speakingPrompt: {
    promptTa: string;
    promptEn: string;
    sampleAnswer: string;
  };
}

export interface SeedScenario {
  slug: string;
  level: LevelId;
  order: number;
  titleTa: string;
  titleEn: string;
  contextTa: string;
  contextEn: string;
  interlocutorRole: string;
  openerEn: string;
  openerTa: string;
  modelAnswer: string;
  tipTa: string;
  tipEn: string;
  keywords: string[];
}

export const PLACEMENT_QUESTIONS: SeedPlacementQuestion[] = [
  // 1-2: Grammar fill-in-the-blanks
  {
    code: "g1",
    kind: "grammar",
    difficulty: 1,
    order: 1,
    promptTa: "சரியான சொல்லைத் தேர்ந்தெடுக்கவும்.",
    promptEn: "She ___ a teacher in Chennai.",
    options: ["am", "is", "are", "be"],
    correctIndex: 1,
    explanationTa: "He / She / It உடன் “is” வரும்.",
    explanationEn: "Use “is” with singular subjects like she, he, or it.",
  },
  {
    code: "g2",
    kind: "grammar",
    difficulty: 2,
    order: 2,
    promptTa: "காலி இடத்தை நிரப்பவும்.",
    promptEn: "We have been waiting ___ two hours.",
    options: ["since", "from", "for", "during"],
    correctIndex: 2,
    explanationTa: "கால அளவைக் (two hours) குறிப்பிட “for” பயன்படுத்தவும்.",
    explanationEn: "Use “for” with a duration of time like “two hours”.",
  },
  // 3-4: Vocabulary matching
  {
    code: "v1",
    kind: "vocab",
    difficulty: 2,
    order: 3,
    promptTa: "“அட்டவணை” என்ற தமிழ் சொல்லுக்குப் பொருத்தமான ஆங்கிலச் சொல் எது?",
    promptEn: "Match the Tamil word “அட்டவணை” to English:",
    options: ["Receipt", "Schedule", "Luggage", "Neighbour"],
    correctIndex: 1,
    explanationTa: "Schedule என்றால் நேர அட்டவணை / திட்டம்.",
    explanationEn: "“Schedule” means a timetable or plan.",
  },
  {
    code: "v2",
    kind: "vocab",
    difficulty: 4,
    order: 4,
    promptTa: "“Reluctant” என்ற சொல்லின் பொருள் என்ன?",
    promptEn: "What does “reluctant” mean?",
    options: ["Very eager", "Unwilling or hesitant", "Confident", "Angry"],
    correctIndex: 1,
    explanationTa: "Reluctant என்றால் தயக்கம் / விருப்பமின்மை.",
    explanationEn: "“Reluctant” means hesitating or unwilling to do something.",
  },
  // 5-6: Tamil-to-English Translation (multiple correct answers accepted)
  {
    code: "t1",
    kind: "translation",
    difficulty: 1,
    order: 5,
    promptTa: "எனக்கு ஒரு பேனா வேண்டும்.",
    promptEn: "Translate this sentence into English:",
    accepted: [
      "I need a pen",
      "I want a pen",
      "I would like a pen",
      "Can I have a pen",
      "Could I have a pen",
    ],
    keywords: [["i", "me"], ["need", "want", "like", "have"], ["pen"]],
    explanationTa: "“a” சேர்ப்பதை மறக்காதீர்கள்: I need a pen.",
    explanationEn: "Accepted answers include “I need a pen” or “I would like a pen”.",
  },
  {
    code: "t2",
    kind: "translation",
    difficulty: 3,
    order: 6,
    promptTa: "தயவுசெய்து எனக்கு உதவ முடியுமா?",
    promptEn: "Translate this polite request into English:",
    accepted: [
      "Could you please help me",
      "Can you please help me",
      "Would you please help me",
      "Could you help me please",
      "Can you help me please",
      "Please help me",
    ],
    keywords: [["help"], ["me"], ["could", "can", "would", "please"]],
    explanationTa: "“Could you please help me?” மிகவும் மரியாதையான வடிவம்.",
    explanationEn: "“Could you please help me?” is a polite, natural request.",
  },
  // 7: Voice Input Question
  {
    code: "s1",
    kind: "speaking",
    difficulty: 2,
    order: 7,
    promptTa: "இந்த வாக்கியத்தைச் சத்தமாகச் சொல்லுங்கள் (அல்லது தட்டச்சு செய்யவும்).",
    promptEn: "Good morning. My name is Priya, and nice to meet you.",
    contextAudio: "Good morning. My name is Priya, and nice to meet you.",
    keywords: [["morning"], ["name"], ["nice", "meet"]],
    explanationTa: "தெளிவான உச்சரிப்புடன் மெதுவாகப் பேசுங்கள்.",
    explanationEn: "Speak clearly at a relaxed pace.",
  },
  // 8-12: 5 Critical-Situation Questions
  {
    code: "c1",
    kind: "situation",
    difficulty: 2,
    order: 8,
    promptTa: "சூழ்நிலை 1/5: ஒரு தெரியாதவரிடம் மரியாதையாக உதவி கேட்க வேண்டும்.",
    promptEn: "How would you politely ask a stranger for help?",
    keywords: [["excuse", "sorry", "please", "could", "would", "help"]],
    requiresPolite: true,
    explanationTa: "“Excuse me, could you please help me?” என்று தொடங்கலாம்.",
    explanationEn: "Example: “Excuse me, could you please help me find the bus stop?”",
  },
  {
    code: "c2",
    kind: "situation",
    difficulty: 3,
    order: 9,
    promptTa: "சூழ்நிலை 2/5: வேலை நேர்காணலில் “Please tell me about yourself” என்று கேட்கிறார்கள்.",
    promptEn: "What would you say in a job interview when asked about yourself?",
    keywords: [["name", "am", "work", "study", "student", "graduate", "experience", "skills", "chennai"]],
    requiresPolite: false,
    explanationTa: "பெயர், கல்வி அல்லது பணி அனுபவம், மற்றும் உங்கள் பலம் பற்றி 2 வாக்கியங்கள் சொல்லலாம்.",
    explanationEn: "Share your name, background or experience, and one strength.",
  },
  {
    code: "c3",
    kind: "situation",
    difficulty: 3,
    order: 10,
    promptTa: "சூழ்நிலை 3/5: நீங்கள் வாங்கிய லேப்டாப் சேதமாக உள்ளது. கடையில் புகார் செய்யுங்கள்.",
    promptEn: "You received a damaged laptop. Tell the shop politely.",
    keywords: [["damaged", "broken", "refund", "replace", "exchange", "problem", "laptop"]],
    requiresPolite: true,
    explanationTa: "“I received a damaged laptop. Could you please replace it?”",
    explanationEn: "Example: “I received a damaged laptop. Could you please exchange it?”",
  },
  {
    code: "c4",
    kind: "situation",
    difficulty: 3,
    order: 11,
    promptTa: "சூழ்நிலை 4/5: நாளை தேர்வு உள்ளதால் நண்பரின் விருந்திற்கு மரியாதையாக மறுக்க வேண்டும்.",
    promptEn: "Politely decline a friend’s party invitation because you have an exam tomorrow.",
    keywords: [["sorry", "cannot", "cant", "unable", "exam", "study", "next time", "thank"]],
    requiresPolite: true,
    explanationTa: "நன்றி சொல்லி காரணத்தை மென்மையாகச் சொல்லுங்கள்.",
    explanationEn: "Thank them, apologize, mention the exam, and suggest meeting later.",
  },
  {
    code: "c5",
    kind: "situation",
    difficulty: 2,
    order: 12,
    promptTa: "சூழ்நிலை 5/5: ரயில் நிலையத்திற்குச் செல்லும் வழியை ஒருவரிடம் கேளுங்கள்.",
    promptEn: "Ask a stranger for directions to the railway station.",
    keywords: [["station", "railway", "way", "where", "reach", "direction", "excuse", "could"]],
    requiresPolite: true,
    explanationTa: "“Excuse me, could you tell me the way to the railway station?”",
    explanationEn: "Example: “Excuse me, could you tell me the way to the railway station?”",
  },
];

export const SEED_LESSONS: SeedLesson[] = [
  {
    slug: "introducing-yourself",
    level: "beginner",
    order: 1,
    titleTa: "உங்களை அறிமுகம் செய்தல்",
    titleEn: "Introducing Yourself",
    descriptionTa: "முதல் சந்திப்பில் நம்பிக்கையுடன் பெயர், ஊர் மற்றும் நலம் விசாரிப்பது எப்படி.",
    descriptionEn: "Learn how to share your name, city, and greet someone naturally.",
    durationMin: 4,
    phrases: [
      {
        en: "My name is Karthik. Nice to meet you.",
        ta: "என் பெயர் கார்த்திக். உங்களைச் சந்தித்ததில் மகிழ்ச்சி.",
        noteTa: "“Myself Karthik” என்பதைத் தவிர்த்து, “My name is…” அல்லது “I am…” என்று சொல்லுங்கள்.",
        noteEn: "Avoid “Myself Karthik”. Native speakers say “My name is…” or “I am…”.",
      },
      {
        en: "I am from Madurai, and I live in Chennai.",
        ta: "என் சொந்த ஊர் மதுரை, நான் சென்னையில் வசிக்கிறேன்.",
        noteTa: "தமிழில் “நான் மதுரை” என்போம். ஆங்கிலத்தில் “am” கட்டாயம் சேர்க்க வேண்டும்.",
        noteEn: "Tamil drops the linking verb, while English always needs “am” after “I”.",
      },
      {
        en: "I work as a software engineer.",
        ta: "நான் மென்பொருள் பொறியாளராகப் பணியாற்றுகிறேன்.",
        noteTa: "தொழில் பெயருக்கு முன் “a” அல்லது “an” சேர்க்கவும்.",
        noteEn: "Always add “a” or “an” before a singular job title.",
      },
    ],
    exercise: {
      promptTa: "சொற்களைச் சரியான வரிசையில் வைத்து வாக்கியத்தை உருவாக்குங்கள்:",
      promptEn: "Tap the words in order to form a natural introduction:",
      words: ["you.", "My", "Nice", "name", "to", "is", "Bala.", "meet"],
      answer: ["My", "name", "is", "Bala.", "Nice", "to", "meet", "you."],
      hintTa: "முதலில் “My name is…” என்று தொடங்குங்கள்.",
      hintEn: "Start with “My name is…”, then add the greeting.",
    },
    speakingPrompt: {
      promptTa: "உங்கள் பெயர் மற்றும் ஊரைச் சொல்லி அறிமுகம் செய்யுங்கள்.",
      promptEn: "Say your name, where you are from, and “Nice to meet you.”",
      sampleAnswer: "My name is Bala. I am from Chennai. Nice to meet you.",
    },
  },
  {
    slug: "polite-requests",
    level: "beginner",
    order: 2,
    titleTa: "மரியாதையாகக் கேட்பது",
    titleEn: "Asking Politely",
    descriptionTa: "“Give me”க்குப் பதிலாக “Could you please…” பயன்படுத்தி மென்மையாகக் கேளுங்கள்.",
    descriptionEn: "Swap blunt requests for warm, polite English phrases.",
    durationMin: 4,
    phrases: [
      {
        en: "Could you please repeat that?",
        ta: "தயவுசெய்து அதை மீண்டும் சொல்ல முடியுமா?",
        noteTa: "புரியாதபோது தயங்காமல் இந்த வாக்கியத்தைப் பயன்படுத்துங்கள்.",
        noteEn: "A calm, confident way to ask someone to say something again.",
      },
      {
        en: "I would like a cup of tea, please.",
        ta: "எனக்கு ஒரு கப் தேநீர் வேண்டும், தயவுசெய்து.",
        noteTa: "“I want” கடுமையாகத் தோன்றும். “I would like” மென்மையானது.",
        noteEn: "“I would like” sounds much softer and more polite than “I want”.",
      },
    ],
    exercise: {
      promptTa: "மரியாதையான கோரிக்கை வாக்கியத்தை உருவாக்குங்கள்:",
      promptEn: "Arrange the words to ask politely for help:",
      words: ["me?", "please", "Could", "help", "you"],
      answer: ["Could", "you", "please", "help", "me?"],
      hintTa: "“Could you…” என்று தொடங்குங்கள்.",
      hintEn: "Begin with “Could you…”.",
    },
    speakingPrompt: {
      promptTa: "கடைக்காரரிடம் ஒரு டிக்கெட் அல்லது தேநீர் மரியாதையாகக் கேளுங்கள்.",
      promptEn: "Politely ask for a cup of tea or a ticket.",
      sampleAnswer: "Could I please have a cup of tea?",
    },
  },
  {
    slug: "talking-about-yesterday",
    level: "intermediate",
    order: 3,
    titleTa: "நேற்று நடந்ததைச் சொல்லுதல்",
    titleEn: "Talking About Yesterday",
    descriptionTa: "இறந்த கால வினைச்சொற்களை (went, bought, saw) இயல்பாகப் பயன்படுத்துவது எப்படி.",
    descriptionEn: "Build effortless past-tense stories about your day.",
    durationMin: 5,
    phrases: [
      {
        en: "I went to the office early yesterday.",
        ta: "நான் நேற்று அலுவலகத்திற்குச் சீக்கிரம் சென்றேன்.",
        noteTa: "“Yesterday I go” அல்ல — “went” என்று இறந்த காலத்தில் சொல்லவும்.",
        noteEn: "Use “went” instead of “go” whenever you talk about yesterday.",
      },
      {
        en: "We had a great discussion after lunch.",
        ta: "மதிய உணவிற்குப் பிறகு எங்களுக்கு நல்ல விவாதம் இருந்தது.",
        noteTa: "“have” இன் இறந்த காலம் “had”.",
        noteEn: "The past tense of “have” is “had”.",
      },
    ],
    exercise: {
      promptTa: "இறந்த கால வாக்கியத்தை அமைக்கவும்:",
      promptEn: "Build a past-tense sentence about shopping:",
      words: ["yesterday.", "a", "bought", "I", "book"],
      answer: ["I", "bought", "a", "book", "yesterday."],
      hintTa: "“I bought…” என்று தொடங்குங்கள்.",
      hintEn: "Start with “I bought…”.",
    },
    speakingPrompt: {
      promptTa: "நேற்று நீங்கள் செய்த ஒரு விஷயத்தைச் சொல்லுங்கள்.",
      promptEn: "Tell me one thing you did yesterday.",
      sampleAnswer: "I met my friend and bought a book yesterday.",
    },
  },
  {
    slug: "formal-phone-calls",
    level: "pro",
    order: 4,
    titleTa: "முறையான தொலைபேசி உரையாடல்",
    titleEn: "Formal Phone Calls",
    descriptionTa: "அலுவலகம் மற்றும் வாடிக்கையாளர் அழைப்புகளில் தெளிவாகவும் மரியாதையாகவும் பேசுவது.",
    descriptionEn: "Sound crisp, professional, and polite on work phone calls.",
    durationMin: 5,
    phrases: [
      {
        en: "Good morning, this is Ananya speaking.",
        ta: "காலை வணக்கம், நான் அனன்யா பேசுகிறேன்.",
        noteTa: "தொலைபேசியில் “I am Ananya” என்பதை விட “this is Ananya” இயல்பானது.",
        noteEn: "On phone calls, say “this is [Name]” rather than “I am [Name]”.",
      },
      {
        en: "Could you please share the details by email?",
        ta: "தயவுசெய்து விவரங்களை மின்னஞ்சலில் அனுப்ப முடியுமா?",
        noteTa: "வழிமுறைகளைத் தெளிவாக உறுதிப்படுத்த சிறந்த வாக்கியம்.",
        noteEn: "Great way to confirm next steps after a call.",
      },
    ],
    exercise: {
      promptTa: "முறையான தொலைபேசி அறிமுகத்தை உருவாக்குங்கள்:",
      promptEn: "Build a polite phone greeting:",
      words: ["speaking.", "is", "Bala", "This"],
      answer: ["This", "is", "Bala", "speaking."],
      hintTa: "“This is…” என்று தொடங்குங்கள்.",
      hintEn: "Start with “This is…”.",
    },
    speakingPrompt: {
      promptTa: "ஒரு அலுவலக அழைப்பில் உங்களை அறிமுகம் செய்து, மீண்டும் அழைக்கக் கேளுங்கள்.",
      promptEn: "Introduce yourself on a call and ask for a callback.",
      sampleAnswer: "Good morning, this is Bala speaking. Could you please call me back later?",
    },
  },
  {
    slug: "expressing-opinions",
    level: "fluency",
    order: 5,
    titleTa: "கருத்துக்களைத் தெளிவாகச் சொல்லுதல்",
    titleEn: "Expressing Clear Opinions",
    descriptionTa: "ஆலோசனை மற்றும் சந்திப்புகளில் சரளமாகவும் மென்மையாகவும் உங்கள் கருத்தை முன்வைப்பது.",
    descriptionEn: "Share nuanced ideas calmly in meetings and discussions.",
    durationMin: 6,
    phrases: [
      {
        en: "From my perspective, a simpler timeline works better.",
        ta: "என் பார்வையில், எளிமையான கால அட்டவணை சிறப்பாகச் செயல்படும்.",
        noteTa: "“I think”க்குப் பதிலாக “From my perspective” அதிகத் தெளிவைத் தரும்.",
        noteEn: "A thoughtful alternative to repeating “I think”.",
      },
      {
        en: "I see your point, though we should test this first.",
        ta: "உங்கள் கருத்தை நான் புரிந்துகொள்கிறேன்; இருந்தாலும் முதலில் இதைச் சோதிக்க வேண்டும்.",
        noteTa: "மரியாதையாக மாறுபட்ட கருத்தைச் சொல்ல உதவும்.",
        noteEn: "Shows respect while introducing a different view.",
      },
    ],
    exercise: {
      promptTa: "உங்கள் கருத்தை மென்மையாகக் கூறும் வாக்கியம்:",
      promptEn: "Arrange the polite disagreement:",
      words: ["your", "point.", "see", "I"],
      answer: ["I", "see", "your", "point."],
      hintTa: "“I see…” என்று தொடங்குங்கள்.",
      hintEn: "Start with “I see…”.",
    },
    speakingPrompt: {
      promptTa: "ஆன்லைன் கற்றல் பற்றி உங்கள் கருத்தை ஒரு வாக்கியத்தில் சொல்லுங்கள்.",
      promptEn: "Share one opinion about learning online in a single clear sentence.",
      sampleAnswer: "From my perspective, learning online works best when we practice speaking daily.",
    },
  },
];

export const SEED_SCENARIOS: SeedScenario[] = [
  {
    slug: "job-interview",
    level: "beginner",
    order: 1,
    titleTa: "வேலை நேர்காணலில்",
    titleEn: "At a job interview",
    contextTa: "நேர்காணல் எடுப்பவர் உங்களை அறிமுகம் செய்யக் கேட்கிறார். நம்பிக்கையுடன் 1–2 வாக்கியங்கள் சொல்லுங்கள்.",
    contextEn: "The interviewer asks you to introduce yourself. Answer warmly in 1–2 clear sentences.",
    interlocutorRole: "Interviewer",
    openerEn: "Good morning! Please tell me a little about yourself.",
    openerTa: "காலை வணக்கம்! உங்களைப் பற்றிச் சுருக்கமாகச் சொல்லுங்கள்.",
    modelAnswer: "My name is Bala. I am a graduate with strong communication skills, and I am excited to grow in this role.",
    tipTa: "“Myself Bala” என்பதைத் தவிர்த்து, “My name is…” என்று தொடங்குங்கள்.",
    tipEn: "Avoid “Myself [Name]”. Begin with “My name is…” or “I am…”.",
    keywords: ["name", "am", "work", "experience", "graduate", "skills", "study", "role"],
  },
  {
    slug: "restaurant-order",
    level: "intermediate",
    order: 2,
    titleTa: "உணவகத்தில் ஆர்டர் செய்தல்",
    titleEn: "At a restaurant",
    contextTa: "உங்களுக்கு மசாலா தோசை மற்றும் காபி வேண்டும். மரியாதையாக ஆர்டர் செய்யுங்கள்.",
    contextEn: "Order a masala dosa and a filter coffee politely.",
    interlocutorRole: "Server",
    openerEn: "Welcome! What would you like to order today?",
    openerTa: "வருக! இன்று நீங்கள் என்ன ஆர்டர் செய்ய விரும்புகிறீர்கள்?",
    modelAnswer: "I would like a masala dosa and a filter coffee, please.",
    tipTa: "“I want” என்பதை விட “I would like…, please.” மென்மையானது.",
    tipEn: "Use “I would like…, please.” instead of “I want…”.",
    keywords: ["would like", "dosa", "coffee", "please", "order"],
  },
  {
    slug: "bank-support-call",
    level: "pro",
    order: 3,
    titleTa: "வங்கி வாடிக்கையாளர் அழைப்பு",
    titleEn: "Bank support call",
    contextTa: "உங்கள் கணக்கில் தவறான கட்டணம் வசூலிக்கப்பட்டுள்ளது. தெளிவாகவும் மரியாதையாகவும் விளக்குங்கள்.",
    contextEn: "You noticed an incorrect charge on your account. Explain calmly and politely.",
    interlocutorRole: "Support Agent",
    openerEn: "Thank you for calling support. How may I assist you today?",
    openerTa: "அழைத்ததற்கு நன்றி. இன்று நான் உங்களுக்கு எப்படி உதவ முடியும்?",
    modelAnswer: "Hello, I noticed an incorrect charge on my account yesterday. Could you please check and help me resolve it?",
    tipTa: "பிரச்சினையைச் சொல்லிவிட்டு “Could you please check…” என்று கேளுங்கள்.",
    tipEn: "State the issue calmly, then ask “Could you please check…”.",
    keywords: ["charge", "account", "incorrect", "wrong", "check", "please", "could"],
  },
  {
    slug: "buying-a-shirt",
    level: "beginner",
    order: 4,
    titleTa: "கடையில் சட்டை வாங்குதல்",
    titleEn: "Buying a shirt",
    contextTa: "கடைக்காரரிடம் நீல நிறச் சட்டையைக் காட்டக் கேளுங்கள்.",
    contextEn: "Politely ask the shopkeeper to show you a blue shirt.",
    interlocutorRole: "Shopkeeper",
    openerEn: "Hello! Are you looking for something special today?",
    openerTa: "வணக்கம்! இன்று ஏதேனும் குறிப்பாகத் தேடுகிறீர்களா?",
    modelAnswer: "Could you please show me a blue shirt in medium size?",
    tipTa: "“Show me” என்பதை விட “Could you please show me…” மரியாதையானது.",
    tipEn: "Soften “Show me” with “Could you please show me…”.",
    keywords: ["shirt", "blue", "show", "size", "could", "please"],
  },
];

export const BEFORE_AFTER_SAMPLES = [
  {
    id: "sample-1",
    labelTa: "முதல் நாள் அறிமுகம்",
    labelEn: "Day 1 — Introduction",
    beforeText: "Myself Arun. I am from Salem. I want job.",
    beforeDurationSec: 6,
    afterText: "My name is Arun, and I am from Salem. I am looking forward to this opportunity.",
    afterDurationSec: 7,
    improvementTa: "“Myself” → “My name is” மற்றும் “I want” → இயல்பான தொழில்முறை வடிவம்.",
    improvementEn: "Replaced “Myself” with “My name is” and softened the phrasing.",
  },
  {
    id: "sample-2",
    labelTa: "வாரம் 2 — கோரிக்கை",
    labelEn: "Week 2 — Polite request",
    beforeText: "Give me blue shirt, medium size.",
    beforeDurationSec: 4,
    afterText: "Could you please show me a blue shirt in medium size?",
    afterDurationSec: 5,
    improvementTa: "மரியாதையான “Could you please” மற்றும் “a” சேர்க்கப்பட்டது.",
    improvementEn: "Added “Could you please” and the article “a”.",
  },
];
