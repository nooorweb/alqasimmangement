const { spawn, spawnSync } = require('node:child_process');
const path = require('node:path');

const children = [];
let stopping = false;

function stop(exitCode = 0) {
  if (stopping) return;
  stopping = true;
  for (const child of children) {
    if (!child.pid || child.exitCode !== null) continue;
    if (process.platform === 'win32') {
      spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
    } else {
      child.kill('SIGTERM');
    }
  }
  process.exit(exitCode);
}

function start(command, args, folder) {
  const child = spawn(command, args, {
    cwd: path.join(__dirname, folder),
    stdio: 'inherit',
    windowsHide: true,
  });
  children.push(child);
  child.on('error', (error) => {
    console.error(`Unable to start ${folder}: ${error.message}`);
    stop(1);
  });
  child.on('exit', (code) => {
    if (!stopping) stop(code ?? 1);
  });
}

process.on('SIGINT', () => stop());
process.on('SIGTERM', () => stop());

console.log('Al Qasim Management System: http://localhost:3001');
console.log('Laravel API: http://localhost:8000/api');
console.log('Press Ctrl+C to stop both servers.');
start('php', ['artisan', 'serve', '--host=127.0.0.1', '--port=8000'], 'backend');
if (process.platform === 'win32') {
  start(process.env.ComSpec || 'cmd.exe', ['/d', '/s', '/c', 'npm run dev'], 'frontend');
} else {
  start('npm', ['run', 'dev'], 'frontend');
}
