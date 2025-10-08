import OpenAI from "openai";
import { documentIndexService } from "./documentIndexService";
import { storage } from "../storage";

/**
 * LLM Configuration for Qwen 2.5
 * The OPENAI_API_KEY can point to any OpenAI-compatible endpoint including Qwen 2.5
 * Configure baseURL in environment if using a different endpoint than OpenAI
 */
const openai = new OpenAI({ 
  apiKey: process.env.OPENAI_API_KEY,
  baseURL: process.env.LLM_BASE_URL // Optional: for Qwen 2.5 or other OpenAI-compatible APIs
});

// Model configuration - defaults to Qwen compatible model
const MODEL_NAME = process.env.LLM_MODEL || "qwen2.5-72b-instruct";

/**
 * RAG (Retrieval Augmented Generation) Service
 * Uses document content to generate context-aware responses
 */

export interface ChatContext {
  documentId: string;
  documentContent: string;
  relevantSections?: string[];
}

export interface LLMResponse {
  answer: string;
  citations?: Array<{ text: string; position?: number }>;
}

/**
 * Generate AI response using RAG
 */
export async function generateChatResponse(
  question: string,
  context: ChatContext
): Promise<LLMResponse> {
  try {
    if (!process.env.OPENAI_API_KEY) {
      // Fallback: simple keyword-based answer when no LLM configured
      const keywords = (question.toLowerCase().match(/\b[a-z]{4,}\b/g) || []).slice(0, 5);
      const sections = extractRelevantSections(context.documentContent, keywords);
      const snippet = sections.slice(0, 2).join("\n\n").slice(0, 500);
      return {
        answer: snippet || "LLM is not configured. Please set OPENAI_API_KEY to enable AI responses.",
        citations: extractCitations(snippet, sections)
      };
    }
    // Extract keywords from question
    const questionWords = question.toLowerCase().match(/\b[a-z]{4,}\b/g) || [];
    
    // Use BST to find relevant sections based on keyword matches
    const relevantKeywords = questionWords.slice(0, 5); // Top 5 keywords
    const bstMatches = relevantKeywords.map(word => {
      try {
        return documentIndexService.searchInDocument(context.documentId, word);
      } catch {
        return null;
      }
    }).filter(Boolean);
    
    // Extract relevant sections from the document using both BST matches and keyword search
    const relevantSections = extractRelevantSections(
      context.documentContent,
      questionWords
    );

    const contextText = relevantSections.join('\n\n');

    const systemPrompt = `You are a helpful study assistant. Answer questions based on the provided document context. 
If you cite information from the context, mention which section it comes from. 
If the answer is not in the context, say so clearly.`;

    const userPrompt = `Context from document:
${contextText}

Question: ${question}`;

    const response = await openai.chat.completions.create({
      model: MODEL_NAME,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt }
      ],
      max_tokens: 1000,
      temperature: 0.7
    });

    const answer = response.choices[0].message.content || "I couldn't generate a response.";

    return {
      answer,
      citations: extractCitations(answer, relevantSections)
    };
  } catch (error) {
    console.error('LLM Error:', error);
    throw new Error('Failed to generate response: ' + (error instanceof Error ? error.message : 'Unknown error'));
  }
}

/**
 * Generate flashcards from document content
 */
export async function generateFlashcards(
  documentContent: string,
  count: number = 10
): Promise<Array<{ front: string; back: string; difficulty: string; category: string }>> {
  try {
    if (!process.env.OPENAI_API_KEY) {
      // Basic deterministic fallback without LLM
      const sentences = documentContent.split(/(?<=[.!?])\s+/).filter(Boolean);
      const cards = sentences.slice(0, count).map((s, i) => ({
        front: `What is a key point #${i + 1}?`,
        back: s.slice(0, 200),
        difficulty: "easy",
        category: "general"
      }));
      return cards;
    }
    const response = await openai.chat.completions.create({
      model: MODEL_NAME,
      messages: [
        {
          role: "system",
          content: `You are an expert educator. Create study flashcards from the given content. 
Each flashcard should have a question (front) and answer (back). 
Assign difficulty (easy/medium/hard) and category. 
Respond with JSON in this format: { "flashcards": [{ "front": string, "back": string, "difficulty": "easy"|"medium"|"hard", "category": string }] }`
        },
        {
          role: "user",
          content: `Create ${count} flashcards from this content:\n\n${documentContent.substring(0, 4000)}`
        }
      ],
      response_format: { type: "json_object" },
      max_tokens: 2000,
      temperature: 0.8
    });

    const result = JSON.parse(response.choices[0].message.content || '{"flashcards":[]}');
    return result.flashcards || [];
  } catch (error) {
    console.error('Flashcard generation error:', error);
    throw new Error('Failed to generate flashcards');
  }
}

/**
 * Generate quiz questions from document content
 */
