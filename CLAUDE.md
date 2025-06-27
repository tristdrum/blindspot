# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Blindspot is an anonymous feedback platform built with React, TypeScript, and Supabase. It allows users to receive anonymous feedback through secure links with AI-powered content moderation.

## Commands

```bash
# Development
npm run dev      # Start development server on http://localhost:5173

# Build & Production
npm run build    # Build for production
npm run preview  # Preview production build

# Code Quality
npm run lint     # Run ESLint
```

## Architecture

### Tech Stack
- **Frontend**: React 18.3 + TypeScript + Vite
- **Database**: Supabase (PostgreSQL with Row Level Security)
- **AI Integration**: Together AI for content moderation
- **Styling**: Tailwind CSS with dark mode support

### Key Components

1. **Authentication Flow** (`src/lib/auth.ts`, `src/components/AuthForm.tsx`)
   - Email/password authentication via Supabase Auth
   - Protected routes using React Router

2. **Feedback System** (`src/lib/feedback.ts`)
   - Anonymous submission through public links
   - AI content review before saving (`src/lib/ai-review.ts`)
   - Dashboard with analytics (`src/components/Dashboard.tsx`)

3. **Database Schema** (`supabase/migrations/`)
   - Single `feedback` table with UUID keys
   - RLS policies for secure access
   - Anonymous submissions tied to user_id

### Environment Setup

Required environment variables:
```
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
VITE_TOGETHER_API_KEY=your_together_api_key
```

### Development Patterns

1. **Type Safety**: All database operations use generated types from `src/types/database.ts`
2. **Error Handling**: Consistent error boundaries and toast notifications
3. **State Management**: Local state with React hooks, auth state via Supabase
4. **Routing**: Protected routes check authentication before rendering

### Common Tasks

**Adding new database operations**: Update `src/lib/feedback.ts` and ensure types match database schema

**Modifying AI review**: Edit `src/lib/ai-review.ts` - handles content moderation with Together AI

**Updating UI components**: Components in `src/components/` use Tailwind classes with dark mode support

**Database migrations**: Add new migrations to `supabase/migrations/` following existing naming patterns

### Git Commit Guidelines

**Never co-author yourself**: Do not add Co-Authored-By lines for Claude in commit messages

### Development Notes

**Do not run dev server**: Do not run `npm run dev` or any development server commands

### UI Styling Guidelines

Never use any font weight (I've set-up the custom font in the css file and I want everything to be consistent).