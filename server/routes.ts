import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import multer from "multer";
import { parseDocument } from "./fileParser";
import { insertDocumentSchema, insertChatMessageSchema } from "@shared/schema";
import { documentIndexService } from "./services/documentIndexService";
import { contentNavigationService } from "./services/contentNavigationService";
import { generateChatResponse, generateFlashcards, generateQuiz, generateStudyGuide, generateDocumentSummary } from "./services/llmService";
import path from "path";
import fs from "fs";

// Configure multer for file uploads
const uploadDir = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const upload = multer({
  storage: multer.diskStorage({
    destination: uploadDir,
    filename: (req, file, cb) => {
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
      cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
    }
  }),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['.pdf', '.pptx', '.txt', '.docx'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowedTypes.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only PDF, PPTX, DOCX, and TXT files are allowed.'));
    }
  }
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Document upload endpoint
  app.post("/api/documents/upload", upload.single('file'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
      }

      const file = req.file;
      const fileBuffer = fs.readFileSync(file.path);
      
      // Parse the document to extract text
      const parsed = await parseDocument(fileBuffer, file.originalname);
      
      // Create document record
      const documentData = {
        name: file.originalname,
        type: path.extname(file.originalname).toLowerCase().slice(1) as 'pdf' | 'pptx' | 'txt',
        size: file.size,
        status: 'processing' as const,
        pageCount: parsed.pageCount,
        content: parsed.text,
        filePath: file.path,
        userId: null,
        summary: null,
      };
      
      const document = await storage.createDocument(documentData);
      
      // Index the document using BST for efficient searching
      documentIndexService.indexDocument(document.id, parsed.text);
      
      // Build A* navigation graph for content navigation
      contentNavigationService.buildGraph(document.id, parsed.text);
      
      // Generate summary using LLM
      const summary = await generateDocumentSummary(parsed.text);
      
      // Update status to ready after successful processing
      const updatedDocument = await storage.updateDocument(document.id, { 
        status: 'ready' as const,
        summary
      });
      
      res.json(updatedDocument);
    } catch (error) {
      console.error('Document upload error:', error);
      res.status(500).json({ 
        error: error instanceof Error ? error.message : 'Failed to upload document' 
      });
    }
  });

  // Get all documents
  app.get("/api/documents", async (req, res) => {
    try {
      const documents = await storage.getAllDocuments();
      res.json(documents);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch documents' });
    }
  });

  // Get single document
  app.get("/api/documents/:id", async (req, res) => {
    try {
      const document = await storage.getDocument(req.params.id);
      if (!document) {
        return res.status(404).json({ error: 'Document not found' });
      }
      res.json(document);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch document' });
    }
  });

  // Delete document
  app.delete("/api/documents/:id", async (req, res) => {
    try {
      const document = await storage.getDocument(req.params.id);
      if (!document) {
        return res.status(404).json({ error: 'Document not found' });
      }
      
      // Delete the file from disk
      if (fs.existsSync(document.filePath)) {
        fs.unlinkSync(document.filePath);
      }
      
      // Remove the document index and navigation graph
      documentIndexService.removeIndex(req.params.id);
      contentNavigationService.removeGraph(req.params.id);
      
      await storage.deleteDocument(req.params.id);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: 'Failed to delete document' });
    }
  });

  // Get chat messages for a document
  app.get("/api/chat/:documentId", async (req, res) => {
    try {
      const messages = await storage.getChatMessages(req.params.documentId);
      res.json(messages);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch chat messages' });
    }
  });

  // Send chat message
  app.post("/api/chat/:documentId", async (req, res) => {
    try {
      const { content } = req.body;
      
      // Save user message
      const userMessage = await storage.createChatMessage({
        documentId: req.params.documentId,
        role: 'user',
        content,
        citations: null
      });
      
      // Get document for context
      const document = await storage.getDocument(req.params.documentId);
      if (!document) {
        return res.status(404).json({ error: 'Document not found' });
      }
      
      // Generate AI response using RAG
      const llmResponse = await generateChatResponse(content, {
        documentId: req.params.documentId,
        documentContent: document.content
      });
      
      // Save assistant message
      const assistantMessage = await storage.createChatMessage({
        documentId: req.params.documentId,
        role: 'assistant',
        content: llmResponse.answer,
        citations: llmResponse.citations
      });
      
      res.json({ userMessage, assistantMessage });
    } catch (error) {
      console.error('Chat error:', error);
      res.status(500).json({ error: 'Failed to send message' });
    }
  });

  // Get flashcards for a document
  app.get("/api/flashcards/:documentId", async (req, res) => {
    try {
      const flashcards = await storage.getFlashcards(req.params.documentId);
      res.json(flashcards);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch flashcards' });
    }
  });

  // Generate flashcards using LLM
  app.post("/api/flashcards/:documentId/generate", async (req, res) => {
    try {
      const { count = 10 } = req.body;
      const document = await storage.getDocument(req.params.documentId);
      
      if (!document) {
        return res.status(404).json({ error: 'Document not found' });
      }
      
      const generatedFlashcards = await generateFlashcards(document.content, count);
      
      // Save flashcards to database
      const savedFlashcards = await Promise.all(
        generatedFlashcards.map(fc => 
          storage.createFlashcard({
            documentId: req.params.documentId,
            front: fc.front,
            back: fc.back,
            difficulty: fc.difficulty as 'easy' | 'medium' | 'hard',
            category: fc.category,
            nextReview: null,
            reviewCount: 0
          })
        )
      );
      
      res.json(savedFlashcards);
    } catch (error) {
      console.error('Flashcard generation error:', error);
      res.status(500).json({ error: 'Failed to generate flashcards' });
    }
  });

  // Create flashcard manually
  app.post("/api/flashcards/:documentId", async (req, res) => {
    try {
      const flashcardData = {
        documentId: req.params.documentId,
        ...req.body
      };
      
      const flashcard = await storage.createFlashcard(flashcardData);
      res.json(flashcard);
    } catch (error) {
      res.status(500).json({ error: 'Failed to create flashcard' });
    }
  });

  // Update flashcard (for spaced repetition)
  app.patch("/api/flashcards/:id", async (req, res) => {
    try {
      const flashcard = await storage.updateFlashcard(req.params.id, req.body);
      if (!flashcard) {
        return res.status(404).json({ error: 'Flashcard not found' });
      }
      res.json(flashcard);
    } catch (error) {
      res.status(500).json({ error: 'Failed to update flashcard' });
    }
  });

  // Get quizzes for a document
  app.get("/api/quizzes/:documentId", async (req, res) => {
    try {
      const quizzes = await storage.getQuizzesByDocument(req.params.documentId);
      res.json(quizzes);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch quizzes' });
    }
  });

  // Generate quiz using LLM
  app.post("/api/quizzes/:documentId/generate", async (req, res) => {
    try {
      const { questionCount = 5 } = req.body;
      const document = await storage.getDocument(req.params.documentId);
      
      if (!document) {
        return res.status(404).json({ error: 'Document not found' });
      }
      
      const generatedQuiz = await generateQuiz(document.content, questionCount);
      
      // Save quiz to database
      const quiz = await storage.createQuiz({
        documentId: req.params.documentId,
        title: generatedQuiz.title,
        questions: generatedQuiz.questions
      });
      
      res.json(quiz);
    } catch (error) {
      console.error('Quiz generation error:', error);
      res.status(500).json({ error: 'Failed to generate quiz' });
    }
  });

  // Create quiz manually
  app.post("/api/quizzes/:documentId", async (req, res) => {
    try {
      const quizData = {
        documentId: req.params.documentId,
        ...req.body
      };
      
      const quiz = await storage.createQuiz(quizData);
      res.json(quiz);
    } catch (error) {
      res.status(500).json({ error: 'Failed to create quiz' });
    }
  });

  // Submit quiz result
  app.post("/api/quiz-results", async (req, res) => {
    try {
      const result = await storage.createQuizResult(req.body);
      res.json(result);
    } catch (error) {
      res.status(500).json({ error: 'Failed to save quiz result' });
    }
  });

  // BST Search - Find words in document index
  app.get("/api/documents/:documentId/search", async (req, res) => {
    try {
      const { word, prefix } = req.query;
      
      if (word) {
        const result = documentIndexService.searchInDocument(
          req.params.documentId, 
          word as string
        );
        return res.json(result || { found: false });
      }
      
      if (prefix) {
        const words = documentIndexService.findWordsWithPrefix(
          req.params.documentId,
          prefix as string
        );
        return res.json({ words });
      }
      
      res.status(400).json({ error: 'Provide either word or prefix parameter' });
    } catch (error) {
      res.status(500).json({ error: 'Search failed' });
    }
  });

  // Get document index statistics
  app.get("/api/documents/:documentId/index-stats", async (req, res) => {
    try {
      const stats = documentIndexService.getIndexStats(req.params.documentId);
      const frequentWords = documentIndexService.getMostFrequentWords(req.params.documentId, 20);
      res.json({ ...stats, frequentWords });
    } catch (error) {
      res.status(500).json({ error: 'Failed to get index stats' });
    }
  });

  // A* Navigation - Get all sections in a document
  app.get("/api/documents/:documentId/sections", async (req, res) => {
    try {
      const sections = contentNavigationService.getAllSections(req.params.documentId);
      res.json(sections);
    } catch (error) {
      res.status(500).json({ error: 'Failed to get sections' });
    }
  });

  // A* Navigation - Find path between sections
  app.get("/api/documents/:documentId/navigate", async (req, res) => {
    try {
      const { from, to } = req.query;
      if (!from || !to) {
        return res.status(400).json({ error: 'Provide from and to section IDs' });
      }
      
      const path = contentNavigationService.findPath(
        req.params.documentId,
        from as string,
        to as string
      );
      
      res.json({ path: path || [] });
    } catch (error) {
      res.status(500).json({ error: 'Navigation failed' });
    }
  });

  // A* Navigation - Get suggested next sections
  app.get("/api/documents/:documentId/sections/:sectionId/suggestions", async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 3;
      const suggestions = contentNavigationService.getSuggestedNext(
        req.params.documentId,
        req.params.sectionId,
        limit
      );
      res.json(suggestions);
    } catch (error) {
      res.status(500).json({ error: 'Failed to get suggestions' });
    }
  });

  // A* Navigation - Find sections by keywords
  app.post("/api/documents/:documentId/find-sections", async (req, res) => {
    try {
      const { keywords } = req.body;
      if (!keywords || !Array.isArray(keywords)) {
        return res.status(400).json({ error: 'Provide keywords array' });
      }
      
      const sections = contentNavigationService.findSectionsByKeywords(
        req.params.documentId,
        keywords
      );
      res.json(sections);
    } catch (error) {
      res.status(500).json({ error: 'Section search failed' });
    }
  });

  // Generate study guide using LLM
  app.post("/api/study-topics/:documentId/generate", async (req, res) => {
    try {
      const document = await storage.getDocument(req.params.documentId);
      
      if (!document) {
        return res.status(404).json({ error: 'Document not found' });
      }
      
      const studyGuide = await generateStudyGuide(document.content);
      
      // Save topics to database
      const savedTopics = await Promise.all(
        studyGuide.topics.map(async (topic) => {
          const mainTopic = await storage.createStudyTopic({
            documentId: req.params.documentId,
            title: topic.title,
            description: topic.description,
            difficulty: topic.difficulty as 'easy' | 'medium' | 'hard',
            estimatedTime: topic.estimatedTime,
            completed: false,
            parentTopicId: null
          });
          
          // Save subtopics if they exist
          if (topic.subtopics) {
            await Promise.all(
              topic.subtopics.map(subtopic =>
                storage.createStudyTopic({
                  documentId: req.params.documentId,
                  title: subtopic.title,
                  description: subtopic.description,
                  difficulty: subtopic.difficulty as 'easy' | 'medium' | 'hard',
                  estimatedTime: subtopic.estimatedTime,
                  completed: false,
                  parentTopicId: mainTopic.id
                })
              )
            );
          }
          
          return mainTopic;
        })
      );
      
      res.json(savedTopics);
    } catch (error) {
      console.error('Study guide generation error:', error);
      res.status(500).json({ error: 'Failed to generate study guide' });
    }
  });

  // Get study topics for a document
  app.get("/api/study-topics/:documentId", async (req, res) => {
    try {
      const topics = await storage.getStudyTopics(req.params.documentId);
      res.json(topics);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch study topics' });
    }
  });

  // Update study topic (mark as complete, etc.)
  app.patch("/api/study-topics/:id", async (req, res) => {
    try {
      const topic = await storage.updateStudyTopic(req.params.id, req.body);
      if (!topic) {
        return res.status(404).json({ error: 'Study topic not found' });
      }
      res.json(topic);
    } catch (error) {
      res.status(500).json({ error: 'Failed to update study topic' });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
