# Domain research: Islamic education for a UK evening or weekend madrasah, ages 5 to 16

Linked facts were retrieved and read. "Practice" is my own knowledge of how madrasahs work, with no source retrieved, so the reviewing teacher should confirm it. "Not confirmed" means I looked and could not verify it. Age bands: A 5 to 7, B 8 to 10, C 11 to 13, D 14 to 16. Flags: M madhhab differences, S sect or theology-school differences, V variants (Qaida edition, recitation tradition), T teacher-led (hidden from the student app until the teacher assigns it).

## What changes the spec

1. Reading, Tajweed and hifz are oral, one-to-one and level-based. Progress moves only on a teacher's listening result, so those results are first-class records, not an add-on to quizzes.
2. No national syllabus exists. The taxonomy in section 2 (9 subjects, 53 topics) is an editable seed.
3. Fiqh, salah duas and some aqeedah differ by madhhab or sect, and communities start Ramadan and Eid on different days. Ship a neutral core with a tradition tag, and let the madrasah set moon-dependent dates.
4. Quran text loads unchanged from one verified file by surah and ayah. Nobody types or generates it, agents included.
5. Ranking every child in public clashes with the Islamic concern about showing off and the ICO's nudge standard. Use class boards, top five plus "you", effort boards and a class goal.
6. The adaptive curriculum is profiling in law: explainable, teacher-overridable, inside the app.
7. No photos or faces on avatars and badges, and the app is silent by default.

## 1. The setting today (UK)

