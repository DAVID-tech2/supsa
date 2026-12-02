import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler, AppError } from '../middleware/errorHandler.js';
import { requireAuth, requirePermission } from '../middleware/auth.js';
import {
  castSecretBallotTransaction,
  deleteDocument,
  generateId,
  getDocument,
  listCollection,
  setDocument,
  updateDocument,
} from '../services/dataStore.js';
import { logAdminAction } from '../services/auditService.js';
import type {
  Election,
  ElectionBallot,
  ElectionCandidate,
  ElectionPosition,
  ElectionVoterRecord,
  StudentRecord,
} from '../types/index.js';

export const electionsRouter = Router();

async function syncElectionClosure(election: Election): Promise<Election> {
  if (election.status === 'open' && Date.now() > new Date(election.closesAt).getTime()) {
    const updated = await updateDocument<Election>('elections', election.id, {
      status: 'closed',
      updatedAt: new Date().toISOString(),
    });
    return updated || { ...election, status: 'closed' };
  }
  return election;
}

// Member-facing: get active eligible election + positions + candidates + participation status
electionsRouter.get(
  '/active',
  requireAuth,
  asyncHandler(async (req, res) => {
    const user = req.user!;
    if (user.memberType !== 'student') {
      res.json({ eligible: false, election: null });
      return;
    }

    const students = await listCollection<StudentRecord>('students');
    const student = students.find(
      (s) => s.uid === user.uid || s.registrationNumber === user.identifier
    );
    if (!student || !student.membershipVerified) {
      res.json({ eligible: false, election: null, reason: 'Membership verification required.' });
      return;
    }

    const rawElections = await listCollection<Election>('elections');
    const elections = await Promise.all(rawElections.map(syncElectionClosure));

    const now = Date.now();
    const active = elections.find((e) => {
      if (e.status !== 'open') return false;
      const opens = new Date(e.opensAt).getTime();
      const closes = new Date(e.closesAt).getTime();
      if (now < opens || now > closes) return false;
      if (e.eligibleYears.length > 0 && !e.eligibleYears.includes(student.yearOfStudy)) {
        return false;
      }
      return true;
    });

    if (!active) {
      res.json({ eligible: false, election: null });
      return;
    }

    const [positions, candidates, voterRecord] = await Promise.all([
      listCollection<ElectionPosition>('electionPositions'),
      listCollection<ElectionCandidate>('electionCandidates'),
      getDocument<ElectionVoterRecord>(
        'electionVoterRecords',
        `${active.id}_${user.uid}`
      ),
    ]);

    const electionPositions = positions
      .filter((p) => p.electionId === active.id)
      .sort((a, b) => a.order - b.order);

    const electionCandidates = candidates.filter((c) => c.electionId === active.id);

    res.json({
      eligible: true,
      hasVoted: Boolean(voterRecord),
      votedAt: voterRecord?.votedAt || null,
      election: active,
      positions: electionPositions,
      candidates: electionCandidates,
    });
  })
);

const voteSchema = z.object({
  choices: z.record(z.string().min(1), z.string().min(1)),
});

