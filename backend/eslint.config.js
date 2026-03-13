export default [
  {
    ignores: [
      'node_modules/**',
      'coverage/**',
      'dist/**',
      '**/*.test.js',
      '__tests__/**'
    ]
  },
  {
    files: ['**/*.js'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: {
        console: 'readonly',
        process: 'readonly',
        __dirname: 'readonly',
        __filename: 'readonly',
        Buffer: 'readonly',
        setTimeout: 'readonly',
        clearTimeout: 'readonly',
        setInterval: 'readonly',
        clearInterval: 'readonly',
        setImmediate: 'readonly',
        clearImmediate: 'readonly',
        global: 'readonly',
        module: 'readonly',
        require: 'readonly',
        exports: 'readonly',
        URL: 'readonly',
        URLSearchParams: 'readonly',
        fetch: 'readonly',
        FormData: 'readonly'
      }
    },
    rules: {
      // Error Prevention
      'no-unused-vars': 'off', // Disabled to reduce noise
      'no-undef': 'error',
      'no-console': 'off',
      'no-debugger': 'warn',
      
      // Best Practices
      'eqeqeq': ['warn', 'always'],
      'curly': ['warn', 'all'],
      'no-eval': 'error',
      'no-implied-eval': 'error',
      'no-with': 'error',
      'no-new-func': 'error',
      
      // Security
      'no-unsafe-negation': 'error',
      'no-prototype-builtins': 'warn',
      
      // Code Style (disabled to focus on critical issues)
      'semi': 'off',
      'quotes': 'off',
      'indent': 'off',
      'comma-dangle': 'off',
      'no-trailing-spaces': 'off',
      'eol-last': 'off',
      'object-curly-spacing': 'off',
      'array-bracket-spacing': 'off',
      'space-before-function-paren': 'off',
      
      // ES6+
      'prefer-const': 'off',
      'no-var': 'warn', // Keep this as it's important
      'arrow-spacing': 'off',
      'template-curly-spacing': 'off'
    }
  }
];
