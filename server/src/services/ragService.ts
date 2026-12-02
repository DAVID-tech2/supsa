import type {
  Announcement,
  AssociationEvent,
  BlogArticle,
  LeadershipMember,
  LibraryResource,
  NewsArticle,
  OfficialDocument,
  PharmifyChunk,
  PharmifyDocument,
  StudentRecord,
  TimetableItem,
  UserRecord,
} from '../types/index.js';
import { generateEmbedding, generateGroundedAnswer, type ChatTurn } from './aiProviders.js';
import { deleteDocument, generateId, listCollection, setDocument } from './dataStore.js';

function chunkText(text: string, maxChars = 700, overlap = 100): string[] {
  const cleaned = text.replace(/\r\n/g, '\n').trim();
  if (!cleaned) return [];
  if (cleaned.length <= maxChars) return [cleaned];

  const chunks: string[] = [];
  let start = 0;
  while (start < cleaned.length) {
    const end = Math.min(start + maxChars, cleaned.length);
    chunks.push(cleaned.slice(start, end).trim());
    if (end >= cleaned.length) break;
    start = Math.max(0, end - overlap);
  }
  return chunks;
}

function extractKeywords(text: string): string[] {
  const stop = new Set([
    'the', 'and', 'for', 'that', 'with', 'this', 'from', 'are', 'was', 'were',
    'have', 'has', 'had', 'not', 'but', 'what', 'when', 'where', 'which', 'who',
    'how', 'can', 'will', 'shall', 'into', 'about', 'all', 'our', 'your',
  ]);
  const tokens = text
    .toLowerCase()
    .replace(/[^a-z0-9/\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !stop.has(w));
  return Array.from(new Set(tokens)).slice(0, 60);
}

function cosineSimilarity(a: number[], b: number[]): number {
  if (!a.length || a.length !== b.length) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (!normA || !normB) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

function keywordScore(queryTokens: string[], chunkTextLower: string, chunkKeywords: string[]): number {
  if (!queryTokens.length) return 0;
  let hits = 0;
  for (const token of queryTokens) {
    if (chunkKeywords.includes(token)) {
      hits += 2;
    } else if (chunkTextLower.includes(token)) {
      hits += 1;
    }
  }
  return hits / (queryTokens.length * 2);
}

export async function indexPharmifyDocument(
  input: Omit<PharmifyDocument, 'id' | 'createdAt'>
): Promise<{ document: PharmifyDocument; chunkCount: number }> {
  const docId = generateId();
  const doc: PharmifyDocument = {
    ...input,
    id: docId,
    createdAt: new Date().toISOString(),
  };
  await setDocument('pharmifyDocuments', docId, doc);

  const pieces = chunkText(input.rawText);
  let idx = 0;
  for (const piece of pieces) {
    const embedding = await generateEmbedding(piece);
    const chunk: PharmifyChunk = {
      id: generateId(),
      documentId: docId,
      title: input.title,
      sourceType: input.sourceType,
      accessLevel: input.accessLevel,
      chunkIndex: idx++,
      content: piece,
      ...(embedding ? { embedding } : {}),
      keywords: extractKeywords(`${input.title} ${piece}`),
    };
    await setDocument('pharmifyChunks', chunk.id, chunk);
  }

  return { document: doc, chunkCount: pieces.length };
}

export async function removePharmifyDocument(documentId: string): Promise<void> {
  await deleteDocument('pharmifyDocuments', documentId);
  const chunks = await listCollection<PharmifyChunk>('pharmifyChunks');
  for (const chunk of chunks) {
    if (chunk.documentId === documentId) {
      await deleteDocument('pharmifyChunks', chunk.id);
    }
  }
}

function canAccessLevel(
  chunkLevel: PharmifyChunk['accessLevel'],
  user: UserRecord | null
): boolean {
  if (chunkLevel === 'public') return true;
  if (!user || user.accountStatus !== 'active') return false;
  if (user.role === 'super_admin' || user.role === 'admin') return true;
  if (chunkLevel === 'student') return user.memberType === 'student' || user.memberType === 'lecturer';
  if (chunkLevel === 'lecturer') return user.memberType === 'lecturer';
  return false;
}

/**
 * Collect live authorized dynamic snippets (announcements, events, leadership,
 * and for authenticated members: timetables, library metadata, and ONLY their own record).
 */
async function buildLiveAuthorizedSnippets(user: UserRecord | null): Promise<
  Array<{ title: string; sourceType: string; content: string }>
> {
  const snippets: Array<{ title: string; sourceType: string; content: string }> = [];

  const [leadership, announcements, events, news, blogs] = await Promise.all([
    listCollection<LeadershipMember>('leadership'),
    listCollection<Announcement>('announcements'),
    listCollection<AssociationEvent>('events'),
    listCollection<NewsArticle>('news'),
    listCollection<BlogArticle>('blogArticles'),
  ]);

  const pubLeaders = leadership
    .filter((l) => l.isPublished)
    .sort((a, b) => a.order - b.order);
  if (pubLeaders.length) {
    snippets.push({
      title: 'SUPSA Official Executive Cabinet',
      sourceType: 'leadership',
      content: pubLeaders
        .map((l) => `${l.position}: ${l.name} (${l.academicYear}) - ${l.description}`)
        .join('\n'),
    });
  }

  const allowedAudiences = user ? ['public', 'portal', 'both'] : ['public', 'both'];
  const pubAnnouncements = announcements.filter(
    (a) => a.status === 'published' && allowedAudiences.includes(a.audience)
  );
  if (pubAnnouncements.length) {
    snippets.push({
      title: 'Published SUPSA Announcements',
      sourceType: 'announcement',
      content: pubAnnouncements.map((a) => `[${a.title}] ${a.content}`).join('\n'),
    });
  }

  const pubEvents = events.filter((e) => e.status === 'published');
  if (pubEvents.length) {
    snippets.push({
      title: 'Official SUPSA Events',
      sourceType: 'event',
      content: pubEvents
        .map((e) => `${e.title} on ${e.date} at ${e.time} (${e.venue}): ${e.description}`)
        .join('\n'),
    });
  }

  const pubNews = news.filter((n) => n.status === 'published').slice(0, 6);
  if (pubNews.length) {
    snippets.push({
      title: 'Recent Published News',
      sourceType: 'news',
      content: pubNews.map((n) => `${n.title}: ${n.excerpt}`).join('\n'),
    });
  }

  const pubBlogs = blogs.filter((b) => b.status === 'published').slice(0, 6);
  if (pubBlogs.length) {
    snippets.push({
      title: 'Featured Blog Articles',
      sourceType: 'blog',
      content: pubBlogs.map((b) => `${b.title} by ${b.author}: ${b.excerpt}`).join('\n'),
    });
  }

  // Authenticated member-only data (strictly isolated to current user)
  if (user && user.accountStatus === 'active') {
    const [timetables, library, docs] = await Promise.all([
      listCollection<TimetableItem>('timetables'),
      listCollection<LibraryResource>('libraryResources'),
      listCollection<OfficialDocument>('documents'),
    ]);

    const pubTimetables = timetables.filter((t) => t.status === 'published');
    if (pubTimetables.length) {
      snippets.push({
        title: 'Published Academic Timetables',
        sourceType: 'timetable',
        content: pubTimetables
          .map(
            (t) =>
              `${t.title} | Year: ${t.academicYear}, Semester: ${t.semester}, Class: ${t.classGroup} — ${t.description}`
          )
          .join('\n'),
      });
    }

    const pubLibrary = library.filter((l) => l.status === 'published');
    if (pubLibrary.length) {
      snippets.push({
        title: 'SUPSA Library Materials',
        sourceType: 'library',
        content: pubLibrary
          .map((l) => `${l.title} (${l.category} / ${l.courseUnit}): ${l.description}`)
          .join('\n'),
      });
    }

    const allowedDocs = docs.filter(
      (d) =>
        d.visibility === 'public' ||
        d.visibility === 'members' ||
        (d.visibility === 'executive' && (user.role === 'admin' || user.role === 'super_admin'))
    );
    if (allowedDocs.length) {
      snippets.push({
        title: 'Official SUPSA Documents',
        sourceType: 'document',
        content: allowedDocs
          .map((d) => `${d.title} [${d.category}]: ${d.description}`)
          .join('\n'),
      });
    }

    if (user.memberType === 'student') {
      const students = await listCollection<StudentRecord>('students');
      const own = students.find(
        (s) => s.uid === user.uid || s.registrationNumber === user.identifier
      );
      if (own) {
        snippets.push({
          title: 'Your Own Verified Student Profile',
          sourceType: 'personal_account',
          content: `Name: ${own.fullName}, Registration Number: ${own.registrationNumber}, Program: ${own.program}, Year: ${own.yearOfStudy}, Class Group: ${own.classGroup}, Membership Verification: ${
            own.membershipVerified ? 'Verified' : 'Unverified'
          }, Annual Subscription: ${own.subscriptionStatus}.`,
        });
      }
    }
  }

  return snippets;
}

export async function queryPharmify(params: {
  question: string;
  history: ChatTurn[];
  user: UserRecord | null;
}): Promise<{
  answer: string;
  sources: Array<{ title: string; sourceType: string }>;
  provider: string;
}> {
  const { question, history, user } = params;
  const queryTokens = extractKeywords(question);
  const queryEmbedding = await generateEmbedding(question);

  const allChunks = await listCollection<PharmifyChunk>('pharmifyChunks');
  const authorizedChunks = allChunks.filter((c) => canAccessLevel(c.accessLevel, user));

  const scoredChunks = authorizedChunks
    .map((chunk) => {
      const kw = keywordScore(queryTokens, chunk.content.toLowerCase(), chunk.keywords);
      const vec =
        queryEmbedding && chunk.embedding
          ? Math.max(0, cosineSimilarity(queryEmbedding, chunk.embedding))
          : 0;
      const score = queryEmbedding && chunk.embedding ? vec * 0.65 + kw * 0.35 : kw;
      return { chunk, score };
    })
    .filter((item) => item.score > 0.05)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);

  const liveSnippets = await buildLiveAuthorizedSnippets(user);
  const scoredLive = liveSnippets
    .map((s) => ({
      snippet: s,
      score: keywordScore(
        queryTokens,
        `${s.title} ${s.content}`.toLowerCase(),
        extractKeywords(`${s.title} ${s.content}`)
      ),
    }))
    .filter((item) => item.score > 0.05 || scoredChunks.length === 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4);

  const contextBlocks: string[] = [];
  const sources: Array<{ title: string; sourceType: string }> = [];
  const seenTitles = new Set<string>();

  for (const { chunk } of scoredChunks) {
    contextBlocks.push(`[Source: ${chunk.title} (${chunk.sourceType})]\n${chunk.content}`);
    if (!seenTitles.has(chunk.title)) {
      seenTitles.add(chunk.title);
      sources.push({ title: chunk.title, sourceType: chunk.sourceType });
    }
  }

  for (const { snippet } of scoredLive) {
    contextBlocks.push(`[Source: ${snippet.title} (${snippet.sourceType})]\n${snippet.content}`);
    if (!seenTitles.has(snippet.title)) {
      seenTitles.add(snippet.title);
      sources.push({ title: snippet.title, sourceType: snippet.sourceType });
    }
  }

  if (contextBlocks.length === 0) {
    return {
      answer:
        'Verified information on that specific question is currently unavailable in the SUPSA knowledge base. Please check the official pages or contact the SUPSA Executive via WhatsApp (+256 755 517915).',
      sources: [],
      provider: 'retrieval-guard',
    };
  }

  const accessSummary = user
    ? `Authenticated ${user.role} (${user.fullName}, identifier ${user.identifier})`
    : 'Public visitor (public SUPSA information only)';

  const systemPrompt = `You are Mr Supsa, the official AI assistant of the Seeta University Pharmacy Students Association (SUPSA).
Current user context: ${accessSummary}.

STRICT GROUNDING RULES:
1. Answer ONLY using the verified SUPSA context provided below. Do NOT invent dates, policies, names, or statistics.
2. If the retrieved context does not contain enough verified information to answer accurately, clearly state that verified information is unavailable in SUPSA records rather than guessing.
3. Never reveal or fabricate another student's private information.
4. Keep responses clear, helpful, academic, and concise, and cite the relevant source title(s) when useful.

VERIFIED RETRIEVED CONTEXT:
${contextBlocks.join('\n\n---\n\n')}`;

  try {
    const aiResult = await generateGroundedAnswer({
      systemPrompt,
      history,
      userPrompt: question,
    });
    return {
      answer: aiResult.answer,
      sources,
      provider: `${aiResult.provider} (${aiResult.model})`,
    };
  } catch {
    // Graceful retrieval-backed fallback if Gemini & Groq keys are not configured or rate-limited
    const topSnippets = contextBlocks.slice(0, 2).join('\n\n');
    return {
      answer:
        `AI language generation is currently unavailable (AI provider keys not active or temporarily rate-limited). Based on verified SUPSA records:\n\n${topSnippets}`,
      sources,
      provider: 'retrieval-fallback',
    };
  }
}