| Aspect | What I found | Use in the spec |
|---|---|---|
| Hours | Weekday sessions cluster around 5 to 7pm: [Green Lane Masjid](https://greenlanemasjid.org/?p=8214) runs Monday to Thursday, hifdh to 7.30pm. [Al-Hikmah](https://sites.google.com/alhikmah.uk/al-hikmah-school/weekend-school) in Acton runs Saturday 10am to 1pm for ages 5 to 17. A [Sunday boys' hifdh class](https://www.zeffy.com/en-GB/ticketing/madrasah-weekend-tuition-may-july--26) ran 10 to 11am as an eight-session block. About 3 to 10 hours a week (my arithmetic). | Demo timetable: two weekday evenings 5.00 to 6.30pm, Saturday 10.00 to 12.30. |
| Grouping | Mixed ages are common and many madrasahs have little formal curriculum ([Beacon Mosque handbook](https://beaconmosque.com/?p=743)). Qaida, Juz 'Amma and tajweed-based Quran are core ([Wimbledon Mosque](https://dev2.wimbledonmosque.org/education/children-quran-classes-madresa)). Some classes are labelled by gender. Practice: in reading and hifz, children sit by level, not age. | A class has a level and an optional audience label (boys, girls, mixed). A student can change level without changing class. |
| Size and scale | Green Lane caps Islamic Studies groups at 25. Masjid Al-Falaah (Handsworth) reports up to 120 children in eight classes (page not kept). An [editorial](https://islamicacademy.ac.uk/journals/Journal-25%20%283%264%29%20pdf/1Editorial1-4.pdf) says up to 250,000 pupils at about 2,000 UK madrasahs, ages 4 to 15 (not a census). | Demo classes of 12 to 15. |
| Teachers | Not confirmed. Practice: imams, huffaz, alims and alimahs, volunteers; part-time, high turnover. | Marking a child takes two or three taps. |
| Terms | School terms or blocks of about eight sessions (a "summer semester" at [Madinah College](https://madinahcollege.uk/madrasah)); some run all year. Practice: shorter hours in Ramadan, and Ramadan and Eid move about 11 days earlier each year. | A Term record with madrasah-set dates. Never hard-code moon-dependent dates. |
| Records and parents | [IBEAMS](https://ibeuk.org/) (attendance, fees, parent messaging; homework "under development"), [OurMadrasah](https://ourmadrasah.pages.dev/) (private beta; attendance, assessments, report cards), MadrasaSIMS (hifz tracker, parent portal; one blog's claim) and [QuranRecord](https://en.dailypakistan.com.pk/15-Nov-2024/quranrecord-for-mosque-madrassa-and-quran-students) (daily recitation log) exist. All are vendor claims, and I found no student-facing curriculum or gamification. Paper cards, WhatsApp and spreadsheets: not confirmed, though widely assumed. | The student experience is the gap. Offer a printable termly report as the parent channel. |

Elsewhere (general knowledge, unsourced): the US also uses 13 as its online-consent line (COPPA); South Asia and South Africa run daily after-school maktab hours; Malaysia has state-run KAFA classes; Indonesia teaches reading with the Iqro' method.

## 2. Seed taxonomy

Each node has a slug, English name, Arabic name and transliteration where useful, band, flags and review status. Content and homework carry one to three subtopic tags, and the heatmap and curriculum read the same tags. Reading, Tajweed and Hifz use levels (L1 Qaida, L2 Quran with Juz 'Amma, L3 full Quran), not ages.

Basis: [Safar Academy's](https://ielc.learnworlds.com/blog/safar-publications) four linked series (Learn about Islam, Learn to Read, Learn by Heart, Learn Arabic; Books 1 to 6 for primary, [Textbook 7](https://dsbooks.com.au/collections/everything/products/islamic-studies-7-learn-about-islam-series-textbook-1) for ages 11 and up) and the programmes in section 1. I could not retrieve contents pages for Safar, An-Nasihah, IQRA or Ta'limul Haq (not confirmed), so the reviewing teacher must map these topics to the madrasah's real books.

**1. Qaida to Quran** (levels, any age)

| Topic | Subtopics | Band | Flag |
|---|---|---|---|
| Letters and sounds | alphabet in order; shapes (start, middle, end); confusable letters; heavy and light sounds | L1 | V |
| Short vowels and signs | fathah, kasrah, dammah; tanween; sukoon; shaddah | L1 | V |
| Joined letters and words | joining letters; short words; reading a line unaided | L1 | |
| Long vowels and special letters | madd letters; leen letters; "al" with sun and moon letters; small marks | L1 | V |
| Reading the Mushaf | Juz 'Amma; the next juz; Al-Fatihah and the start of Al-Baqarah; completing the Quran (khatm) | L2 to L3 | V |

**2. Tajweed** (L2 to L3, usually from age 8)

| Topic | Subtopics | Band | Flag |
|---|---|---|---|
| Where letters come from (makharij) | throat; tongue; lips; nose and ghunnah; confusable pairs | L2 | |
| Qualities of letters (sifat) | heavy and light; qalqalah; the lam in "Allah"; the ra | L2 | |
| Noon sakinah and tanween | izhar; idgham; iqlab; ikhfa | L2 | |
| Meem sakinah | ikhfa shafawi; idgham shafawi; izhar shafawi | L2 | |
| Lengthening (madd) | natural; connected; separated; necessary | L3 | V (counts vary) |
| Stopping and starting | where to stop; stop signs in the Mushaf; stopping on a word | L3 | |

**3. Hifz** (by surah group)

| Topic | Subtopics | Band |
|---|---|---|
| First surahs | Al-Fatihah; Al-Ikhlas; Al-Falaq; An-Nas | A |
| Juz 'Amma 108 to 111 | Al-Kawthar; Al-Kafirun; An-Nasr; Al-Masad | A to B |
| Juz 'Amma 105 to 107 | Al-Fil; Quraysh; Al-Ma'un | B |
| Juz 'Amma 100 to 104 | Al-'Adiyat; Al-Qari'ah; At-Takathur; Al-'Asr; Al-Humazah | B |
| Juz 'Amma 91 to 99 | 91 to 95 (Ash-Shams to At-Tin); 96 to 99 (Al-'Alaq to Az-Zalzalah) | B to C |
| Juz 'Amma 78 to 90 | 86 to 90; 82 to 85; 78 to 81 | C |
| Beyond Juz 'Amma | Ayat al-Kursi (2:255); longer surahs the teacher picks; the next juz | C to D |
| Revision routines | sabqi; manzil; termly recital | all |

Starting at An-Nas and working back is common ([one tajweed site](https://www.abouttajweed.com/291103.htm)), but [another source](https://www.quransheikh.com/what-are-the-easiest-juz-to-memorise/) says no order is compulsory, so make the order a setting. The text is Hafs; Warsh communities exist (not confirmed).

**4. Arabic language**

| Topic | Subtopics | Band |
|---|---|---|
| Letters and handwriting | writing letters; joining in handwriting; writing your name; copying a word | A |
| Everyday words | family and home; body and school; colours and numbers; food and nature | A to B |
| Words we say in salah | what each part of the prayer means; words that repeat in Juz 'Amma; a few names of Allah | B to C |
| Nouns, verbs and particles | ism, fi'l, harf; masculine and feminine; singular, dual, plural; pronouns | C |
| Sentences | noun sentences; verb sentences; question words; short reading passages | C to D |

**5. Aqeedah (beliefs)**

| Topic | Subtopics | Band | Flag |
|---|---|---|---|
| Allah and tawhid | Allah is One; Allah creates and provides; a few of His names; loving and thanking Allah | A to B | |
| Pillars of Islam | shahadah; salah; zakah; sawm; hajj | A to B | |
| Articles of faith | angels; books; messengers; the Last Day; qadar | B to C | S |
| Life after death | death and the grave; the Day of Judgement; Jannah and Jahannam; accountability | B to D | |
| Allah's attributes in depth | names and their meanings; how we speak about Allah (teacher-led) | D | S, T |

Leave out practices that divide communities (for example mawlid, tawassul, bid'ah). Each madrasah's teachers cover them.

**6. Fiqh (worship and practice)**

| Topic | Subtopics | Band | Flag |
|---|---|---|---|
| Purification | clean and unclean; steps of wudu; what breaks wudu; ghusl; tayammum | A to C | M; ghusl T |
| Salah | five prayers and times; adhan and iqamah; conditions; how to pray, step by step; rak'ahs per prayer; Friday and Eid prayers | A to C | M |
| Fasting | what fasting is; what breaks it; who is excused; Zakat al-Fitr and Eid; voluntary fasts | B to C | M |
| Zakah and sadaqah | giving sadaqah; who gives and who receives zakah; nisab and sums | B to D | M |
| Hajj and Umrah | the Ka'bah and Makkah; Hajj steps in order; Umrah; Eid al-Adha and qurbani | B to D | M |
| Halal and honest living | food and drink; earning and spending honestly; respecting others' property | B to D | |

Commonly varying points: hand position, raising the hands in ruku', reciting behind the imam, saying "amin" aloud, Fajr qunut, witr, when Asr starts, and how Ramadan is sighted. Seed only the shared steps and write "pray as your teacher shows you" for the rest.

**7. Seerah, prophets and history**

| Topic | Subtopics | Band | Flag |
|---|---|---|---|
| Stories of the prophets | Adam and Nuh; Ibrahim and Isma'il; Yusuf; Musa; Yunus, Ayyub and Sulayman | A to C | |
| Early life of the Prophet Muhammad | birth and family; childhood; "al-Amin"; marriage to Khadijah | A to B | |
| Makkah years | first revelation; early Muslims and hardship; Abyssinia; Isra and Mi'raj | B to C | |
| Madinah years | the Hijrah; first mosque and brotherhood; Badr and Uhud; Hudaybiyyah and the conquest of Makkah; the Farewell Sermon | B to D | |
| Companions and caliphs | Abu Bakr; 'Umar; 'Uthman; 'Ali; women of early Islam | C to D | S |
| History and Muslims today | scholars and science; spread of Islam (overview); Muslims in Britain | C to D | |

**8. Hadith, akhlaq and adab**

| Topic | Subtopics | Band | Flag |
|---|---|---|---|
| Hadith basics | what a hadith is; the Sunnah; Bukhari and Muslim; respecting hadith | B to D | S |
| Hadith to learn | the Forty Hadith of Imam Nawawi in groups of five; one short hadith a week | C to D | S |
| Honesty and trust | truthfulness; promises; borrowing; honesty in exams | A to D | |
| Family and respect | parents; siblings; elders and teachers; neighbours | A to D | |
| Manners (adab) | salam; eating and drinking; mosque etiquette; kind speech and backbiting | A to D | |
| Patience and gratitude | anger; sabr; shukr; forgiveness | B to D | |
| Good citizens | online manners; bullying; caring for the environment; helping the community | C to D | |

**9. Duas and daily dhikr**

| Topic | Subtopics | Band | Flag |
|---|---|---|---|
| Dua basics | what dua is; manners of dua; ameen; asking for what we need | A | |
| Daily duas | waking and sleeping; eating; home; toilet; mosque; travel | A to B | S (wording varies) |
| Duas in salah | opening dua; tashahhud; durud; duas after salah; qunut for witr | B to C | M |
| Morning and evening dhikr | tasbih; istighfar; salawat; short adhkar | B to D | |
| Seasonal duas | breaking the fast; Laylat al-Qadr; Eid; rain and thunder | B to D | |

Demo seed priority: wudu and salah, pillars and articles, prophets, words we say in salah, daily duas, Hifz 105 to 114, Qaida L1. Arabic for duas and hadith comes from a teacher-approved source, and the teacher writes the English meaning.

## 3. Progress and assessment

**Hifz.** Three parts a day: sabaq (new lesson), sabqi (recent revision), manzil (older revision in rotation). Sources agree on the phases and not on amounts: one [timetable](https://www.fiveprayer.app/blog/how-to-memorize-quran-hifz) gives one new page, the latest seven pages and one juz of old material. So store the amounts per student: unit (lines or pages), sabaq size, sabqi window, manzil cycle. Suggested defaults: lines for ages 5 to 9, pages after (practice).

**Mistakes.** The research found no authoritative list ("error content is thin"). Practice, to confirm with the reviewing teacher: clear mistake (a wrong letter, vowel or word, "lahn jali"), tajweed slip ("lahn khafi"), stumble, prompt from the teacher ("luqma"), forgotten. Record a count per type per session, not free text.

**Tajweed rubric.** Accuracy, articulation, rules applied, fluency and stops, each scored 1 to 4.

**Oral tests and exams.** Listening is the main assessment: one child at a time, pass or repeat. Termly written papers cover Islamic Studies and Arabic, with an oral for Quran, and reports to parents are termly (practice).

**Grades.** I found no UK madrasah standard. Arab universities use labels (Mumtaz, Jayyid Jiddan, Jayyid, Maqbul) with pass lines of 50% in Egypt and 60% in Saudi Arabia, Lebanon and Jordan ([summary](https://www.uni2study.com/articles/egypt-university-grading-system-gpa-conversion)), and madrasah transcripts also use letter grades. Recommendation: store a score from 0 to 100 and a mastery level from 0 to 4 per subtopic. Show 1 to 5 stars for ages 5 to 10, percentage and letter from 11, and let the madrasah choose Arabic labels.

**Three ways to update the curriculum** (practice):

| Kind | Subjects | What moves it |
|---|---|---|
| Memorise | Hifz, duas, hadith to learn, Arabic words | Teacher listening result, then spaced revision. More mistakes bring the next revision sooner. |
| Skill | Qaida to Quran, Tajweed, wudu and salah practice | Teacher pass only. A quiz can support it but cannot level a child up. |
| Understand | Aqeedah, fiqh knowledge, seerah, akhlaq | Quizzes, homework, exams. Mastery follows recent accuracy with decay, and a focus point appears after two low results in a row. |

## 4. Question types

| Type | Best for | Software marks it? |
|---|---|---|
| Multiple choice, true or false | aqeedah, fiqh, seerah, hadith meanings; true or false suits ages 5 to 7 | Yes |
| Matching | Arabic word to meaning; dua to occasion; prophet to story | Yes |
| Ordering | steps of wudu, salah and Hajj; surah order; story events | Yes |
| Fill the missing word | dua text; a word of an ayah; Arabic vocabulary | Yes, from a word bank. Typing Arabic on a child's phone is poor. |
| Short written answer | akhlaq, seerah (ages 11 and up) | Teacher marks |
| Audio recitation, up to 60 seconds | Qaida, Quran, hifz, duas | Teacher marks with the tajweed rubric. Speech recognition would be AI, so it is out. |
| Teacher-observed check | wudu, salah, adhan | Teacher ticks each step in class |

Exclude prayer logging ("did you pray Fajr"): it records religious practice and invites showing off.

## 5. Sensitivities and defaults

| Issue | Default for the build |
|---|---|
| Competition | The Quran invites believers to race to good (2:148; also 83:26; references only, the text comes from the Tanzil file). Showing off (riya') is a recognised concern (practice). [Ramadan Challenge](https://apps.apple.com/us/app/-/id1006351719) is a precedent: it cites 2:148, resets monthly, splits boards by gender and offers private group boards. So: class board, weekly reset, top five plus the child's own rank, effort boards (consistency, most improved), a class goal that fills when everyone finishes, and no public hifz board. A teacher-editable line on the board: "We learn to please Allah, not to beat each other." |
| Images of living beings | Scholars differ (not confirmed by a source). Sidestep it: no photos or faces. Avatars and badges are shapes (stars, lanterns, books, pens, domes, plants, calligraphy). |
| Music | No music in animations, no nasheed. Short non-musical sound effects are off by default. Honour reduced-motion settings. |
| Boys and girls | Classes carry the audience label and boards are per class. A school board, if on, groups by label. Cards never show gender, and no student record stores it. Recordings reach only the teachers assigned to that class. |
| Quran text and sacred names | Text by (surah, ayah) reference, unmodified, never on a tappable game tile or behind confetti. Distractors are real words from the same file, never invented spellings. The content layer inserts honorifics: the Arabic ligature U+FDFA or "peace be upon him" for the Prophet Muhammad, "peace be upon him" for other prophets, "may Allah be pleased with him or her" for Companions. |
| Sect and madhhab | A tradition tag (any, Hanafi, Shafi'i, Maliki, Hanbali). M items show the neutral version unless the teacher picks a variant. No Shia content in the seed. |
| Review | Each item is draft, reviewed or approved, with reviewer and date. Students see approved items only. Seed content says "demo content, not yet reviewed by a scholar". |
| Arabic terms | Three fields per term: Arabic, plain transliteration (UK spellings: Salah, Zakah, Wudu, Qaidah), English meaning. On touch the meaning opens in a bottom sheet, not a hover tooltip. |
| Puberty topics | Ghusl and similar are teacher-led and hidden until assigned. |

## 6. Arabic in the UI

- Mark each Arabic run `lang="ar" dir="rtl"` on a span, not a page-wide switch. Wrap mixed or user-entered text in `<bdi>`. Use logical CSS (`margin-inline-start`, `text-align: start`) so layouts mirror. See the [W3C guidance](https://www.w3.org/International/questions/qa-html-dir) (not fetched here).
- No letter-spacing or text-transform on Arabic: both break joining. Quran text gets a line-height of about 2 and is never truncated inside an ayah. Ordering exercises of Arabic words run right to left.
- Self-host fonts, which avoids third-party requests that expose a child's IP address.

| Font | Licence | Verdict |
|---|---|---|
| [Amiri](https://github.com/aliftype/amiri) | SIL Open Font Licence 1.1 (read) | Use |
| Amiri Quran | Same project, built for Quranic text. Licence not separately confirmed. | Use for ayat; check the licence file in the download |
| Scheherazade New, Noto Naskh Arabic | OFL 1.1 per a [comparison table](https://gist.github.com/bmaupin/7cbf909978a69d9ba29dc2d391bccbc2) (not read at source) | Noto Naskh Arabic for vocabulary and UI |
| KFGQPC Uthmanic Script HAFS | Conflicting. A [licence database](https://scancode-licensedb.aboutcode.org/kfgqpc-uthmanic-script-hafs.LICENSE) says no reproduction or modification without written approval; download sites say "freeware, non-commercial"; I did not read the [official page](https://fonts.qurancomplex.gov.sa/wp02/en/?p=19). | Avoid |

**Quran text.** [Tanzil](https://tanzil.net/docs/text_license) is CC BY 3.0: credit the Tanzil Project, link to tanzil.net, keep the copyright notice, and "changing it is not allowed". So mask or shuffle words at render time and never store an edited copy. **Translations.** The [translation page](https://tanzil.net/trans/) lists 17 English translations, names no licence for any, and allows "non-commercial purposes only", with a link back when you show more than three. **Safe demo choice:** Tanzil's Uthmani text (my knowledge; confirm on its download page) in Amiri Quran, one Tanzil English translation (a non-commercial demo fits the terms), and the Tanzil credit in the footer. Before commercial use, ask the translator or publisher.

## 7. Children's data in the UK

**What the ICO says (read).**
- The [Children's code](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/childrens-information/childrens-code-guidance-and-resources/age-appropriate-design-a-code-of-practice-for-online-services/) has 15 standards. Those that bear here: default settings (high privacy), data minimisation, data sharing, profiling, nudge techniques, parental controls, detrimental use of data and online tools. I did not read the full wording.
- On [edtech](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/childrens-information/childrens-code-guidance-and-resources/the-children-s-code-and-education-technologies-edtech/) (updated 30 May 2023): schools are not information society services. The Code applies to edtech offered direct to consumers, and to edtech used through a school "where the edtech provider influences the nature and purpose of the processing", for example product development or marketing. A provider that only follows the school's instructions, for its educational purposes, is outside it. Roles follow real control, not the contract label, and wider UK GDPR duties apply either way. "Schools" includes education and training bodies handling under-18s' data, probably a madrasah (not confirmed).
- The ICO's [Children and the UK GDPR](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/childrens-information/children-and-the-uk-gdpr/) guidance was updated on 15 May 2026 for the Data (Use and Access) Act 2025. I could not retrieve the detail, or the age of 13 (the brief gives it, and Data Protection Act 2018 section 9 sets it; not fetched). Read it before the impact assessment.
- DfE [out-of-school settings guidance](https://www.gov.uk/government/publications/keeping-children-safe-in-out-of-school-settings-code-of-practice) (England; updated 9 February 2026) covers supplementary schools "set up for language, cultural or religious purposes". I did not read its 53-page PDF.

**What it means here (my recommendations).**
- The madrasah is the controller, with parental agreement recorded at enrolment off-platform, and the app is its processor. Build to the Code anyway. No analytics, advertising or product-improvement use of child data: that is what pulls a provider into scope.
- **Sign-in.** No email, no self sign-up. A teacher creates the username and a 4-digit PIN, with a picture password for ages 5 to 7. Lock out after five wrong tries; the teacher resets.
- **Names and avatars.** First name plus initial, or a nickname from a teacher-approved list. Avatars from a fixed set. No uploads, no free-text profile.
- **Leaderboard.** Display name, avatar and stars only. A teacher or parent can hide a child. No streak-loss messages, countdowns or "someone overtook you" pushes. Push stays off for under-13s unless the teacher enables it.
- **Adaptive model.** It is profiling. It is the core of the service, so it stays on, but each "Next up" card says why in child language ("you found the wudu steps tricky"), the teacher can pin or skip, it never sets a grade alone, and focus points show only to that student and the teacher.
- **Safeguarding.** No student-to-student messages or comments. No private teacher-to-student chat: feedback attaches to the work and is logged. A teacher sees assigned classes only, the head sees all, and views are logged. A visible "Tell my teacher" button. Store a year group or age band, not a date of birth. Delete recordings after 60 days.
- **Religion is special category data** under UK GDPR Article 9 (not fetched). The likely gateway is the not-for-profit religious body condition (not confirmed). Put a short impact assessment in the repo.

## 8. Not confirmed

- Contents of An-Nasihah, IQRA, Ta'limul Haq and Safar's books; hifz mistake vocabulary and amounts for part-time children.
- WhatsApp, paper and spreadsheet use; who teaches.
- Amiri Quran's own licence, the KFGQPC terms, Tanzil's text variants.
- The DfE PDF, the 2026 ICO update and Data (Use and Access) Act changes, the age of 13 on an ICO page, the Article 9 gateway.
- Whether the Code binds a vendor that serves madrasahs. Get advice before real use.
