// Suppress harmless React act() warnings for async effects
const originalError = console.error;

global.URL.createObjectURL = jest.fn(() => "blob:mock-url");
jest.mock("franc", () => ({ franc: jest.fn(() => "eng") }));


beforeAll(() => {
  console.error = (...args) => {
    if (/not wrapped in act/.test(args[0])) {return;}
    originalError.call(console, ...args);
  };
});

afterAll(() => {
  console.error = originalError;
});
