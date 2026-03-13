# ⚡ Quick Start: Add Test Documents

## 🎯 The Problem

You're seeing: **"1 of 1 documents indexed"**

This means only 1 file is in your system. The test documents need to be added!

---

## ✅ Solution (3 Steps - Takes 2 Minutes)

### Step 1: Create Test Files Folder

**Windows:**
```bash
# Double-click this file:
create-test-files.bat
```

**Mac/Linux:**
```bash
# Run this command:
cp test-documents/*.txt test-files-to-upload/
```

**Result:** You'll have a `test-files-to-upload` folder with 12 files

---

### Step 2: Add Folder in Your App

1. Start your app: `npm run dev` (in frontend folder)
2. Go to **Sources** page
3. Click **"Add Source"** button
4. Select the `test-files-to-upload` folder
5. Click **"Allow"** when browser asks for permission

**Result:** Folder appears in your Sources list

---

### Step 3: Wait for Indexing

1. Look for embedding status
2. Wait until it says: **"12 of 12 documents indexed"**
3. Open Semantic Search (🔍 button)
4. Search for "machine learning"

**Result:** You'll see multiple results with filters!

---

## 🎉 That's It!

Now you can test:
- ✅ All file types (PDF, DOCX, TXT, XLSX)
- ✅ All languages (English, Spanish, French, German)
- ✅ All tags and sources
- ✅ All date ranges
- ✅ Filter combinations
- ✅ Beautiful flashcard results

---

## 🔍 Quick Test

After setup, try this:

```
1. Search: "machine learning"
   → Should show 3-4 results

2. Filter by: Type = PDF
   → Should show 4 PDF files

3. Filter by: Language = Spanish
   → Should show 1 Spanish file

4. Filter by: Tags = "tutorial"
   → Should show 5 tutorial files

5. Filter by: Date = Last 7 days
   → Should show 2 recent files
```

---

## ❓ Still Showing Only 1 Document?

**Check:**
1. Did you add the folder through Sources page? ✓
2. Did you grant folder permission? ✓
3. Is indexing complete (12 of 12)? ✓
4. Did you refresh the page? ✓

**If still not working:**
- Check browser console (F12) for errors
- Make sure backend/embedding service is running
- Try removing and re-adding the source

---

## 📚 More Help

- **Detailed guide**: See `HOW-TO-ADD-TEST-DOCUMENTS.md`
- **Testing guide**: See `test-documents/TESTING-GUIDE.md`
- **File matrix**: See `test-documents/FILE-MATRIX.md`

---

**Ready? Run `create-test-files.bat` and add the folder!** 🚀
