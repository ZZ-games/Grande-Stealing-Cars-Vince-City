import fs from 'fs';
const parts=fs.readdirSync('parts').filter(f=>/^\d/.test(f)).sort().map(f=>fs.readFileSync('parts/'+f,'utf8'));
const game="(function(){\n'use strict';\n"+parts.join('\n')+"\n})();";
fs.writeFileSync('game.js',game);
const three=fs.readFileSync('node_modules/three/build/three.min.js','utf8');
let html=fs.readFileSync('template.html','utf8');
html=html.replace('<script>/*THREE*/</script>',()=>'<script>'+three+'</script>').replace('<script>/*GAME*/</script>',()=>'<script>'+game+'</script>');
fs.writeFileSync('index.html',html);
console.log('index.html',(html.length/1e6).toFixed(2),'MB');
