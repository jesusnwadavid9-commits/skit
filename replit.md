# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Contains an Instagram clone called "Pixagram" built with React + Vite + Firebase.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **Frontend**: React + Vite (artifacts/instagram-clone)
- **Backend/DB**: Firebase (Firestore, Firebase Auth, Firebase Storage)
- **UI**: Tailwind CSS + shadcn/ui components
- **Routing**: wouter
- **API framework**: Express 5 (artifacts/api-server — minimal, health check only)

## Firebase Config

Firebase credentials are stored as `VITE_FIREBASE_*` environment variables.
Project: `socialmediaapp-28fba`

## Key App Files

- `artifacts/instagram-clone/src/lib/firebase.ts` — Firebase initialization
- `artifacts/instagram-clone/src/contexts/AuthContext.tsx` — Auth state + login/signup/Google
- `artifacts/instagram-clone/src/hooks/useFirestore.ts` — All Firestore hooks and helpers
- `artifacts/instagram-clone/src/hooks/useStorage.ts` — Firebase Storage upload hook

## Pages

- `/` — Home feed (posts + stories)
- `/explore` — Explore grid + search
- `/reels` — Full-screen video reels
- `/messages` — Conversations list
- `/messages/:conversationId` — Chat page
- `/profile/:uid` — User profile
- `/create` — Create post/reel
- `/post/:postId` — Post detail with comments
- `/login` — Login page
- `/signup` — Signup page

## Firestore Collections

- `users/{uid}` — User profiles
- `usernames/{username}` — Username → uid mapping
- `posts/{postId}` — Posts and reels
- `posts/{postId}/comments/{commentId}` — Comments
- `posts/{postId}/likes/{uid}` — Likes
- `stories/{storyId}` — Stories (24h expiry)
- `conversations/{convId}` — DM conversations
- `conversations/{convId}/messages/{msgId}` — Messages
- `users/{uid}/following/{targetUid}` — Follow relationships
- `users/{uid}/followers/{sourceUid}` — Follower relationships

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
