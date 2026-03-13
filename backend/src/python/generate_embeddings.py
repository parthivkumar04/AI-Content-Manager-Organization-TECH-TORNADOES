#!/usr/bin/env python3
"""
Embedding generation script using Sentence Transformers
This script generates semantic embeddings for text content
"""

import sys
import json
import re
from sentence_transformers import SentenceTransformer

# Use a lightweight, efficient model
# all-MiniLM-L6-v2: 384 dimensions, fast, good quality
MODEL_NAME = "all-MiniLM-L6-v2"

# Maximum text length to process (characters)
MAX_TEXT_LENGTH = 512

# Global model instance (loaded once, reused for all batches)
_model_instance = None

def clean_text(text):
    """
    Clean and normalize text for embedding generation
    
    Args:
        text: Input text string
        
    Returns:
        Cleaned text string
    """
    if not text or not isinstance(text, str):
        return ""
    
    # Remove excessive whitespace
    text = re.sub(r'\s+', ' ', text)
    
    # Remove control characters
    text = re.sub(r'[\x00-\x1f\x7f-\x9f]', '', text)
    
    # Trim to max length
    if len(text) > MAX_TEXT_LENGTH:
        text = text[:MAX_TEXT_LENGTH]
    
    return text.strip()

def load_model():
    """Load the sentence transformer model (cached globally for performance)"""
    global _model_instance
    
    if _model_instance is not None:
        return _model_instance
    
    try:
        print(json.dumps({"status": "Loading model..."}), file=sys.stderr)
        _model_instance = SentenceTransformer(MODEL_NAME)
        print(json.dumps({"status": "Model loaded successfully"}), file=sys.stderr)
        return _model_instance
    except Exception as e:
        print(json.dumps({"error": f"Failed to load model: {str(e)}"}), file=sys.stderr)
        sys.exit(1)

def generate_embeddings(texts):
    """
    Generate embeddings for a list of texts
    
    Args:
        texts: List of text strings
        
    Returns:
        List of embedding vectors
    """
    try:
        # Clean and validate all texts
        cleaned_texts = []
        for i, text in enumerate(texts):
            # Ensure text is a string
            if not isinstance(text, str):
                text = str(text)
            
            cleaned = clean_text(text)
            if not cleaned:
                # Use placeholder for empty texts
                cleaned = "empty document"
            cleaned_texts.append(cleaned)
        
        # Validate that we have valid strings
        if not all(isinstance(t, str) and len(t) > 0 for t in cleaned_texts):
            raise ValueError("All texts must be non-empty strings after cleaning")
        
        # Load model (cached after first load for performance)
        model = load_model()
        
        # OPTIMIZATION: Increase batch size for better performance
        # Larger batch = fewer iterations = faster processing
        optimal_batch_size = min(64, len(cleaned_texts))  # Use 64 or text count, whichever is smaller
        
        # Generate embeddings with optimized settings
        embeddings = model.encode(
            cleaned_texts,
            convert_to_numpy=True,
            show_progress_bar=False,
            batch_size=optimal_batch_size,  # Optimized batch size
            normalize_embeddings=True,
            convert_to_tensor=False,  # Return numpy arrays (faster)
            device='cpu'  # Explicit CPU (can change to 'cuda' if GPU available)
        )
        
        # Convert numpy arrays to lists for JSON serialization
        embeddings_list = [emb.tolist() for emb in embeddings]
        
        return embeddings_list
    except Exception as e:
        print(json.dumps({"error": f"Failed to generate embeddings: {str(e)}"}), file=sys.stderr)
        sys.exit(1)

def main():
    """Main function to handle input and output"""
    try:
        # Read input from stdin
        input_data = sys.stdin.read()
        
        if not input_data:
            print(json.dumps({"error": "No input provided"}), file=sys.stderr)
            sys.exit(1)
        
        # Parse JSON input
        data = json.loads(input_data)
        
        if "texts" not in data:
            print(json.dumps({"error": "Missing 'texts' field in input"}), file=sys.stderr)
            sys.exit(1)
        
        texts = data["texts"]
        
        # Validate texts is a list
        if not isinstance(texts, list):
            print(json.dumps({"error": f"texts must be a list, got {type(texts).__name__}"}), file=sys.stderr)
            sys.exit(1)
        
        if len(texts) == 0:
            print(json.dumps({"error": "texts list is empty"}), file=sys.stderr)
            sys.exit(1)
        
        # Validate text count
        if len(texts) > 100:
            print(json.dumps({"error": f"Too many texts: {len(texts)}. Maximum is 100 per batch"}), file=sys.stderr)
            sys.exit(1)
        
        # Validate each text item
        for i, text in enumerate(texts):
            if not isinstance(text, str):
                print(json.dumps({"error": f"Text at index {i} is not a string: {type(text).__name__}"}), file=sys.stderr)
                sys.exit(1)
        
        # Generate embeddings
        embeddings = generate_embeddings(texts)
        
        # Output results as JSON
        result = {
            "success": True,
            "embeddings": embeddings,
            "model": MODEL_NAME,
            "dimensions": len(embeddings[0]) if embeddings else 0
        }
        
        print(json.dumps(result))
        
    except json.JSONDecodeError as e:
        print(json.dumps({"error": f"Invalid JSON input: {str(e)}"}), file=sys.stderr)
        sys.exit(1)
    except Exception as e:
        print(json.dumps({"error": f"Unexpected error: {str(e)}"}), file=sys.stderr)
        sys.exit(1)

if __name__ == "__main__":
    main()
