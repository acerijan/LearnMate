// import pdfParse from 'pdf-parse';
import mammoth from 'mammoth';
import { parseOfficeAsync } from 'officeparser';

export interface ParsedDocument {
  text: string;
  pageCount?: number;
}

export async function parsePDF(buffer: Buffer): Promise<ParsedDocument> {
  try {
    const mod = await import('pdf-parse');
    const pdfParseFn: any = (mod as any).default ?? (mod as any);
    const data = await pdfParseFn(buffer);
    return {
      text: data.text,
      pageCount: data.numpages
    };
  } catch (error) {
    throw new Error(`Failed to parse PDF: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

export async function parsePPTX(buffer: Buffer): Promise<ParsedDocument> {
  try {
    const text = await parseOfficeAsync(buffer);
    return {
      text: text || '',
      pageCount: undefined
    };
  } catch (error) {
    throw new Error(`Failed to parse PPTX: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

export async function parseDOCX(buffer: Buffer): Promise<ParsedDocument> {
  try {
    const result = await mammoth.extractRawText({ buffer });
    return {
      text: result.value,
      pageCount: undefined
    };
  } catch (error) {
    throw new Error(`Failed to parse DOCX: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

export async function parseTXT(buffer: Buffer): Promise<ParsedDocument> {
  try {
    const text = buffer.toString('utf-8');
    return {
      text,
      pageCount: undefined
    };
  } catch (error) {
    throw new Error(`Failed to parse TXT: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

export async function parseDocument(buffer: Buffer, filename: string): Promise<ParsedDocument> {
  const extension = filename.split('.').pop()?.toLowerCase();
  
  switch (extension) {
    case 'pdf':
      return parsePDF(buffer);
    case 'pptx':
      return parsePPTX(buffer);
    case 'docx':
      return parseDOCX(buffer);
    case 'txt':
      return parseTXT(buffer);
    default:
      throw new Error(`Unsupported file type: ${extension}`);
  }
}
