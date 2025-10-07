import { 
  users, 
  documents,
  chatMessages,
  flashcards,
  quizzes,
  quizResults,
  studyTopics,
  type User, 
  type InsertUser,
  type Document,
  type InsertDocument,
  type ChatMessage,
  type InsertChatMessage,
  type Flashcard,
  type InsertFlashcard,
  type Quiz,
  type InsertQuiz,
  type QuizResult,
  type InsertQuizResult,
  type StudyTopic,
  type InsertStudyTopic,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc } from "drizzle-orm";

export interface IStorage {
  // User methods
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // Document methods
  createDocument(doc: InsertDocument): Promise<Document>;
  getDocument(id: string): Promise<Document | undefined>;
  getAllDocuments(): Promise<Document[]>;
  updateDocument(id: string, updates: Partial<InsertDocument>): Promise<Document | undefined>;
  deleteDocument(id: string): Promise<void>;
  
  // Chat message methods
  createChatMessage(message: InsertChatMessage): Promise<ChatMessage>;
  getChatMessages(documentId: string): Promise<ChatMessage[]>;
  
  // Flashcard methods
  createFlashcard(flashcard: InsertFlashcard): Promise<Flashcard>;
  getFlashcards(documentId: string): Promise<Flashcard[]>;
  updateFlashcard(id: string, updates: Partial<InsertFlashcard>): Promise<Flashcard | undefined>;
  
  // Quiz methods
  createQuiz(quiz: InsertQuiz): Promise<Quiz>;
  getQuiz(id: string): Promise<Quiz | undefined>;
  getQuizzesByDocument(documentId: string): Promise<Quiz[]>;
  
  // Quiz result methods
  createQuizResult(result: InsertQuizResult): Promise<QuizResult>;
  getQuizResults(quizId: string): Promise<QuizResult[]>;
  
  // Study topic methods
  createStudyTopic(topic: InsertStudyTopic): Promise<StudyTopic>;
  getStudyTopics(documentId: string): Promise<StudyTopic[]>;
  updateStudyTopic(id: string, updates: Partial<InsertStudyTopic>): Promise<StudyTopic | undefined>;
}

export class DatabaseStorage implements IStorage {
  // User methods
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(insertUser)
      .returning();
    return user;
  }
  
  // Document methods
  async createDocument(doc: InsertDocument): Promise<Document> {
    const [document] = await db.insert(documents).values(doc).returning();
    return document;
  }
  
  async getDocument(id: string): Promise<Document | undefined> {
    const [document] = await db.select().from(documents).where(eq(documents.id, id));
    return document || undefined;
  }
  
  async getAllDocuments(): Promise<Document[]> {
    return await db.select().from(documents).orderBy(desc(documents.uploadDate));
  }
  
  async updateDocument(id: string, updates: Partial<InsertDocument>): Promise<Document | undefined> {
    const [document] = await db
      .update(documents)
      .set(updates)
      .where(eq(documents.id, id))
      .returning();
    return document || undefined;
  }
  
  async deleteDocument(id: string): Promise<void> {
    await db.delete(documents).where(eq(documents.id, id));
  }
  
  // Chat message methods
  async createChatMessage(message: InsertChatMessage): Promise<ChatMessage> {
    const [chatMessage] = await db.insert(chatMessages).values(message).returning();
    return chatMessage;
  }
  
  async getChatMessages(documentId: string): Promise<ChatMessage[]> {
    return await db
      .select()
      .from(chatMessages)
      .where(eq(chatMessages.documentId, documentId))
      .orderBy(chatMessages.timestamp);
  }
  
  // Flashcard methods
  async createFlashcard(flashcard: InsertFlashcard): Promise<Flashcard> {
    const [newFlashcard] = await db.insert(flashcards).values(flashcard).returning();
    return newFlashcard;
  }
  
  async getFlashcards(documentId: string): Promise<Flashcard[]> {
    return await db
      .select()
      .from(flashcards)
      .where(eq(flashcards.documentId, documentId))
      .orderBy(flashcards.createdAt);
  }
  
  async updateFlashcard(id: string, updates: Partial<InsertFlashcard>): Promise<Flashcard | undefined> {
    const [flashcard] = await db
      .update(flashcards)
      .set(updates)
      .where(eq(flashcards.id, id))
      .returning();
    return flashcard || undefined;
  }
  
  // Quiz methods
  async createQuiz(quiz: InsertQuiz): Promise<Quiz> {
    const [newQuiz] = await db.insert(quizzes).values(quiz).returning();
    return newQuiz;
  }
  
  async getQuiz(id: string): Promise<Quiz | undefined> {
    const [quiz] = await db.select().from(quizzes).where(eq(quizzes.id, id));
    return quiz || undefined;
  }
  
  async getQuizzesByDocument(documentId: string): Promise<Quiz[]> {
    return await db
      .select()
      .from(quizzes)
      .where(eq(quizzes.documentId, documentId))
      .orderBy(desc(quizzes.createdAt));
  }
  
  // Quiz result methods
  async createQuizResult(result: InsertQuizResult): Promise<QuizResult> {
    const [quizResult] = await db.insert(quizResults).values(result).returning();
    return quizResult;
  }
  
  async getQuizResults(quizId: string): Promise<QuizResult[]> {
    return await db
      .select()
      .from(quizResults)
      .where(eq(quizResults.quizId, quizId))
      .orderBy(desc(quizResults.completedAt));
  }
  
  // Study topic methods
  async createStudyTopic(topic: InsertStudyTopic): Promise<StudyTopic> {
    const [studyTopic] = await db.insert(studyTopics).values(topic).returning();
    return studyTopic;
  }
  
  async getStudyTopics(documentId: string): Promise<StudyTopic[]> {
    return await db
      .select()
      .from(studyTopics)
      .where(eq(studyTopics.documentId, documentId))
      .orderBy(studyTopics.createdAt);
  }
  
  async updateStudyTopic(id: string, updates: Partial<InsertStudyTopic>): Promise<StudyTopic | undefined> {
    const [topic] = await db
      .update(studyTopics)
      .set(updates)
      .where(eq(studyTopics.id, id))
      .returning();
    return topic || undefined;
  }
}

export const storage = new DatabaseStorage();
