import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { PLACEMENT_QUESTIONS } from "../src/lib/content-data";

const prisma = new PrismaClient();

const SEED_12_LESSONS = [
  // BEGINNER (3)
  {
    slug: "introducing-yourself",
    title: "Introducing Yourself",
    titleTamil: "உங்களை அறிமுகம் செய்தல்",
    difficultyLevel: "BEGINNER",
    cefrLevel: "A1",
    orderIndex: 1,
    isFree: true,
    descriptionEn: "Share your name, city, and greet someone warmly without 'Myself'.",
    descriptionTa: "முதல் சந்திப்பில் நம்பிக்கையுடன் பெயர் மற்றும் ஊரைச் சொல்வது எப்படி.",
    durationMin: 4,
  },
  {
    slug: "polite-requests",
    title: "Asking Politely",
    titleTamil: "மரியாதையாகக் கேட்பது",
    difficultyLevel: "BEGINNER",
    cefrLevel: "A1",
    orderIndex: 2,
    isFree: true,
    descriptionEn: "Use 'Could you please…' and 'I would like…' in daily life.",
    descriptionTa: "'Give me'க்குப் பதிலாக 'Could you please…' பயன்படுத்தப் பழகுங்கள்.",
    durationMin: 4,
  },
  {
    slug: "numbers-and-time",
    title: "Time, Prices & Directions",
    titleTamil: "நேரம், விலை & வழி கேட்டல்",
    difficultyLevel: "BEGINNER",
    cefrLevel: "A2",
    orderIndex: 3,
    isFree: true,
    descriptionEn: "Ask how much things cost and where the bus stand is.",
    descriptionTa: "விலை மற்றும் வழியைத் தெளிவாகக் கேட்கும் எளிய வாக்கியங்கள்.",
    durationMin: 5,
  },
  // INTERMEDIATE (3)
  {
    slug: "talking-about-yesterday",
    title: "Talking About Yesterday",
    titleTamil: "நேற்று நடந்ததைச் சொல்லுதல்",
    difficultyLevel: "INTERMEDIATE",
    cefrLevel: "B1",
    orderIndex: 4,
    isFree: true,
    descriptionEn: "Use past-tense verbs like went, bought, and saw effortlessly.",
    descriptionTa: "இறந்த கால வினைச்சொற்களை இயல்பாகப் பயன்படுத்துவது எப்படி.",
    durationMin: 5,
  },
  {
    slug: "restaurant-conversations",
    title: "Ordering at a Restaurant",
    titleTamil: "உணவக உரையாடல்",
    difficultyLevel: "INTERMEDIATE",
    cefrLevel: "B1",
    orderIndex: 5,
    isFree: true,
    descriptionEn: "Order food, ask for recommendations, and request the bill.",
    descriptionTa: "உணவு ஆர்டர் செய்யவும் பில் கேட்கவும் உதவும் வாக்கியங்கள்.",
    durationMin: 5,
  },
  {
    slug: "doctor-and-health",
    title: "Describing How You Feel",
    titleTamil: "உடல்நிலையை விளக்குதல்",
    difficultyLevel: "INTERMEDIATE",
    cefrLevel: "B1",
    orderIndex: 6,
    isFree: false,
    descriptionEn: "Explain symptoms clearly at a clinic or pharmacy.",
    descriptionTa: "மருத்துவரிடம் உங்கள் உடல்நிலையைத் தெளிவாகக் கூறுவது.",
    durationMin: 5,
  },
  // PRO (3)
  {
    slug: "formal-phone-calls",
    title: "Formal Phone Calls",
    titleTamil: "முறையான தொலைபேசி உரையாடல்",
    difficultyLevel: "PRO",
    cefrLevel: "B2",
    orderIndex: 7,
    isFree: true,
    descriptionEn: "Handle work calls and follow-ups with crisp, polite phrasing.",
    descriptionTa: "அலுவலக அழைப்புகளில் தெளிவாகவும் மரியாதையாகவும் பேசுவது.",
    durationMin: 5,
  },
  {
    slug: "job-interview-basics",
    title: "Answering Interview Questions",
    titleTamil: "வேலை நேர்காணல் பதில்கள்",
    difficultyLevel: "PRO",
    cefrLevel: "B2",
    orderIndex: 8,
    isFree: false,
    descriptionEn: "Structure strengths and experience using present–past–future.",
    descriptionTa: "உங்கள் அனுபவத்தையும் பலத்தையும் நம்பிக்கையுடன் விளக்குங்கள்.",
    durationMin: 6,
  },
  {
    slug: "polite-disagreement",
    title: "Disagreeing Politely at Work",
    titleTamil: "மரியாதையாக மாற்றுக் கருத்து சொல்வது",
    difficultyLevel: "PRO",
    cefrLevel: "B2",
    orderIndex: 9,
    isFree: false,
    descriptionEn: "Push back constructively without sounding blunt.",
    descriptionTa: "சக ஊழியர்களிடம் மென்மையாக மாற்றுக் கருத்தை முன்வைப்பது.",
    durationMin: 6,
  },
  // FLUENCY (3)
  {
    slug: "expressing-opinions",
    title: "Expressing Clear Opinions",
    titleTamil: "கருத்துக்களைத் தெளிவாகச் சொல்லுதல்",
    difficultyLevel: "FLUENCY",
    cefrLevel: "C1",
    orderIndex: 10,
    isFree: true,
    descriptionEn: "Present nuanced viewpoints calmly in meetings and panels.",
    descriptionTa: "சந்திப்புகளில் சரளமாக உங்கள் கருத்தை முன்வைப்பது.",
    durationMin: 6,
  },
  {
    slug: "storytelling-flow",
    title: "Natural Storytelling & Tone",
    titleTamil: "இயல்பான கதை சொல்லல்",
    difficultyLevel: "FLUENCY",
    cefrLevel: "C1",
    orderIndex: 11,
    isFree: false,
    descriptionEn: "Connect ideas smoothly using transitions and pacing.",
    descriptionTa: "இணைப்புச் சொற்கள் மூலம் சரளமாகப் பேசப் பழகுதல்.",
    durationMin: 7,
  },
  {
    slug: "executive-updates",
    title: "Concise Leadership Updates",
    titleTamil: "சுருக்கமான தலைமைத்துவ உரை",
    difficultyLevel: "FLUENCY",
    cefrLevel: "C1",
    orderIndex: 12,
    isFree: false,
    descriptionEn: "Deliver crisp, high-trust summaries under pressure.",
    descriptionTa: "குறைந்த நேரத்தில் தெளிவான முடிவுகளையும் தகவலையும் கூறுவது.",
    durationMin: 7,
  },
];

