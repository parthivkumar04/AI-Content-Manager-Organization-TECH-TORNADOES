// ============================================
// FILE: src/services/contentExtractor.js (CREATE NEW)
// Purpose: Extract text content from various file formats
// Dependencies: npm install pdf-parse mammoth cheerio
// ============================================

import fs from 'fs/promises';

export class ContentExtractor {
  /**
   * Extract text from file based on type
   * @param {string} filePath - Path to file
   * @param {string} fileType - File extension (e.g., '.txt', '.pdf')
   * @returns {Promise<string>} Extracted text content
   */
  async extractText(filePath, fileType) {
    try {
      switch (fileType.toLowerCase()) {
        case '.txt':
        case '.md':
        case '.json':
          return await this.extractPlainText(filePath);
        
        case '.pdf':
          return await this.extractPDF(filePath);
        
        case '.docx':
          return await this.extractDOCX(filePath);
        
        case '.html':
          return await this.extractHTML(filePath);
        
        default:
          console.warn(`No extractor for file type: ${fileType}`);
          return '';
      }
    } catch (error) {
      console.error(`Error extracting text from ${filePath}:`, error.message);
      throw error;
    }
  }

  /**
   * Extract plain text files
   */
  async extractPlainText(filePath) {
    const content = await fs.readFile(filePath, 'utf-8');
    return this.cleanText(content);
  }

  /**
   * Extract text from PDF (requires pdf-parse)
   */
  async extractPDF(filePath) {
    try {
      // Dynamic import to avoid error if package not installed
      const pdfParse = (await import('pdf-parse')).default;
      const dataBuffer = await fs.readFile(filePath);
      const data = await pdfParse(dataBuffer);
      return this.cleanText(data.text);
    } catch (error) {
      if (error.code === 'ERR_MODULE_NOT_FOUND') {
        console.error('pdf-parse not installed. Run: npm install pdf-parse');
        return '';
      }
      throw error;
    }
  }

  /**
   * Extract text from DOCX (requires mammoth)
   */
  async extractDOCX(filePath) {
    try {
      // Dynamic import to avoid error if package not installed
      const mammoth = await import('mammoth');
      const result = await mammoth.extractRawText({ path: filePath });
      return this.cleanText(result.value);
    } catch (error) {
      if (error.code === 'ERR_MODULE_NOT_FOUND') {
        console.error('mammoth not installed. Run: npm install mammoth');
        return '';
      }
      throw error;
    }
  }

  /**
   * Extract text from HTML (requires cheerio)
   */
  async extractHTML(filePath) {
    try {
      // Dynamic import to avoid error if package not installed
      const cheerio = await import('cheerio');
      const html = await fs.readFile(filePath, 'utf-8');
      const $ = cheerio.load(html);
      
      // Remove script and style tags
      $('script, style').remove();
      
      // Get text content
      const text = $('body').text() || $.text();
      return this.cleanText(text);
    } catch (error) {
      if (error.code === 'ERR_MODULE_NOT_FOUND') {
        console.error('cheerio not installed. Run: npm install cheerio');
        return '';
      }
      throw error;
    }
  }

  /**
   * Clean and normalize text
   * @param {string} text - Raw text
   * @returns {string} Cleaned text
   */
  cleanText(text) {
    if (!text) {return '';}
    
    return text
      // Remove excessive whitespace
      .replace(/\s+/g, ' ')
      // Remove control characters
      .replace(/[\x00-\x1f\x7f-\x9f]/g, '')
      // Trim
      .trim();
  }

  /**
   * Extract text with metadata
   * @param {string} filePath - Path to file
   * @param {string} fileType - File extension
   * @returns {Promise<Object>} Object with text and metadata
   */
  async extractWithMetadata(filePath, fileType) {
    const text = await this.extractText(filePath, fileType);
    
    return {
      text: text,
      length: text.length,
      wordCount: text.split(/\s+/).filter(w => w.length > 0).length,
      language: this.detectLanguage(text)
    };
  }

  /**
   * Simple language detection
   * @param {string} text - Text to analyze
   * @returns {string} Detected language
   */
  detectLanguage(text) {
    const sample = text.substring(0, 1000);
    
    // Check for common Unicode ranges
    if (/[\u0900-\u097F]/.test(sample)) {return 'Hindi';}
    if (/[\u4E00-\u9FFF]/.test(sample)) {return 'Chinese';}
    if (/[\u0600-\u06FF]/.test(sample)) {return 'Arabic';}
    if (/[\u0400-\u04FF]/.test(sample)) {return 'Russian';}
    
    return 'English'; // Default
  }
}
