module.exports = {
  loadModule: jest.fn(() => Promise.resolve({
    create: () => ({
      findLanguage: () => ({ language: 'en', probability: 1.0 }),
      dispose: () => {}
    })
  }))
};