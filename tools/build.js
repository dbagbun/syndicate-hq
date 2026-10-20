// Bundles src/ into one self-contained syndicate-hq.html
const fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..'),out=process.argv[2]||path.join(root,'dist','syndicate-hq.html');
const css=fs.readFileSync(path.join(root,'src/styles.css'),'utf8');
const js=fs.readdirSync(path.join(root,'src/js')).filter(f=>f.endsWith('.js')).sort().map(f=>fs.readFileSync(path.join(root,'src/js',f),'utf8')).join('');
let t=fs.readFileSync(path.join(root,'src/template.html'),'utf8');
t=t.replace('/*@@CSS@@*/\n',()=>css).replace('/*@@JS@@*/\n',()=>js);
fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,t);
console.log('built',out,Math.round(t.length/1024)+'KB');
