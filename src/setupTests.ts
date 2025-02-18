import '@testing-library/jest-dom';
import { vi, afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

// Configure test reporter
const customReporter = {
  onRunComplete(contexts: Set<unknown>, results: { numTotalTests: number; numPassedTests: number; numFailedTests: number; testResults: any[] }) {
    console.log('\nTest Results:');
    console.log('=============');
    console.log(`Total Tests: ${results.numTotalTests}`);
    console.log(`Passed: ${results.numPassedTests}`);
    console.log(`Failed: ${results.numFailedTests}`);
    
    if (results.numFailedTests > 0) {
      console.log('\nFailed Tests:');
      results.testResults.forEach(suite => {
        suite.testResults.forEach((test: { status: string; title: string; failureMessages: string[] }) => {
          if (test.status === 'failed') {
            console.log(`❌ ${test.title}`);
            test.failureMessages.forEach(msg => console.log(`   ${msg}`));
          }
        });
      });
    }
  }
};

// Mock matchMedia if it's not available in the test environment
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation(query => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
});

// Clean up after each test
afterEach(() => {
  cleanup();
}); 