import type { StorybookConfig } from '@storybook/react-vite';
import { fileURLToPath } from 'node:url';
export default {
  framework: '@storybook/react-vite',
  stories: ['../src/**/*.stories.tsx'],
  addons: ['@storybook/addon-a11y'],

  core: {
    disableTelemetry: true,
    builder: {
      name: '@storybook/builder-vite',
      options: { viteConfigPath: fileURLToPath(new URL('./vite.config.ts', import.meta.url)) }
    }
  }
} satisfies StorybookConfig;
