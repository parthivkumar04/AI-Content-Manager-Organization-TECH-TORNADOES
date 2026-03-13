/**
 * Script to create actual test files from the test-documents folder
 * Run this with: node create-test-files.js
 */

const fs = require('fs');
const path = require('path');

const sourceDir = path.join(__dirname, 'test-documents');
const outputDir = path.join(__dirname, 'test-files-to-upload');

// Create output directory
if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

// Read all .txt files from test-documents
const files = fs.readdirSync(sourceDir).filter(f => f.endsWith('.txt'));

console.log(`Found ${files.length} test document files`);
console.log('Creating actual files...\n');

files.forEach(file => {
  const sourcePath = path.join(sourceDir, file);
  const content = fs.readFileSync(sourcePath, 'utf8');
  
  // Extract the actual filename from the content
  const filenameMatch = content.match(/FILENAME:\s*(.+)/);
  const actualFilename = filenameMatch ? filenameMatch[1].trim() : file;
  
  // Create the file with proper extension
  const outputPath = path.join(outputDir, actualFilename);
  fs.writeFileSync(outputPath, content, 'utf8');
  
  console.log(`✅ Created: ${actualFilename}`);
});

console.log(`\n✨ Done! ${files.length} files created in: ${outputDir}`);
console.log('\nNext steps:');
console.log('1. Go to your app\'s Sources page');
console.log('2. Click "Add Source"');
console.log(`3. Select the folder: ${outputDir}`);
console.log('4. Wait for indexing to complete');
console.log('5. Try semantic search!');
