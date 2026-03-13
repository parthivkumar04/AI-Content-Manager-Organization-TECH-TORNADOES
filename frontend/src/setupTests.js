import "@testing-library/jest-dom";
import { TextEncoder, TextDecoder } from "util";

// Polyfill for TextEncoder/TextDecoder (needed by react-router-dom)
global.TextEncoder = TextEncoder;
global.TextDecoder = TextDecoder;

// Set API URL for tests (used by auth.js)
globalThis.__TEST_API_URL__ = "http://localhost:5050";

// Suppress React act() warnings globally for async state updates
const originalError = console.error;
beforeAll(() => {
    console.error = (...args) => {
        const message = String(args[0]);
        // Suppress act() warnings - these are expected for components with async operations
        if (message.includes('inside a test was not wrapped in act') ||
            message.includes('An update to')) {
            return;
        }
        originalError.call(console, ...args);
    };
});

afterAll(() => {
    console.error = originalError;
});
