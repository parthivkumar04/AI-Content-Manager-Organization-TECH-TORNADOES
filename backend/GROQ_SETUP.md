# Groq AI Classification Setup

## What is Groq?

Groq provides **super fast, free LLM API** for AI classification. It's much better than keyword-based classification!

## Benefits

✅ **Free** - No cost for API calls  
✅ **Fast** - Responses in milliseconds  
✅ **Smart** - Actually reads and understands your documents  
✅ **Multilingual** - Works with any language  
✅ **Better Categories** - Creates meaningful, descriptive names  

## Setup (2 minutes)

### Step 1: Get Free API Key

1. Go to https://console.groq.com
2. Sign up (free, no credit card needed)
3. Go to "API Keys" section
4. Click "Create API Key"
5. Copy your key (starts with `gsk_...`)

### Step 2: Add to .env

Open your `.env` file and add:

```bash
GROQ_API_KEY=gsk_your_key_here
```

### Step 3: Restart Backend

```bash
# Stop backend (Ctrl+C)
# Start again
npm run dev
```

That's it! 🎉

## How It Works

**Without Groq** (keyword-based):
```
Keywords: meeting, agenda, discussion
↓
Category: "Meeting & Agenda"
```

**With Groq** (AI-powered):
```
Reads actual document content
↓
Understands context and meaning
↓
Category: "Meeting Notes" or "Project Planning" or "Financial Reports"
```

## Example Results

### Before (Keyword-based):
- "Financial & Report"
- "Data & Project"
- "Meeting & Agenda"

### After (Groq AI):
- "Financial Reports"
- "Data Science Projects"
- "Meeting Notes"

## Verification

When you run classification, check the backend console:

**With Groq:**
```
🚀 Using Groq AI for intelligent classification
✅ Cluster 1: "Meeting Notes" (Groq AI, 3 docs)
✅ Cluster 2: "Financial Reports" (Groq AI, 2 docs)
```

**Without Groq:**
```
📝 Using keyword-based classification (add GROQ_API_KEY for better results)
Cluster 1: "Meeting & Agenda" (keyword-based, 3 docs)
```

## Troubleshooting

### "Groq API key not found"
- Make sure you added `GROQ_API_KEY=...` to `.env`
- Restart the backend server
- Check there are no typos in the key

### "Groq classification error"
- Check your API key is valid
- Check internet connection
- System will automatically fall back to keyword-based classification

### Still getting bad categories
- Make sure documents have actual text content
- Check backend logs for extracted keywords
- Verify embeddings were generated with text content

## API Limits

Groq free tier:
- **30 requests per minute**
- **14,400 requests per day**
- More than enough for document classification!

## Cost

**$0.00** - Completely free! 🎉

## Support

If you have issues:
1. Check backend console logs
2. Verify API key is correct
3. Make sure `.env` file is in the backend folder
4. Restart backend after adding the key

---

**Get your free API key**: https://console.groq.com
