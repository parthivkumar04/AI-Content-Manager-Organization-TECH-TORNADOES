# AI Classification Setup Guide

## Overview

The AI classification system uses Transformers.js with built-in models to provide accurate, multilingual document classification without external API costs.

## Features

- ✅ **Multilingual Support**: Classifies documents in English, Spanish, French, German, and more
- ✅ **Zero Cost**: All models run locally, no API fees
- ✅ **Automatic Fallback**: Falls back to keyword-based classification if AI fails
- ✅ **Smart Categorization**: Uses document content and keywords to assign meaningful categories
- ✅ **20+ Domain Categories**: Technology, Travel, Recipes, Fitness, Business, Education, and more

## Installation

The required dependencies are already installed:

```bash
npm install @xenova/transformers
```

## Configuration

### Environment Variables

Add these to your `.env` file (optional):

```bash
# Enable/disable AI classification (default: true)
USE_AI_CLASSIFICATION=true

# Classification confidence threshold (0.0-1.0, default: 0.6)
CLASSIFICATION_THRESHOLD=0.6

# Model cache directory (optional, defaults to ~/.cache/huggingface/)
# TRANSFORMERS_CACHE=/path/to/cache
```

### Model Information

Two models are used:

1. **Multilingual Embeddings**: `Xenova/multilingual-e5-small` (~120MB)
   - Better semantic understanding across languages
   - Supports: English, Spanish, French, German, Italian, Portuguese, Russian, Chinese, Japanese, Korean, Hindi

2. **Zero-Shot Classification**: `Xenova/mobilebert-uncased-mnli` (~100MB)
   - Assigns documents to categories without training
   - Fast inference on standard hardware

**Total Size**: ~220MB (downloaded once and cached)

## How It Works

### Classification Process

1. **Extract Keywords**: Analyzes document text and extracts meaningful keywords
2. **Generate Candidates**: Maps keywords to domain categories (Technology, Travel, etc.)
3. **AI Classification**: Uses zero-shot model to pick the best category
4. **Fallback**: If AI fails, uses keyword-based classification
5. **Uncategorized**: Only assigned when no readable text is found

### Example Flow

```
Document: "Receta de paella española con arroz y mariscos..."
↓
Keywords: ["receta", "paella", "arroz", "mariscos", "cocina"]
↓
Candidates: ["Recipes & Cooking", "Food", "Spanish Cuisine"]
↓
AI Classification: "Recipes & Cooking" (confidence: 0.85)
↓
Result: ✅ Assigned to "Recipes & Cooking"
```

## Usage

### Automatic Classification

When you click "Classify Documents" in the UI, the system:

1. Initializes AI models (first time only, takes 5-10 seconds)
2. Groups similar documents into clusters
3. Uses AI to generate meaningful category names
4. Assigns categories to all documents

### Manual Classification

You can also use the AI classification service programmatically:

```javascript
import aiClassificationService from './services/aiClassificationService.js';

// Initialize models
await aiClassificationService.initialize();

// Classify a document
const result = await aiClassificationService.classifyDocument(
    documentText,
    fileName,
    language
);

console.log(`Category: ${result.category}`);
console.log(`Confidence: ${result.confidence}`);
console.log(`Keywords: ${result.keywords.join(', ')}`);
```

## Performance

### First Run
- Model download: 30-60 seconds (one-time)
- Model loading: 5-10 seconds
- Classification: 0.5-2 seconds per document

### Subsequent Runs
- Model loading: 1-2 seconds (from cache)
- Classification: 0.5-2 seconds per document

### Memory Usage
- Models loaded: ~300-400MB RAM
- Models unloaded: ~0MB RAM (garbage collected)

## Supported Categories

The system recognizes 20+ domain categories:

- Technology
- Travel & Tourism
- Recipes & Cooking
- Fitness & Health
- Business & Finance
- Education
- Science
- Medical & Health
- Legal
- Arts & Culture
- Literature
- Sports
- Entertainment
- News
- Finance
- Real Estate
- Automotive
- Fashion
- Environment
- Personal

## Multilingual Support

### Supported Languages

- English (en)
- Spanish (es)
- French (fr)
- German (de)
- Italian (it)
- Portuguese (pt)
- Russian (ru)
- Chinese (zh)
- Japanese (ja)
- Korean (ko)
- Hindi (hi)

### Language-Specific Keywords

The system includes stopword filtering and keyword extraction for:
- English
- Spanish
- French
- German

Other languages use English stopwords as fallback.

## Troubleshooting

### Models Not Loading

If models fail to load:

1. Check internet connection (required for first download)
2. Check disk space (~500MB needed for cache)
3. Check console for error messages
4. System will automatically fall back to keyword-based classification

### Low Classification Accuracy

If categories seem incorrect:

1. Check if documents have readable text
2. Verify language detection is working
3. Adjust `CLASSIFICATION_THRESHOLD` in .env (lower = more lenient)
4. Documents with < 10 characters are marked "Uncategorized"

### Memory Issues

If system runs out of memory:

1. Models use ~300-400MB RAM when loaded
2. Models are lazy-loaded (only when needed)
3. Restart server to clear model cache
4. Set `USE_AI_CLASSIFICATION=false` to disable AI

## Disabling AI Classification

To use only keyword-based classification:

```bash
# In .env
USE_AI_CLASSIFICATION=false
```

The system will still classify documents using keywords and theme detection, but without AI models.

## Cache Management

### Cache Location

Models are cached at:
- Default: `~/.cache/huggingface/`
- Custom: Set `TRANSFORMERS_CACHE` in .env

### Clearing Cache

To free up disk space:

```bash
rm -rf ~/.cache/huggingface/
```

Models will re-download on next use.

## API Reference

### aiClassificationService

```javascript
// Initialize models
await aiClassificationService.initialize()

// Check if AI is available
aiClassificationService.isAvailable()

// Extract keywords
const keywords = aiClassificationService.extractKeywords(text, language)

// Generate candidate categories
const candidates = aiClassificationService.generateCandidateCategories(keywords, text)

// Classify document
const result = await aiClassificationService.classifyDocument(text, fileName, language)

// Batch classify
const results = await aiClassificationService.classifyBatch(documents)

// Get enhanced embedding
const embedding = await aiClassificationService.getEnhancedEmbedding(text)

// Dispose models (free memory)
await aiClassificationService.dispose()
```

## Support

For issues or questions:
1. Check console logs for error messages
2. Verify environment variables are set correctly
3. Ensure models have downloaded successfully
4. Check that documents have readable text content
