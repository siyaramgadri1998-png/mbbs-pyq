/* node tools/check_art.js : every chapter of index.html has a picture in art.js, and each one draws cleanly */
const fs=require('fs'),path=require('path'),root=path.join(__dirname,'..');
global.window={};eval(fs.readFileSync(path.join(root,'art.js'),'utf8'));
const page=fs.readFileSync(path.join(root,'index.html'),'utf8');
for(const k of ['pharma','patho','micro']){
  const d=JSON.parse(page.match(new RegExp('id="data-'+k+'">(.*?)</script>','s'))[1]),n=window.art.count(k);
  if(n!==d.chapters.length) throw Error(`${k}: ${d.chapters.length} chapters but ${n} pictures`);
  for(const c of d.chapters) if(/NaN|undefined/.test(window.art.svg(k,c.no))) throw Error(`${k} ${c.no}: broken drawing`);
  console.log(k,n,'pictures ok');
}
