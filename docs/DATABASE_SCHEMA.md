# SUPSA Firestore Database Architecture & Schema

## Overview
All sensitive business logic, RBAC enforcement, CSV imports, financial ledger entries, secret ballot transactions, and Pharmify RAG retrieval execute through the Express.js backend using the **Firebase Admin SDK**. Direct client Firestore access is locked down via `firestore.rules`.

## Collections

### 1. `users`
- **Purpose:** Core authentication & RBAC account record mapped 1:1 to Firebase Auth `uid`.
- **Fields:** `uid`, `identifier` (Reg No or Lecturer ID), `email` (internal auth email), `fullName`, `role` (`student | lecturer | admin | super_admin`), `memberType` (`student | lecturer`), `permissions` (`string[]`), `accountStatus` (`active | suspended`), `mustChangePassword` (`boolean`), `tempPasswordHash` (`string | null`), `photoUrl`, `phone`, `bio`, `createdAt`, `updatedAt`.
- **Access:** User reads own record; Admin SDK manages provisioning & role updates.

### 2. `students`
- **Purpose:** Official verified Seeta University pharmacy student registry.
- **Fields:** `id`, `uid`, `registrationNumber` (unique, e.g. `25/08/BPH/U/0006`), `fullName`, `program`, `yearOfStudy`, `classGroup`, `email`, `phone`, `membershipVerified` (`boolean`), `subscriptionStatus` (`paid | unpaid`), `accountStatus` (`active | suspended`), `photoUrl`, `bio`, `createdAt`, `updatedAt`.
- **Access:** Student reads own record; Executive Member Managers read/update via backend.

### 3. `lecturers`
- **Purpose:** Authorized pharmacy lecturers & academic uploaders.
- **Fields:** `id`, `uid`, `lecturerId` (unique, e.g. `SUPSA-LEC-0001`), `fullName`, `title`, `department`, `email`, `phone`, `accountStatus`, `photoUrl`, `bio`, `createdAt`, `updatedAt`.
- **Access:** Lecturer reads own record; Admin manages via backend.

### 4. `leadership`
- **Purpose:** Official SUPSA Executive Cabinet register (powers public Leadership page).
- **Fields:** `id`, `position`, `name`, `academicYear`, `order`, `photoUrl` (nullable; initials rendered when empty), `bio`, `description`, `isPublished`, `updatedAt`.
- **Access:** Public read (`isPublished == true`); Admin-only write.

### 5. `announcements`
- **Purpose:** Ticker and portal/public announcements.
- **Fields:** `id`, `title`, `content`, `audience` (`public | portal | both`), `status` (`draft | published`), `isActiveTicker` (`boolean`), `imageUrl`, `authorId`, `authorName`, `publishedAt`, `createdAt`, `updatedAt`.

### 6. `news` & 7. `blogArticles`
- **Purpose:** Strictly separated editorial channels (`news` for official association/PSU notices; `blogArticles` for longer academic/professional writing).
- **Fields (`news`):** `id`, `title`, `slug`, `excerpt`, `content`, `category`, `featuredImageUrl`, `status`, `authorName`, `publishedAt`, `createdAt`, `updatedAt`.
- **Fields (`blogArticles`):** `id`, `title`, `slug`, `excerpt`, `content`, `category`, `author`, `featuredImageUrl`, `status`, `publishedAt`, `createdAt`, `updatedAt`.

### 8. `events`
- **Fields:** `id`, `title`, `description`, `date`, `time`, `venue`, `imageUrl`, `status` (`draft | published`), `createdAt`, `updatedAt`.

### 9. `timetables` & 10. `libraryResources`
- **Timetables:** `id`, `title`, `description`, `academicYear`, `semester`, `classGroup`, `fileUrl`, `fileName`, `status`, `uploadedByUid`, `uploadedByName`, `publishedAt`, `updatedAt`.
- **Library:** `id`, `title`, `description`, `category`, `courseUnit`, `fileUrl`, `fileName`, `fileType`, `status`, `uploadedByUid`, `uploadedByName`, `publishedAt`, `updatedAt`.
- **Access:** Published items readable by verified members; uploads restricted to lecturers and authorized leaders/admins.

### 11. `notifications`
- **Fields:** `id`, `recipientUid` (`ALL_MEMBERS | STUDENTS | LECTURERS | <uid>`), `title`, `message`, `type`, `relatedId`, `readByUids` (`string[]`), `createdAt`.

### 12. `financeTransactions` (and `subscriptions` summary)
- **Purpose:** Association accounting ledger in UGX (no payment gateway).
- **Fields:** `id`, `type` (`subscription | income | expense`), `amount` (number, UGX), `date`, `paymentMethod`, `reference`, `description`, `memberIdentifier`, `recordedByUid`, `recordedByName`, `createdAt`.
- **Access:** Strictly Finance-authorized admins via backend.

### 13. `documents`
- **Fields:** `id`, `title`, `category` (`constitution | minutes | report | official | academic`), `visibility` (`public | members | executive`), `fileUrl`, `fileName`, `description`, `uploadedByName`, `createdAt`.

### 14–18. Elections (`elections`, `electionPositions`, `electionCandidates`, `electionVoterRecords`, `electionBallots`)
- **Secret Ballot Separation:**
  - `electionVoterRecords/{electionId}_{uid}` stores ONLY `{ electionId, uid, votedAt }` to prevent duplicate voting.
  - `electionBallots/{randomUuid}` stores ONLY `{ electionId, choices: Record<positionId, candidateId>, submittedAt }` with **zero** user identifiers.
  - Both documents are written atomically inside a backend Firestore transaction.

### 19. `emailSubscribers`
- **Fields:** `id`, `email`, `consentGiven`, `subscribedAt`.

### 20. `platformSettings`
- **Docs:**
  - `homepage`: Editable hero slides (5 slides), Motto/Vision/Mission/Values & image, About SUPSA text & photo, President's Message & photo, Gallery photos, Footer WhatsApp contacts.
  - `statistics`: `{ members: 125, publicResources: 25, completedProjects: 13, platformAccess: '24/7' }`.

### 21–22. Pharmify RAG (`pharmifyDocuments`, `pharmifyChunks`)
- **Documents:** `id`, `title`, `sourceType`, `accessLevel` (`public | student | lecturer | admin`), `rawText`, `uploadedByName`, `createdAt`.
- **Chunks:** `id`, `documentId`, `title`, `accessLevel`, `chunkIndex`, `content`, `embedding` (`number[]`), `keywords` (`string[]`).

### 23. `administrativeLogs`
- **Fields:** `id`, `actorUid`, `actorName`, `actorRole`, `action`, `targetCollection`, `targetId`, `summary`, `timestamp`.

