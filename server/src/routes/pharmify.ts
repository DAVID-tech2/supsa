import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../middleware/errorHandler.js';
import { optionalAuth } from '../middleware/auth.js';
import { pharmifyLimiter } from '../middleware/rateLimit.js';
import { queryPharmify } from '../services/ragService.js';
import { getAIProviderStatus } from '../services/aiProviders.js';

export const pharmifyRouter = Router();

const chatSchema = z.object({
  question: z.string().trim().min(2, 'Please enter a question.').max(1500),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(2000),
      })
    )
    .max(12)
    .default([]),
});

pharmifyRouter.post(
  '/chat',
  pharmifyLimiter,
  optionalAuth,
  asyncHandler(async (req, res) => {
    const parsed = chatSchema.parse(req.body);
    const result = await queryPharmify({
      question: parsed.question,
      history: parsed.history,
      user: req.user || null,
    });
    res.json(result);
  })
);

pharmifyRouter.get('/status', (_req, res) => {
  res.json(getAIProviderStatus());
});
