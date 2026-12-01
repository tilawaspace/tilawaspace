/* Demo data for local development. Run: npm run db:seed */
import fs from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

if (fs.existsSync(".env")) process.loadEnvFile(".env");
const prisma = new PrismaClient();
const PASSWORD = "password123";

/** Write a short placeholder WAV tone so demo recitation posts have playable media. */
function placeholderAudio(name: string, freq: number) {
  const dir = path.resolve(process.env.UPLOAD_DIR ?? "uploads");
  fs.mkdirSync(dir, { recursive: true });
  const rate = 8000, secs = 2, n = rate * secs;
  const buf = Buffer.alloc(44 + n * 2);
  buf.write("RIFF", 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write("WAVE", 8); buf.write("fmt ", 12);
  buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22); buf.writeUInt32LE(rate, 24);
  buf.writeUInt32LE(rate * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write("data", 36); buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) buf.writeInt16LE(Math.round(Math.sin((2 * Math.PI * freq * i) / rate) * 3000 * Math.min(1, (n - i) / 2000)), 44 + i * 2);
  fs.writeFileSync(path.join(dir, name), buf);
  return `/uploads/${name}`;
}

async function main() {
  // Used by deployments: only seed a fresh, empty database — never wipe real data.
  if (process.argv.includes("--if-empty") && (await prisma.user.count()) > 0) {
    // Hosts without a persistent disk lose uploaded files on redeploy: restore the demo audio files.
    placeholderAudio("demo-recitation-1.wav", 220);
    placeholderAudio("demo-recitation-2.wav", 262);
    console.log("Database already has users — skipping demo seed (demo audio files restored).");
    return;
  }
  console.log("Resetting demo data…");
  await prisma.user.deleteMany({});
  const passwordHash = await bcrypt.hash(PASSWORD, 10);
  const mk = (data: Parameters<typeof prisma.user.create>[0]["data"]) =>
    prisma.user.create({ data: { passwordHash, emailVerifiedAt: new Date(), notificationPrefs: { create: {} }, ...data } as never });

  const admin = await mk({ email: "admin@tilawaspace.com", username: "admin", displayName: "Tilawa Admin", role: "ADMIN", locale: "en", country: "Saudi Arabia" });
  const ahmad = await mk({
    email: "ahmad@example.com", username: "sheikh_ahmad", displayName: "الشيخ أحمد", gender: "MALE",
    country: "Egypt", city: "Cairo", bio: "حافظ ومجاز في رواية حفص عن عاصم، أعلّم التجويد منذ ١٥ عامًا.",
    languages: ["Arabic", "English"], isTeacher: true, isVerified: true, showContact: true, contactEmail: "ahmad@example.com",
    teacherProfile: { create: {
      headline: "Hifz & Tajweed teacher — Ijazah in Hafs 'an 'Asim", specializations: ["HIFZ", "TAJWEED", "IJAZAH"],
      teachingModes: ["ONLINE", "IN_PERSON"], teachingLanguages: ["Arabic", "English"], ageGroups: ["TEENS", "ADULTS"],
      isFree: false, priceMin: 10, priceMax: 20, currency: "USD", experienceYears: 15, isVerified: true,
      qualifications: "Ijazah in Hafs 'an 'Asim; Al-Azhar graduate.", availability: "Sun–Thu, 4pm–9pm (Cairo time)",
    } },
  });
  const maryam = await mk({
    email: "maryam@example.com", username: "ustadha_maryam", displayName: "Ustadha Maryam", gender: "FEMALE",
    country: "United Kingdom", city: "London", bio: "Teaching children and sisters Quran reading and memorization.",
    languages: ["English", "Arabic", "Urdu"], isTeacher: true, locale: "en",
    teacherProfile: { create: {
      headline: "Children's Quran & Noorani Qaida", specializations: ["CHILDREN", "BEGINNERS", "HIFZ"],
      teachingModes: ["ONLINE", "HOME_VISIT"], teachingLanguages: ["English", "Urdu"], ageGroups: ["CHILDREN"],
      isFree: true, experienceYears: 6,
    } },
  });
  const center = await mk({
    email: "center@example.com", username: "noor_center", displayName: "مركز النور لتحفيظ القرآن", accountType: "INSTITUTION",
    country: "Saudi Arabia", city: "Riyadh", bio: "مركز لتحفيظ القرآن الكريم للبنين والبنات.", isVerified: true,
    institutionProfile: { create: { address: "حي النخيل، الرياض", website: "https://example.org", programs: "حلقات تحفيظ مسائية، دورات تجويد، برنامج الإجازة", registrationInfo: "التسجيل مفتوح لجميع الأعمار", isVerified: true } },
  });
  const omar = await mk({ email: "omar@example.com", username: "omar", displayName: "Omar Hassan", country: "Jordan", city: "Amman", languages: ["Arabic"], gender: "MALE" });
  const fatima = await mk({ email: "fatima@example.com", username: "fatima", displayName: "فاطمة", country: "Morocco", city: "Casablanca", gender: "FEMALE" });
  const yusuf = await mk({ email: "yusuf@example.com", username: "yusuf", displayName: "Yusuf Ali", country: "United Kingdom", city: "London", locale: "en", gender: "MALE" });

  // Follows
  for (const [a, b] of [[omar, ahmad], [fatima, ahmad], [yusuf, maryam], [yusuf, ahmad], [omar, center], [ahmad, center], [fatima, omar]] as const)
    await prisma.follow.create({ data: { followerId: a.id, followingId: b.id } });

  // Posts
  const rec1 = await prisma.post.create({ data: {
    authorId: omar.id, type: "RECITATION", content: "تلاوتي لسورة الملك، أرجو ملاحظاتكم على التجويد 🌿 (ملف صوتي تجريبي)",
    mediaUrl: placeholderAudio("demo-recitation-1.wav", 220), mediaKind: "AUDIO", surahNumber: 67, ayahFrom: 1, ayahTo: 10, evaluationEnabled: true, language: "ar",
  } });
  const rec2 = await prisma.post.create({ data: {
    authorId: yusuf.id, type: "RECITATION", content: "My first attempt at Surah Al-Fatihah — please be kind! (demo audio)",
    mediaUrl: placeholderAudio("demo-recitation-2.wav", 262), mediaKind: "AUDIO", surahNumber: 1, ayahFrom: 1, ayahTo: 7, evaluationEnabled: true, language: "en",
  } });
  await prisma.post.createMany({ data: [
    { authorId: fatima.id, type: "ACHIEVEMENT", content: "الحمد لله، أتممت اليوم حفظ جزء عمّ كاملًا ✨", surahNumber: 78, language: "ar" },
    { authorId: ahmad.id, type: "TEACHING_AD", content: "بدء حلقة جديدة لتعليم أحكام النون الساكنة والتنوين أونلاين، كل أحد وثلاثاء. للتسجيل راسلوني.", language: "ar" },
    { authorId: center.id, type: "ANNOUNCEMENT", content: "فتح باب التسجيل في الحلقات المسائية للفصل القادم. الأماكن محدودة.", language: "ar" },
    { authorId: maryam.id, type: "TEXT", content: "Tip for parents: 10 minutes of daily revision beats one long session a week. Consistency is everything.", language: "en" },
  ] });

  // Evaluations
  await prisma.recitationEvaluation.create({ data: { postId: rec1.id, evaluatorId: ahmad.id, pronunciation: 4, tajweed: 4, makharij: 3, fluency: 5, memorization: 5, overall: 4, isTeacherReview: true, comment: "ما شاء الله، انتبه لمخرج حرف الضاد، وأحسنت في المدود." } });
  await prisma.recitationEvaluation.create({ data: { postId: rec1.id, evaluatorId: fatima.id, pronunciation: 5, tajweed: 4, makharij: 4, fluency: 5, memorization: 5, overall: 5, comment: "تلاوة جميلة، بارك الله فيك" } });
  await prisma.recitationEvaluation.create({ data: { postId: rec2.id, evaluatorId: maryam.id, pronunciation: 3, tajweed: 3, makharij: 3, fluency: 4, memorization: 5, overall: 4, comment: "Great start! Work on elongating the madd in 'ad-daalleen'." } });
  await prisma.like.createMany({ data: [{ userId: ahmad.id, postId: rec1.id }, { userId: fatima.id, postId: rec1.id }, { userId: maryam.id, postId: rec2.id }] });
  await prisma.post.update({ where: { id: rec1.id }, data: { likeCount: 2 } });
  await prisma.post.update({ where: { id: rec2.id }, data: { likeCount: 1 } });
  await prisma.comment.create({ data: { postId: rec1.id, authorId: fatima.id, content: "ما شاء الله تبارك الله" } });
  await prisma.post.update({ where: { id: rec1.id }, data: { commentCount: 1 } });

  // Reviews
  await prisma.review.createMany({ data: [
    { targetId: ahmad.id, authorId: omar.id, rating: 5, comment: "معلم صبور ومتقن، جزاه الله خيرًا" },
    { targetId: ahmad.id, authorId: fatima.id, rating: 5 },
    { targetId: maryam.id, authorId: yusuf.id, rating: 4, comment: "My kids love her classes." },
    { targetId: center.id, authorId: omar.id, rating: 5 },
  ] });

  // Opportunities
  await prisma.opportunity.createMany({ data: [
    { authorId: center.id, type: "REGISTRATION", title: "التسجيل في حلقات التحفيظ المسائية", description: "حلقات يومية بعد العصر للأعمار ٧–١٥ سنة.", isFree: true, country: "Saudi Arabia", city: "Riyadh", language: "Arabic", ageGroup: "CHILDREN" },
    { authorId: ahmad.id, type: "ONLINE_COURSE", title: "دورة تجويد متقدمة أونلاين", description: "١٢ درسًا في أحكام التجويد مع تطبيق عملي.", isFree: false, isOnline: true, language: "Arabic" },
    { authorId: maryam.id, type: "FREE_CLASS", title: "Free weekend Qaida class for kids", description: "Saturday mornings online, ages 5–9.", isFree: true, isOnline: true, country: "United Kingdom", language: "English", ageGroup: "CHILDREN" },
  ] });

  // Teacher workspace for Sheikh Ahmad
  const group = await prisma.studentGroup.create({ data: { teacherId: ahmad.id, name: "حلقة المساء", description: "مستوى متوسط" } });
  const eOmar = await prisma.enrollment.create({ data: { teacherId: ahmad.id, studentId: omar.id, studentName: omar.displayName, groupId: group.id, status: "ACTIVE", joinedAt: new Date(), memorizationTarget: "جزء تبارك" } });
  const eOffline = await prisma.enrollment.create({ data: { teacherId: ahmad.id, studentName: "عبدالله محمد", guardianName: "محمد", guardianContact: "+20 100 000 0000", groupId: group.id, status: "ACTIVE", joinedAt: new Date(), memorizationTarget: "جزء عمّ", privateNotes: "يحتاج تشجيعًا على المراجعة" } });
  await prisma.enrollment.create({ data: { teacherId: ahmad.id, studentId: fatima.id, studentName: fatima.displayName, status: "INVITED" } });

  const day = 24 * 3600 * 1000;
  const past = await prisma.lesson.create({ data: { teacherId: ahmad.id, title: "مراجعة سورة الملك", startsAt: new Date(Date.now() - 2 * day), groupId: group.id, status: "DONE" } });
  await prisma.lesson.create({ data: { teacherId: ahmad.id, title: "حفظ سورة القلم", startsAt: new Date(Date.now() + day), groupId: group.id, recurrence: "WEEKLY", onlineUrl: "https://meet.example.com/halaqa" } });
  await prisma.attendance.createMany({ data: [{ lessonId: past.id, enrollmentId: eOmar.id, status: "PRESENT" }, { lessonId: past.id, enrollmentId: eOffline.id, status: "LATE" }] });
  await prisma.assessment.createMany({ data: [
    { enrollmentId: eOmar.id, type: "DAILY", memorization: 9, recitation: 8, tajweed: 7, revision: 8, commitment: 9, comment: "حفظ متقن" },
    { enrollmentId: eOffline.id, type: "DAILY", memorization: 7, recitation: 7, tajweed: 6, revision: 5, commitment: 8 },
  ] });
  await prisma.memorizationProgress.createMany({ data: [
    { enrollmentId: eOmar.id, kind: "NEW", surahNumber: 67, ayahFrom: 1, ayahTo: 15 },
    { enrollmentId: eOmar.id, kind: "REVISION", surahNumber: 78, ayahFrom: 1, ayahTo: 40 },
    { enrollmentId: eOffline.id, kind: "NEW", surahNumber: 87, ayahFrom: 1, ayahTo: 19 },
  ] });

  console.log(`Seeded. Log in with any of: admin, sheikh_ahmad, ustadha_maryam, noor_center, omar, fatima, yusuf — password "${PASSWORD}"`);
  void admin;
}

main().finally(() => prisma.$disconnect());
