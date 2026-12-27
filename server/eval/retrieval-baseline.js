// Provider-free, reproducible lexical evidence baseline. This is NOT the
// production hybrid retrieval (no Postgres, Pinecone, embeddings or LLM).
const fs=require('node:fs');
const path=require('node:path');
const {chunkDocument}=require('../src/services/chunking');
const {reciprocalRankFusion}=require('../src/services/rrf');
const {contains}=require('./score-evidence');
const questions=require('./golden-questions.json');
const STOP=new Set('a an and are as at be by can did do does for from had has have how i in is it of on or that the their this to was were what when where which who why will with would you your'.split(' '));
const words=s=>String(s||'').normalize('NFKC').toLowerCase().match(/[\p{L}\p{N}]+/gu)||[];
const tokens=s=>words(s).filter(w=>!STOP.has(w));
function baseline(documents=[{filename:'golden-document.md',text:fs.readFileSync(path.join(__dirname,'golden-document.md'),'utf8')}], cases=questions) {
  const chunks=documents.flatMap(doc=>chunkDocument(doc.text,doc.filename)).map((c,i)=>({...c,id:String(i),tokens:tokens(c.text),heading:tokens(c.section)}));
  const df=new Map();
  for(const c of chunks) for(const t of new Set(c.tokens)) df.set(t,(df.get(t)||0)+1);
  const avg=chunks.reduce((s,c)=>s+c.tokens.length,0)/chunks.length;
  function rank(question) {
    const q=[...new Set(tokens(question))];
    const lexical=chunks.map(c=>{
      const score=q.reduce((s,t)=>{
        const tf=c.tokens.filter(x=>x===t).length;
        if(!tf)return s;
        const idf=Math.log(1+(chunks.length-(df.get(t)||0)+.5)/((df.get(t)||0)+.5));
        return s+idf*tf*2.2/(tf+1.2*(.25+.75*c.tokens.length/avg));
      },0);
      return {id:c.id,score};
    }).sort((a,b)=>b.score-a.score).filter(c=>c.score>0);
    const heading=chunks.map(c=>({id:c.id,score:q.filter(t=>c.heading.includes(t)).length})).sort((a,b)=>b.score-a.score).filter(c=>c.score>0);
    return {lexical, fusion:reciprocalRankFusion([lexical,heading])};
  }
  const eligible=cases.filter(q=>!q.shouldAbstain&&q.expectedKeywords?.length);
  const rows=eligible.map(q=>{
    const ranked=rank(q.question);
    const coverage=(list,k)=>q.expectedKeywords.every(f=>contains(list.slice(0,k).map(c=>chunks[Number(c.id)].text).join('\n'),f));
    return {id:q.id,type:q.type,lexicalAt1:coverage(ranked.lexical,1),lexicalAt3:coverage(ranked.lexical,3),fusionAt1:coverage(ranked.fusion,1),fusionAt3:coverage(ranked.fusion,3)};
  });
  const metrics=rs=>({cases:rs.length,lexicalAt1:rs.filter(x=>x.lexicalAt1).length,lexicalAt3:rs.filter(x=>x.lexicalAt3).length,fusionAt1:rs.filter(x=>x.fusionAt1).length,fusionAt3:rs.filter(x=>x.fusionAt3).length});
  return {mode:'offline lexical retrieval proxy',chunks:chunks.length,excludedAbstention:cases.length-eligible.length,overall:metrics(rows),byType:Object.fromEntries([...new Set(rows.map(r=>r.type))].map(t=>[t,metrics(rows.filter(r=>r.type===t))])),missesAt3:rows.filter(r=>!r.fusionAt3).map(r=>r.id),note:'Full reference keyword coverage on retrieved chunks, not semantic accuracy or production retrieval.'};
}
if(require.main===module)console.log(JSON.stringify(baseline(),null,2));
module.exports={baseline};
