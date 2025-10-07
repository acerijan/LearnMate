# LearnMate - Interactive Study Assistant

## Project Overview
LearnMate is an AI-powered interactive study assistant built for BCA 6th Semester Project II. It enables document chat, summarization, quiz generation, and flashcard creation using RAG (Retrieval Augmented Generation) with Qwen 2.5 LLM.

## Academic Requirements ✅
- **LLM Integration**: Qwen 2.5 (configurable, OpenAI-compatible API)
- **Document Support**: PDF, PPTX, DOCX, TXT
- **Algorithm 1**: Binary Search Tree (BST) for document indexing
- **Algorithm 2**: A* Search for content navigation
- **RAG Implementation**: Context-aware question answering with citations

## Tech Stack
- **Frontend**: React, TypeScript, Tailwind CSS, Shadcn UI
- **Backend**: Express, Node.js, TypeScript
- **Database**: PostgreSQL (Neon)
- **LLM**: Qwen 2.5 (via OpenAI-compatible API)
- **File Processing**: pdf-parse, mammoth, officeparser

## Current Status

### Completed ✅
1. **Database Schema & Storage**
   - PostgreSQL database with full schema
   - Documents, chat messages, flashcards, quizzes, study topics

2. **Document Processing**
   - File upload API with drag-and-drop support
   - PDF, PPTX, DOCX, TXT parsing
   - Text extraction and storage

3. **Binary Search Tree (Academic Requirement 1)**
   - Custom BST implementation for word indexing
   - Document indexing on upload
   - Search API endpoints
   - Word frequency analysis

4. **A* Search Algorithm (Academic Requirement 2)**
   - A* pathfinding for content navigation
   - Section-based navigation graph
   - Keyword-based section discovery
   - Path optimization with admissible heuristic

5. **LLM Integration**
   - Qwen 2.5 configured (OpenAI-compatible)
   - RAG implementation with BST context retrieval
   - Document summarization
   - Chat with citations

6. **AI Features**
   - Flashcard generation from documents
   - Quiz generation (MCQ with explanations)
   - Study guide generation with topics/subtopics
   - Context-aware document chat

7. **Frontend Components**
   - Document upload with progress
   - Chat interface with message history
   - Flashcard viewer with spaced repetition
   - Quiz component with scoring
   - Study guide with progress tracking
   - Document list with search/filter
   - Theme toggle (dark/light mode)

### In Progress 🔄
- Connecting frontend to backend APIs
- Removing mock data from components
- Testing end-to-end workflows

## API Endpoints

### Documents
- `POST /api/documents/upload` - Upload document with parsing and indexing
- `GET /api/documents` - Get all documents
- `GET /api/documents/:id` - Get single document
- `DELETE /api/documents/:id` - Delete document

### BST Search (Algorithm 1)
- `GET /api/documents/:documentId/search?word=...` - Search for word
- `GET /api/documents/:documentId/search?prefix=...` - Autocomplete
- `GET /api/documents/:documentId/index-stats` - Get index statistics

### A* Navigation (Algorithm 2)
- `GET /api/documents/:documentId/sections` - Get all sections
- `GET /api/documents/:documentId/navigate?from=...&to=...` - Find path
- `GET /api/documents/:documentId/sections/:sectionId/suggestions` - Get suggested next sections
- `POST /api/documents/:documentId/find-sections` - Find sections by keywords

### Chat (RAG)
- `GET /api/chat/:documentId` - Get chat history
- `POST /api/chat/:documentId` - Send message, get AI response

### Flashcards
- `GET /api/flashcards/:documentId` - Get flashcards
- `POST /api/flashcards/:documentId/generate` - Generate flashcards using LLM
- `POST /api/flashcards/:documentId` - Create flashcard manually
- `PATCH /api/flashcards/:id` - Update flashcard

### Quizzes
- `GET /api/quizzes/:documentId` - Get quizzes
- `POST /api/quizzes/:documentId/generate` - Generate quiz using LLM
- `POST /api/quiz-results` - Submit quiz result

### Study Guide
- `POST /api/study-topics/:documentId/generate` - Generate study guide
- `GET /api/study-topics/:documentId` - Get study topics
- `PATCH /api/study-topics/:id` - Update topic (mark complete)

## Environment Setup

See [LLM_SETUP.md](./LLM_SETUP.md) for LLM configuration details.

Required environment variables:
```bash
DATABASE_URL=<postgres-connection-string>
OPENAI_API_KEY=<qwen-or-openai-api-key>
LLM_BASE_URL=<optional-qwen-endpoint>
LLM_MODEL=<optional-model-name>
SESSION_SECRET=<session-secret>
```

## File Structure

```
├── client/
│   └── src/
│       ├── components/         # Reusable UI components
│       │   ├── ChatInterface.tsx
│       │   ├── DocumentUpload.tsx
│       │   ├── FlashcardViewer.tsx
│       │   ├── QuizComponent.tsx
│       │   ├── StudyGuide.tsx
│       │   ├── DocumentList.tsx
│       │   └── ThemeToggle.tsx
│       ├── pages/              # Route pages
│       └── App.tsx             # Main app with routing
├── server/
│   ├── algorithms/             # Academic algorithms
│   │   ├── BinarySearchTree.ts # BST implementation
│   │   └── AStarSearch.ts      # A* implementation
│   ├── services/               # Business logic
│   │   ├── documentIndexService.ts
│   │   ├── contentNavigationService.ts
│   │   └── llmService.ts       # RAG and LLM integration
│   ├── routes.ts               # API endpoints
│   ├── storage.ts              # Database layer
│   ├── fileParser.ts           # Document parsing
│   └── db.ts                   # Database connection
├── shared/
│   └── schema.ts               # Shared types and schemas
└── design_guidelines.md        # UI/UX guidelines
```

## Design
- **Color Scheme**: Academic blue (primary) and green (accent)
- **Theme**: Dark/Light mode support
- **UI Library**: Shadcn UI components
- **Styling**: Tailwind CSS with custom design system

## Next Steps
1. Connect all frontend components to backend APIs
2. Remove mock data from pages
3. Test document upload → indexing → chat flow
4. Test flashcard/quiz/study guide generation
5. Polish UI/UX based on testing
6. Prepare final documentation and presentation
