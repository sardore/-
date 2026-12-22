import {build} from 'esbuild';import fs from 'fs';
const r=await build({entryPoints:['src/main.js'],bundle:true,minify:!process.argv.includes('--dev'),format:'iife',target:'es2020',loader:{'.glb':'binary'},write:false,legalComments:'none',logLevel:'error'});
const h=fs.readFileSync('src/index.html','utf8').replace('/*FONT*/',()=>fs.readFileSync('src/fonts.css','utf8')).replace('<!--GAME-->',()=>'<script>'+r.outputFiles[0].text.replace(/<\/script/g,'<\\/script')+'</script>');fs.writeFileSync('index.html',h);console.log((h.length/1048576).toFixed(2)+' MB');
