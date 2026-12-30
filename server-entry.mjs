import { spawn } from 'node:child_process';

const port = process.env.PORT || '8080';
const host = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';

const child = spawn(
  './node_modules/.bin/next',
  ['start', '-H', host, '-p', port],
  { stdio: 'inherit', env: process.env },
);

child.on('exit', (code) => {
  process.exit(code ?? 0);
});

console.log(`CodePulse listening on http://localhost:${port}`);
