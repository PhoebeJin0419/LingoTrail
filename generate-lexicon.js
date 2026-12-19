const fs=require('fs'),path=require('path'),dir=__dirname;
let ranks=new Map(fs.readFileSync(path.join(dir,'frequency-reference.txt'),'utf8').trim().split('\n').map((l,i)=>[l.split(' ')[0],i+1]));
let seen=new Set(),rows=[];
for(let l of fs.readFileSync(path.join(dir,'lexicon.tsv'),'utf8').trim().split('\n')){
let [word,...m]=l.split(' '),rank=ranks.get(word);
if(!seen.has(word)&&rank&&rank<=10000)rows.push({word,meaning:m.join(' '),rank});seen.add(word)
}
rows.sort((a,b)=>a.rank-b.rank);
fs.writeFileSync(path.join(dir,'lexicon.js'),'// Adapted from FrequencyWords 2018 (CC BY-SA 4.0); Chinese glosses added.\nconst LEXICON='+JSON.stringify(rows)+';\nconst BANDS=[1000,2000,4000,6000,8000,10000];\n');
