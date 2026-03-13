@echo off
echo Creating test files for upload...
echo.

REM Create output directory
if not exist "test-files-to-upload" mkdir "test-files-to-upload"

REM Copy all test document files
xcopy "test-documents\*.txt" "test-files-to-upload\" /Y /Q

echo.
echo ✅ Done! Test files created in: test-files-to-upload\
echo.
echo Next steps:
echo 1. Go to your app's Sources page
echo 2. Click "Add Source" button
echo 3. Select the "test-files-to-upload" folder
echo 4. Grant permission when browser asks
echo 5. Wait for indexing to complete (should show "12 of 12 documents indexed")
echo 6. Open Semantic Search and try searching!
echo.
pause
