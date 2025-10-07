import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import multer from "multer";
import { parseDocument } from "./fileParser";
import { insertDocumentSchema, insertChatMessageSchema } from "@shared/schema";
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
      
      // Update status to ready after successful processing
      const updatedDocument = await storage.updateDocument(document.id, { 
        status: 'ready' as const 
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
      const { content, role } = req.body;
      
      const messageData = {
        documentId: req.params.documentId,
        role,
        content,
        citations: null
      };
      
      const message = await storage.createChatMessage(messageData);
      
      // TODO: Integrate with LLM for AI responses
      // This will be implemented in the next task
      
      res.json(message);
    } catch (error) {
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

  // Create flashcard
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

  // Create quiz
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
