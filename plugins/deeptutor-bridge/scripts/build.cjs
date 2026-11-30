const fs = require('node:fs'); const path = require('node:path');
const root = path.resolve(__dirname, '..'); fs.mkdirSync(path.join(root, 'dist'), {recursive:true});
for (const [from,to] of [['manifest.json','manifest.json'],['src/main.js','main.js'],['src/backend.cjs','backend.cjs'],['src/styles.css','styles.css']]) fs.copyFileSync(path.join(root,from),path.join(root,'dist',to));