electionsRouter.post(
  '/:electionId/vote',
  requireAuth,
  asyncHandler(async (req, res) => {
    const user = req.user!;
    if (user.memberType !== 'student') {
      throw new AppError(403, 'Only verified pharmacy students are eligible to vote.');
    }

    const students = await listCollection<StudentRecord>('students');
    const student = students.find(
      (s) => s.uid === user.uid || s.registrationNumber === user.identifier
    );
    if (!student || !student.membershipVerified) {
      throw new AppError(403, 'Only verified SUPSA student members can cast a ballot.');
    }

    const rawElection = await getDocument<Election>('elections', String(req.params.electionId));
    if (!rawElection) throw new AppError(404, 'Election not found.');
    const election = await syncElectionClosure(rawElection);

    const now = Date.now();
    if (
      election.status !== 'open' ||
      now < new Date(election.opensAt).getTime() ||
      now > new Date(election.closesAt).getTime()
    ) {
      throw new AppError(400, 'This election is not currently open for voting.');
    }

    if (
      election.eligibleYears.length > 0 &&
      !election.eligibleYears.includes(student.yearOfStudy)
    ) {
      throw new AppError(403, 'Your class year is not in the eligible voter group.');
    }

    const { choices } = voteSchema.parse(req.body);
    const [positions, candidates] = await Promise.all([
      listCollection<ElectionPosition>('electionPositions'),
      listCollection<ElectionCandidate>('electionCandidates'),
    ]);

    const electionPositions = positions.filter((p) => p.electionId === election.id);
    if (electionPositions.length === 0) {
      throw new AppError(400, 'No positions configured for this election.');
    }

    for (const pos of electionPositions) {
      const selectedCandidateId = choices[pos.id];
      if (!selectedCandidateId) {
        throw new AppError(400, `Please select a candidate for ${pos.title}.`);
      }
      const validCandidate = candidates.find(
        (c) =>
          c.id === selectedCandidateId &&
          c.electionId === election.id &&
          c.positionId === pos.id
      );
      if (!validCandidate) {
        throw new AppError(400, `Invalid candidate selection for ${pos.title}.`);
      }
    }

    // Sanitize choices to only known position IDs
    const cleanChoices: Record<string, string> = {};
    for (const pos of electionPositions) {
      cleanChoices[pos.id] = choices[pos.id];
    }

    try {
      const receipt = await castSecretBallotTransaction({
        electionId: election.id,
        uid: user.uid,
        choices: cleanChoices,
      });

      await logAdminAction({
        actorUid: user.uid,
        actorName: 'Verified Voter (Anonymized)',
        actorRole: 'voter',
        action: 'BALLOT_SUBMITTED',
        targetCollection: 'electionVoterRecords',
        targetId: election.id,
        summary: `Secret ballot recorded for election "${election.title}" (choices strictly separated).`,
      });

      res.status(201).json({
        message: 'Your ballot has been securely recorded.',
        votedAt: receipt.votedAt,
      });
    } catch (err) {
      if ((err as Error).message === 'ALREADY_VOTED') {
        throw new AppError(409, 'You have already cast your ballot in this election.');
      }
      throw err;
    }
  })
);

// Public / member published results (only when resultsPublished == true)
electionsRouter.get(
  '/:electionId/published-results',
  requireAuth,
  asyncHandler(async (req, res) => {
    const election = await getDocument<Election>('elections', String(req.params.electionId));
    if (!election || !election.resultsPublished) {
      throw new AppError(403, 'Results for this election have not been published.');
    }
    const tally = await computeElectionTally(election.id);
    res.json(tally);
  })
);

async function computeElectionTally(electionId: string) {
  const [positions, candidates, ballots, voterRecords] = await Promise.all([
    listCollection<ElectionPosition>('electionPositions'),
    listCollection<ElectionCandidate>('electionCandidates'),
    listCollection<ElectionBallot>('electionBallots'),
    listCollection<ElectionVoterRecord>('electionVoterRecords'),
  ]);

  const posList = positions
    .filter((p) => p.electionId === electionId)
    .sort((a, b) => a.order - b.order);
  const candList = candidates.filter((c) => c.electionId === electionId);
  const electionBallots = ballots.filter((b) => b.electionId === electionId);
  const totalVoters = voterRecords.filter((v) => v.electionId === electionId).length;

  const results = posList.map((pos) => {
    const posCands = candList.filter((c) => c.positionId === pos.id);
    const counts: Record<string, number> = {};
    for (const c of posCands) counts[c.id] = 0;

    for (const b of electionBallots) {
      const cid = b.choices[pos.id];
      if (cid && counts[cid] !== undefined) {
        counts[cid] += 1;
      }
    }

    return {
      positionId: pos.id,
      positionTitle: pos.title,
      candidates: posCands
        .map((c) => ({
          id: c.id,
          name: c.name,
          photoUrl: c.photoUrl,
          votes: counts[c.id] || 0,
        }))
        .sort((a, b) => b.votes - a.votes),
    };
  });

  return {
    electionId,
    totalBallotsCast: electionBallots.length,
    totalVerifiedParticipants: totalVoters,
    positions: results,
  };
}

// --- Executive Election Management ---

electionsRouter.get(
  '/admin/all',
  requireAuth,
  requirePermission('manage_elections'),
  asyncHandler(async (_req, res) => {
    const [rawElections, positions, candidates, voterRecords] = await Promise.all([
      listCollection<Election>('elections'),
      listCollection<ElectionPosition>('electionPositions'),
      listCollection<ElectionCandidate>('electionCandidates'),
      listCollection<ElectionVoterRecord>('electionVoterRecords'),
    ]);

    const elections = await Promise.all(rawElections.map(syncElectionClosure));

    const enriched = elections
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((e) => ({
        ...e,
        positions: positions
          .filter((p) => p.electionId === e.id)
          .sort((a, b) => a.order - b.order),
        candidates: candidates.filter((c) => c.electionId === e.id),
        turnoutCount: voterRecords.filter((v) => v.electionId === e.id).length,
      }));

    res.json(enriched);
  })
);

