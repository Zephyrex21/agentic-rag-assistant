// Offline integration diagnostic on the project's actual public engineering docs.
const fs=require('node:fs');
const path=require('node:path');
const {baseline}=require('./retrieval-baseline');
const names=['README.md','docs/engineering-case-study.md','docs/validation-report.md'];
const docs=names.map(filename=>({filename,text:fs.readFileSync(path.join(__dirname,'../..',filename),'utf8')}));
const cases=[
  {id:'doc-01',type:'fact',question:'What are the two retrieval methods and fusion algorithm?',expectedKeywords:['keyword','vector','RRF']},
  {id:'doc-02',type:'fact',question:'What storage systems and services store document vectors and metadata?',expectedKeywords:['Pinecone','Supabase']},
  {id:'doc-03',type:'fact',question:'What is the OTP expiration and attempt limit?',expectedKeywords:['10 minutes','5 attempts']},
  {id:'doc-04',type:'fact',question:'How many answerable and abstention cases are in the golden reference benchmark?',expectedKeywords:['34 answerable','11 abstention']},
  {id:'doc-05',type:'fact',question:'Which lexical fusion retrieval cases missed top three coverage?',expectedKeywords:['fact-13','synth-7']},
  {id:'doc-06',type:'fact',question:'What was the measured initial JavaScript gzip size in PR 4?',expectedKeywords:['117,935 bytes']},
  {id:'doc-07',type:'synthesis',question:'What protects quota through semantic caching and request admission?',expectedKeywords:['cache','corpus','quota']},
  {id:'doc-08',type:'synthesis',question:'What fallback provider helps when Groq is unreachable?',expectedKeywords:['Mistral','Groq']}
];
const result=baseline(docs,cases);
console.log(JSON.stringify({...result,documents:names},null,2));
