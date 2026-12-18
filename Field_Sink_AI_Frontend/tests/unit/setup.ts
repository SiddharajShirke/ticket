import '@testing-library/jest-dom/vitest';
import { configure } from '@testing-library/react';

// Screens are lazy-loaded route modules behind the shell; the first render in a cold jsdom can exceed the 1 s default.
configure({ asyncUtilTimeout: 4000 });