export async function generateQuiz(
  documentContent: string,
  questionCount: number = 5
): Promise<{
  title: string;
  questions: Array<{
    question: string;
    options: string[];
    correctAnswer: number;
    explanation: string;
    category: string;
  }>;
}> {
  try {
    if (!process.env.OPENAI_API_KEY) {
      // Simple fallback quiz generator
      const base = documentContent.split(/\n\n+/).filter(Boolean).slice(0, questionCount);
      return {
        title: "Practice Quiz",
        questions: base.map((b, idx) => ({
          question: `Which statement best matches section #${idx + 1}?`,
          options: ["A", "B", "C", "D"],
          correctAnswer: 0,
          explanation: b.slice(0, 150),
          category: "general"
        }))
      };
    }
    const response = await openai.chat.completions.create({
      model: MODEL_NAME,
      messages: [
        {
          role: "system",
          content: `You are an expert educator. Create multiple-choice quiz questions from the given content. 
Each question should have 4 options and a clear explanation. 
Respond with JSON in this format: 
{ 
  "title": string,
  "questions": [{ 
    "question": string, 
    "options": [string, string, string, string], 
    "correctAnswer": number (0-3), 
    "explanation": string,
    "category": string 
  }] 
}`
        },
        {
          role: "user",
          content: `Create ${questionCount} multiple-choice questions from this content:\n\n${documentContent.substring(0, 4000)}`
        }
      ],
      response_format: { type: "json_object" },
      max_tokens: 2000,
      temperature: 0.8
    });

    const result = JSON.parse(response.choices[0].message.content || '{"title":"Quiz","questions":[]}');
    return result;
  } catch (error) {
    console.error('Quiz generation error:', error);
    throw new Error('Failed to generate quiz');
  }
}

/**
 * Generate study guide with topics from document content
 */
export async function generateStudyGuide(
  documentContent: string
): Promise<{
  topics: Array<{
    title: string;
    description: string;
    difficulty: string;
    estimatedTime: number;
    subtopics?: Array<{
      title: string;
      description: string;
      difficulty: string;
      estimatedTime: number;
    }>;
  }>;
}> {
  try {
    if (!process.env.OPENAI_API_KEY) {
      // Simple fallback study guide
      const sections = documentContent.split(/\n\n+/).filter(Boolean).slice(0, 5);
      return {
        topics: sections.map((s, i) => ({
          title: `Topic ${i + 1}`,
          description: s.slice(0, 200),
          difficulty: "medium",
          estimatedTime: 10,
          subtopics: []
        }))
      };
    }
    const response = await openai.chat.completions.create({
      model: MODEL_NAME,
      messages: [
        {
          role: "system",
          content: `You are an expert educator. Create a structured study guide from the given content. 
Break down the content into main topics and subtopics. 
Assign difficulty (easy/medium/hard) and estimated time in minutes. 
Respond with JSON in this format: 
{ 
  "topics": [{ 
    "title": string, 
    "description": string, 
    "difficulty": "easy"|"medium"|"hard", 
    "estimatedTime": number,
    "subtopics": [{ "title": string, "description": string, "difficulty": string, "estimatedTime": number }]
  }] 
}`
        },
        {
          role: "user",
          content: `Create a study guide from this content:\n\n${documentContent.substring(0, 5000)}`
        }
      ],
      response_format: { type: "json_object" },
      max_tokens: 2000,
      temperature: 0.7
    });

    const result = JSON.parse(response.choices[0].message.content || '{"topics":[]}');
    return result;
  } catch (error) {
    console.error('Study guide generation error:', error);
    throw new Error('Failed to generate study guide');
  }
}

/**
 * Generate document summary
 */
export async function generateDocumentSummary(documentContent: string): Promise<string> {
  try {
    if (!process.env.OPENAI_API_KEY) {
      const first = documentContent.split(/\n\n+/)[0] || documentContent.slice(0, 300);
      return first.slice(0, 300);
    }
    const response = await openai.chat.completions.create({
      model: MODEL_NAME,
      messages: [
        {
          role: "system",
          content: "You are a helpful assistant. Create a concise summary (2-3 sentences) of the given document."
        },
        {
          role: "user",
          content: `Summarize this document:\n\n${documentContent.substring(0, 3000)}`
        }
      ],
      max_tokens: 200,
      temperature: 0.7
    });

    return response.choices[0].message.content || "No summary available.";
  } catch (error) {
    console.error('Summary generation error:', error);
    return "Unable to generate summary.";
  }
}

/**
 * Helper: Extract relevant sections from document based on keywords
 */
function extractRelevantSections(content: string, keywords: string[]): string[] {
  const sections = content.split(/\n\n+/);
  const scoredSections = sections.map(section => {
    const sectionLower = section.toLowerCase();
    const score = keywords.reduce((count, keyword) => {
      return count + (sectionLower.includes(keyword) ? 1 : 0);
    }, 0);
    return { section, score };
  });

  return scoredSections
    .filter(s => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)
    .map(s => s.section);
}

/**
 * Helper: Extract citations from answer
 */
function extractCitations(answer: string, sections: string[]): Array<{ text: string; position?: number }> {
  // Simple citation extraction - looks for quoted text in the answer
  const citations: Array<{ text: string; position?: number }> = [];
  const quoteRegex = /"([^"]+)"/g;
  let match;

  while ((match = quoteRegex.exec(answer)) !== null) {
    const quote = match[1];
    // Find this quote in the sections
    sections.forEach((section, index) => {
      if (section.includes(quote)) {
        citations.push({ text: quote, position: index });
      }
    });
  }

  return citations;
}
