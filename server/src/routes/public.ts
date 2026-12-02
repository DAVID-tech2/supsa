import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../middleware/errorHandler.js';
import { optionalAuth } from '../middleware/auth.js';
import type {
  Announcement,
  AssociationEvent,
  AssociationProject,
  BlogArticle,
  EmailSubscriber,
  HomepageSettings,
  LeadershipMember,
  LibraryResource,
  NewsArticle,
  OfficialDocument,
  SiteStatistics,
} from '../types/index.js';
import {
  generateId,
  getDocument,
  listCollection,
  setDocument,
} from '../services/dataStore.js';

export const publicRouter = Router();

publicRouter.get(
  '/site-data',
  asyncHandler(async (_req, res) => {
    const [homepage, statistics, announcements, leadership, news, blogs, events] =
      await Promise.all([
        getDocument<HomepageSettings>('platformSettings', 'homepage'),
        getDocument<SiteStatistics>('platformSettings', 'statistics'),
        listCollection<Announcement>('announcements'),
        listCollection<LeadershipMember>('leadership'),
        listCollection<NewsArticle>('news'),
        listCollection<BlogArticle>('blogArticles'),
        listCollection<AssociationEvent>('events'),
      ]);

    const activeTicker = announcements
      .filter(
        (a) =>
          a.status === 'published' &&
          a.isActiveTicker &&
          (a.audience === 'public' || a.audience === 'both')
      )
      .sort((a, b) => (b.publishedAt || b.createdAt).localeCompare(a.publishedAt || a.createdAt));

    const publishedNews = news
      .filter((n) => n.status === 'published')
      .sort((a, b) => (b.publishedAt || b.createdAt).localeCompare(a.publishedAt || a.createdAt));

    const publishedBlogs = blogs
      .filter((b) => b.status === 'published')
      .sort((a, b) => (b.publishedAt || b.createdAt).localeCompare(a.publishedAt || a.createdAt));

    const publishedEvents = events
      .filter((e) => e.status === 'published')
      .sort((a, b) => a.date.localeCompare(b.date));

    const publishedLeadership = leadership
      .filter((l) => l.isPublished)
      .sort((a, b) => a.order - b.order);

    res.json({
      homepage,
      statistics,
      tickerAnnouncements: activeTicker,
      latestNews: publishedNews.slice(0, 3),
      featuredBlogs: publishedBlogs.slice(0, 3),
      upcomingEvents: publishedEvents.slice(0, 4),
      leadershipCount: publishedLeadership.length,
    });
  })
);

publicRouter.get(
  '/leadership',
  asyncHandler(async (_req, res) => {
    const list = await listCollection<LeadershipMember>('leadership');
    res.json(
      list.filter((l) => l.isPublished).sort((a, b) => a.order - b.order)
    );
  })
);

publicRouter.get(
  '/announcements',
  asyncHandler(async (_req, res) => {
    const list = await listCollection<Announcement>('announcements');
    res.json(
      list
        .filter(
          (a) =>
            a.status === 'published' &&
            (a.audience === 'public' || a.audience === 'both')
        )
        .sort((a, b) => (b.publishedAt || b.createdAt).localeCompare(a.publishedAt || a.createdAt))
    );
  })
);

publicRouter.get(
  '/news',
  asyncHandler(async (_req, res) => {
    const list = await listCollection<NewsArticle>('news');
    res.json(
      list
        .filter((n) => n.status === 'published')
        .sort((a, b) => (b.publishedAt || b.createdAt).localeCompare(a.publishedAt || a.createdAt))
    );
  })
);

publicRouter.get(
  '/news/:slugOrId',
  asyncHandler(async (req, res) => {
    const list = await listCollection<NewsArticle>('news');
    const found = list.find(
      (n) =>
        n.status === 'published' &&
        (n.slug === req.params.slugOrId || n.id === req.params.slugOrId)
    );
    if (!found) {
      res.status(404).json({ error: 'News article not found.' });
      return;
    }
    res.json(found);
  })
);

publicRouter.get(
  '/blog',
  asyncHandler(async (_req, res) => {
    const list = await listCollection<BlogArticle>('blogArticles');
    res.json(
      list
        .filter((b) => b.status === 'published')
        .sort((a, b) => (b.publishedAt || b.createdAt).localeCompare(a.publishedAt || a.createdAt))
    );
  })
);

publicRouter.get(
  '/blog/:slugOrId',
  asyncHandler(async (req, res) => {
    const list = await listCollection<BlogArticle>('blogArticles');
    const found = list.find(
      (b) =>
        b.status === 'published' &&
        (b.slug === req.params.slugOrId || b.id === req.params.slugOrId)
    );
    if (!found) {
      res.status(404).json({ error: 'Blog article not found.' });
      return;
    }
    res.json(found);
  })
);

publicRouter.get(
  '/events',
  asyncHandler(async (_req, res) => {
    const list = await listCollection<AssociationEvent>('events');
    res.json(
      list
        .filter((e) => e.status === 'published')
        .sort((a, b) => a.date.localeCompare(b.date))
    );
  })
);

publicRouter.get(
  '/projects',
  asyncHandler(async (_req, res) => {
    const list = await listCollection<AssociationProject>('projects');
    res.json(
      list
        .filter((p) => p.isPublished)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    );
  })
);

publicRouter.get(
  '/resources',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const [docs, lib] = await Promise.all([
      listCollection<OfficialDocument>('documents'),
      listCollection<LibraryResource>('libraryResources'),
    ]);
    const isAuthenticated = Boolean(req.user);
    const publishedMaterials = lib
      .filter((l) => l.status === 'published')
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .map((l) => {
        const isPublic =
          l.accessLevel === 'public' ||
          l.visibility === 'public' ||
          (!l.accessLevel && !l.visibility && l.category.toLowerCase().includes('public'));
        const accessLevel: 'public' | 'members_only' = isPublic ? 'public' : 'members_only';
        const locked = !isPublic && !isAuthenticated;
        return {
          ...l,
          accessLevel,
          locked,
          fileUrl: locked ? '' : l.fileUrl,
        };
      });

    res.json({
      documents: docs
        .filter((d) => d.visibility === 'public')
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      publicMaterials: publishedMaterials,
    });
  })
);

const subscribeSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.'),
  consentGiven: z.literal(true, {
    errorMap: () => ({ message: 'Consent is required to subscribe.' }),
  }),
});

publicRouter.post(
  '/subscribe',
  asyncHandler(async (req, res) => {
    const parsed = subscribeSchema.parse(req.body);
    const normalizedEmail = parsed.email.toLowerCase();
    const existing = await listCollection<EmailSubscriber>('emailSubscribers');
    if (existing.some((s) => s.email.toLowerCase() === normalizedEmail)) {
      res.status(409).json({
        error: 'This email address is already subscribed to SUPSA updates.',
      });
      return;
    }
    const sub: EmailSubscriber = {
      id: generateId(),
      email: normalizedEmail,
      consentGiven: true,
      subscribedAt: new Date().toISOString(),
    };
    await setDocument('emailSubscribers', sub.id, sub);
    res.status(201).json({
      message: 'Thank you for subscribing. Your email has been recorded with SUPSA.',
    });
  })
);