const SEED_3_SCENARIOS = [
  {
    slug: "job-interview",
    title: "At a job interview",
    titleTamil: "வேலை நேர்காணலில்",
    level: "BEGINNER",
    situationPrompt:
      "The interviewer asks you to introduce yourself. Answer warmly in 1–2 clear sentences.",
    situationPromptTamil:
      "நேர்காணல் எடுப்பவர் உங்களை அறிமுகம் செய்யக் கேட்கிறார். நம்பிக்கையுடன் 1–2 வாக்கியங்கள் சொல்லுங்கள்.",
    interlocutorRole: "Interviewer",
    openerEn: "Good morning! Please tell me a little about yourself.",
    openerTa: "காலை வணக்கம்! உங்களைப் பற்றிச் சுருக்கமாகச் சொல்லுங்கள்.",
    sampleResponsesJson: JSON.stringify([
      "My name is Bala. I am a graduate with strong teamwork skills, and I am excited about this role.",
      "I am Priya from Chennai, and I enjoy solving practical problems.",
    ]),
  },
  {
    slug: "restaurant-order",
    title: "At a restaurant",
    titleTamil: "உணவகத்தில் ஆர்டர் செய்தல்",
    level: "INTERMEDIATE",
    situationPrompt: "Order a masala dosa and a filter coffee politely.",
    situationPromptTamil:
      "உங்களுக்கு மசாலா தோசை மற்றும் காபி வேண்டும். மரியாதையாக ஆர்டர் செய்யுங்கள்.",
    interlocutorRole: "Server",
    openerEn: "Welcome! What would you like to order today?",
    openerTa: "வருக! இன்று நீங்கள் என்ன ஆர்டர் செய்ய விரும்புகிறீர்கள்?",
    sampleResponsesJson: JSON.stringify([
      "I would like a masala dosa and a filter coffee, please.",
      "Could I please have a masala dosa and a cup of coffee?",
    ]),
  },
  {
    slug: "bank-support-call",
    title: "Bank support call",
    titleTamil: "வங்கி வாடிக்கையாளர் அழைப்பு",
    level: "PRO",
    situationPrompt:
      "You noticed an incorrect charge on your account. Explain calmly and politely.",
    situationPromptTamil:
      "உங்கள் கணக்கில் தவறான கட்டணம் வசூலிக்கப்பட்டுள்ளது. தெளிவாகவும் மரியாதையாகவும் விளக்குங்கள்.",
    interlocutorRole: "Support Agent",
    openerEn: "Thank you for calling support. How may I assist you today?",
    openerTa: "அழைத்ததற்கு நன்றி. இன்று நான் உங்களுக்கு எப்படி உதவ முடியும்?",
    sampleResponsesJson: JSON.stringify([
      "Hello, I noticed an incorrect charge on my account yesterday. Could you please check it?",
      "Good morning, this is Bala speaking. I need help with a wrong charge on my card.",
    ]),
  },
];

