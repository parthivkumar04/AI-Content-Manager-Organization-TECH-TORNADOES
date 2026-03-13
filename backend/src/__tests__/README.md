# AI Classification Tests

This directory contains comprehensive tests for the AI-powered document classification feature.

## Test Files

### `classification.test.js`
Tests for the auto-classification and clustering functionality.

**Test Coverage:**
- **Classification Service Tests**
  - Document classification based on taxonomy
  - Suggestion generation for documents
  - Batch classification of multiple documents
  - Classification metadata storage in embeddings

- **Clustering Service Tests**
  - Similarity-based document clustering
  - Cluster name generation
  - Theme detection (Travel, Technology, Fitness, Recipes, etc.)
  - Embedding updates with cluster categories

- **Classification API Endpoints**
  - `POST /api/classification/classify` - Single document classification
  - `POST /api/classification/classify-batch` - Batch classification
  - `GET /api/classification/suggestions/:documentId` - Get category suggestions
  - `POST /api/classification/cluster` - Cluster documents
  - `GET /api/classification/categories` - Get all document categories
  - Authentication and validation tests

- **Theme Detection Tests**
  - Technology theme detection
  - Travel & Tourism theme detection
  - Fitness & Health theme detection
  - Recipes & Cooking theme detection
  - Unknown theme handling

- **Edge Cases**
  - Documents without embeddings
  - Users without taxonomy
  - Single document clustering
  - Empty document sets

### `taxonomy.test.js`
Tests for taxonomy management functionality.

**Test Coverage:**
- **Taxonomy Service Tests**
  - Creating new taxonomies
  - Updating existing taxonomies
  - Getting user taxonomy
  - Adding categories
  - Updating categories
  - Deleting categories
  - Duplicate category name prevention

- **Taxonomy API Endpoints**
  - `GET /api/taxonomy` - Get user taxonomy
  - `POST /api/taxonomy` - Create/update taxonomy
  - `POST /api/taxonomy/category` - Add category
  - `PUT /api/taxonomy/category/:categoryId` - Update category
  - `DELETE /api/taxonomy/category/:categoryId` - Delete category
  - Authentication and validation tests

- **Edge Cases**
  - Empty categories array
  - Categories with empty keywords
  - Non-existent category operations
  - Whitespace trimming

## Running Tests

### Run all tests
```bash
npm test
```

### Run tests in watch mode
```bash
npm run test:watch
```

### Run tests with coverage
```bash
npm run test:coverage
```

### Run specific test file
```bash
npm test classification.test.js
npm test taxonomy.test.js
```

## Test Database

Tests use a separate test database to avoid affecting production data:
- Default: `mongodb://localhost:27017/test-classification-db`
- Can be configured via `TEST_MONGODB_URI` environment variable

## Test Structure

Each test file follows this structure:
1. **Setup** - Database connection and test user creation
2. **Test Suites** - Grouped by functionality
3. **Cleanup** - Database cleanup after tests
4. **Assertions** - Using Jest matchers

## Key Testing Patterns

### Authentication
All API endpoint tests include authentication using JWT tokens:
```javascript
const response = await request(app)
  .post("/api/classification/classify")
  .set("Authorization", `Bearer ${authToken}`)
  .send({ documentId: "test.txt" });
```

### Mock Data
Tests create realistic mock embeddings and taxonomies:
```javascript
await Embedding.create({
  documentId: "test.txt",
  userId: testUser.id,
  embedding: Array(384).fill(0).map(() => Math.random()),
  textContent: "Sample text content",
  metadata: { fileName: "test.txt" }
});
```

### Service Testing
Direct service method testing for unit tests:
```javascript
const result = await classificationService.classifyDocument("test.txt", userId);
expect(result.success).toBe(true);
```

### API Testing
Integration testing using supertest:
```javascript
const response = await request(app)
  .post("/api/classification/classify")
  .set("Authorization", `Bearer ${authToken}`)
  .send({ documentId: "test.txt" });
```

## Coverage Goals

- **Statements**: > 80%
- **Branches**: > 75%
- **Functions**: > 80%
- **Lines**: > 80%

## Adding New Tests

When adding new classification features:

1. Add unit tests for service methods
2. Add integration tests for API endpoints
3. Add edge case tests
4. Update this README with new test coverage

## Troubleshooting

### Tests failing with database connection errors
- Ensure MongoDB is running locally
- Check `TEST_MONGODB_URI` environment variable
- Verify database permissions

### Tests timing out
- Increase Jest timeout in test file:
  ```javascript
  jest.setTimeout(10000); // 10 seconds
  ```

### Mock data issues
- Ensure embeddings have correct dimensions (384 for sentence-transformers)
- Verify user IDs match between collections
- Check that taxonomy exists before classification tests
