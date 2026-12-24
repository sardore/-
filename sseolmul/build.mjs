import { build } from 'esbuild'; import fs from 'fs'; import { execFileSync } from 'child_process';
if (process.argv.includes('--font')) execFileSync('python3', ['fonts.py'], { stdio: 'inherit' });
const r = await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', target: 'es2020', write: false, legalComments: 'none', logLevel: 'error' });
const h = fs.readFileSync('src/index.html', 'utf8').replace('/*FONT*/', () => fs.existsSync('src/font.css') ? fs.readFileSync('src/font.css', 'utf8') : '').replace('<!--GAME-->', () => '<script>' + r.outputFiles[0].text.replace(/<\/script/g, '<\\/script') + '</script>'); fs.writeFileSync('index.html', h); console.log((h.length / 1048576).toFixed(2) + ' MB');