async function main() {
  console.log("Seeding Pesalam operational database...");

  // 1. Languages
  const enLang = await prisma.language.upsert({
    where: { code: "en" },
    update: {},
    create: { code: "en", name: "English" },
  });
  await prisma.language.upsert({
    where: { code: "ta" },
    update: {},
    create: { code: "ta", name: "Tamil" },
  });

  // 2. Demo User
  const demoPasswordHash = await bcrypt.hash("pesalam123", 10);
  const demoUser = await prisma.user.upsert({
    where: { email: "learner@pesalam.app" },
    update: {},
    create: {
      email: "learner@pesalam.app",
      name: "Bala",
      passwordHash: demoPasswordHash,
      nativeLanguage: "Tamil",
      currentLevel: "BEGINNER",
      subscriptionStatus: "FREE",
      streak: 3,
      totalMinutes: 42,
      todayMinutes: 4,
      dailyGoalMinutes: 10,
      lastActiveDate: new Date().toISOString().slice(0, 10),
    },
  });

  // 3. Lessons (3 per level = 12)
  for (const lesson of SEED_12_LESSONS) {
    await prisma.lesson.upsert({
      where: { slug: lesson.slug },
      update: {
        title: lesson.title,
        titleTamil: lesson.titleTamil,
        difficultyLevel: lesson.difficultyLevel,
        cefrLevel: lesson.cefrLevel,
        isFree: lesson.isFree,
        orderIndex: lesson.orderIndex,
      },
      create: {
        slug: lesson.slug,
        title: lesson.title,
        titleTamil: lesson.titleTamil,
        languageId: enLang.id,
        difficultyLevel: lesson.difficultyLevel,
        cefrLevel: lesson.cefrLevel,
        isFree: lesson.isFree,
        orderIndex: lesson.orderIndex,
        contentJson: JSON.stringify({
          descriptionEn: lesson.descriptionEn,
          descriptionTa: lesson.descriptionTa,
          durationMin: lesson.durationMin,
        }),
      },
    });
  }

  // 4. Scenarios (3)
  for (const s of SEED_3_SCENARIOS) {
    await prisma.scenario.upsert({
      where: { slug: s.slug },
      update: {
        title: s.title,
        titleTamil: s.titleTamil,
        level: s.level,
        situationPrompt: s.situationPrompt,
        situationPromptTamil: s.situationPromptTamil,
        sampleResponsesJson: s.sampleResponsesJson,
      },
      create: s,
    });
  }

  // 5. Placement Questions (12)
  for (const q of PLACEMENT_QUESTIONS) {
    await prisma.placementQuestion.upsert({
      where: { code: q.code },
      update: {
        kind: q.kind,
        difficulty: q.difficulty,
        order: q.order,
        promptTa: q.promptTa ?? null,
        promptEn: q.promptEn,
        contextAudio: q.contextAudio ?? null,
        optionsJson: q.options ? JSON.stringify(q.options) : null,
        correctIndex: q.correctIndex ?? null,
        acceptedJson: q.accepted ? JSON.stringify(q.accepted) : null,
        keywordsJson: q.keywords ? JSON.stringify(q.keywords) : null,
        requiresPolite: q.requiresPolite ?? false,
        explanationTa: q.explanationTa ?? null,
        explanationEn: q.explanationEn ?? null,
      },
      create: {
        code: q.code,
        kind: q.kind,
        difficulty: q.difficulty,
        order: q.order,
        promptTa: q.promptTa ?? null,
        promptEn: q.promptEn,
        contextAudio: q.contextAudio ?? null,
        optionsJson: q.options ? JSON.stringify(q.options) : null,
        correctIndex: q.correctIndex ?? null,
        acceptedJson: q.accepted ? JSON.stringify(q.accepted) : null,
        keywordsJson: q.keywords ? JSON.stringify(q.keywords) : null,
        requiresPolite: q.requiresPolite ?? false,
        explanationTa: q.explanationTa ?? null,
        explanationEn: q.explanationEn ?? null,
      },
    });
  }

  console.log(
    `Seed complete: user=${demoUser.email}, 2 languages, ${SEED_12_LESSONS.length} lessons (3/level), ${SEED_3_SCENARIOS.length} scenarios, ${PLACEMENT_QUESTIONS.length} placement questions.`
  );
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
