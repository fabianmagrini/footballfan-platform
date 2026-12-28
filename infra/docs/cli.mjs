import { coverage, links } from './check.mjs';
const mode = process.argv[2];
if (!['all', 'links', 'coverage', 'contracts', 'generate'].includes(mode))
  throw Error('Unknown documentation command');
if (mode === 'links' || mode === 'all') links();
if (mode === 'coverage' || mode === 'all') coverage();
if (['all', 'contracts', 'generate'].includes(mode)) {
  const { references } = await import('./references.mjs');
  references(mode === 'generate');
}