const createElectionSchema = z.object({
  title: z.string().trim().min(3),
  description: z.string().trim().min(3),
  opensAt: z.string().min(4),
  closesAt: z.string().min(4),
  eligibleYears: z.array(z.string()).default([]),
  requireVerified: z.boolean().default(true),
});

electionsRouter.post(
  '/admin',
  requireAuth,
  requirePermission('manage_elections'),
  asyncHandler(async (req, res) => {
    const parsed = createElectionSchema.parse(req.body);
    if (new Date(parsed.closesAt).getTime() <= new Date(parsed.opensAt).getTime()) {
      throw new AppError(400, 'Closing time must be after opening time.');
    }
    const now = new Date().toISOString();
    const election: Election = {
      id: generateId(),
      ...parsed,
      status: 'draft',
      resultsPublished: false,
      createdAt: now,
      updatedAt: now,
    };
    await setDocument('elections', election.id, election);

    await logAdminAction({
      actorUid: req.user!.uid,
      actorName: req.user!.fullName,
      actorRole: req.user!.role,
      action: 'ELECTION_CREATED',
      targetCollection: 'elections',
      targetId: election.id,
      summary: `Created election "${election.title}".`,
    });

    res.status(201).json(election);
  })
);

electionsRouter.patch(
  '/admin/:id',
  requireAuth,
  requirePermission('manage_elections'),
  asyncHandler(async (req, res) => {
    const schema = z.object({
      status: z.enum(['draft', 'open', 'closed']).optional(),
      resultsPublished: z.boolean().optional(),
      opensAt: z.string().optional(),
      closesAt: z.string().optional(),
      title: z.string().optional(),
      description: z.string().optional(),
    });
    const parsed = schema.parse(req.body);
    const updated = await updateDocument<Election>('elections', String(req.params.id), {
      ...parsed,
      updatedAt: new Date().toISOString(),
    });
    if (!updated) throw new AppError(404, 'Election not found.');

    await logAdminAction({
      actorUid: req.user!.uid,
      actorName: req.user!.fullName,
      actorRole: req.user!.role,
      action: 'ELECTION_UPDATED',
      targetCollection: 'elections',
      targetId: updated.id,
      summary: `Updated election "${updated.title}" (status: ${updated.status}, resultsPublished: ${updated.resultsPublished}).`,
    });

    res.json(updated);
  })
);

electionsRouter.post(
  '/admin/:id/positions',
  requireAuth,
  requirePermission('manage_elections'),
  asyncHandler(async (req, res) => {
    const schema = z.object({
      title: z.string().trim().min(2),
      order: z.number().int().min(1).default(1),
    });
    const parsed = schema.parse(req.body);
    const pos: ElectionPosition = {
      id: generateId(),
      electionId: String(req.params.id),
      title: parsed.title,
      order: parsed.order,
      maxChoices: 1,
    };
    await setDocument('electionPositions', pos.id, pos);
    res.status(201).json(pos);
  })
);

electionsRouter.post(
  '/admin/:id/candidates',
  requireAuth,
  requirePermission('manage_elections'),
  asyncHandler(async (req, res) => {
    const schema = z.object({
      positionId: z.string().min(1),
      name: z.string().trim().min(2),
      bio: z.string().trim().min(2),
      manifesto: z.string().trim().optional(),
      photoUrl: z.string().trim().optional(),
    });
    const parsed = schema.parse(req.body);
    const candidate: ElectionCandidate = {
      id: generateId(),
      electionId: String(req.params.id),
      ...parsed,
    };
    await setDocument('electionCandidates', candidate.id, candidate);
    res.status(201).json(candidate);
  })
);

electionsRouter.delete(
  '/admin/candidates/:candidateId',
  requireAuth,
  requirePermission('manage_elections'),
  asyncHandler(async (req, res) => {
    await deleteDocument('electionCandidates', String(req.params.candidateId));
    res.json({ message: 'Candidate removed.' });
  })
);

electionsRouter.get(
  '/admin/:id/results',
  requireAuth,
  requirePermission('view_election_results'),
  asyncHandler(async (req, res) => {
    const election = await getDocument<Election>('elections', String(req.params.id));
    if (!election) throw new AppError(404, 'Election not found.');
    const tally = await computeElectionTally(election.id);
    res.json(tally);
  })
);
