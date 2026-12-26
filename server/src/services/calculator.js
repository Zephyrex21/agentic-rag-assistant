// Bounded arithmetic, no eval, no external services, no synthetic evidence.
const OPERATIONS = ['add','subtract','multiply','divide','percent_change','percent_of'];
function calculate({ operation, left, right } = {}) {
  if (!OPERATIONS.includes(operation) || ![left,right].every(n => typeof n === 'number' && Number.isFinite(n) && Math.abs(n) <= 1e12)) {
    throw new Error('Unsupported operation or non-finite/out-of-range operand');
  }
  if ((operation === 'divide' && right === 0) || (operation === 'percent_change' && left === 0)) throw new Error('Division by zero');
  const result = {add:()=>left+right,subtract:()=>left-right,multiply:()=>left*right,divide:()=>left/right,
    percent_change:()=>((right-left)/Math.abs(left))*100,percent_of:()=>left*right/100}[operation]();
  if (!Number.isFinite(result) || Math.abs(result)>1e15) throw new Error('Result out of range');
  return {operation,left,right,result:Number(result.toPrecision(12))};
}
function containsNumber(text, value) {
  // Match complete numeric tokens, including comma-grouped thousands.
  const tokens = String(text ?? '').match(/[-+]?\d+(?:,\d{3})*(?:\.\d+)?/g) || [];
  return tokens.some(token => Number(token.replace(/,/g,'')) === value);
}
function evidenceFor(calculation, chunks, question) {
  const indices = new Set();
  for (const value of [calculation.left, calculation.right]) {
    const matches = chunks.map((c,i)=>containsNumber(c.text,value) ? i+1 : null).filter(Boolean);
    if (!matches.length && !containsNumber(question,value)) return null;
    matches.forEach(i=>indices.add(i));
  }
  return indices.size ? [...indices] : null;
}
function calculationContext(calculations = [], chunks = [], question = '') {
  return calculations.slice(0,3).flatMap(c => {
    const indices = evidenceFor(c,chunks,question);
    if (!indices) return [];
    return [JSON.stringify({operation:c.operation,left:c.left,right:c.right,result:c.result,sources:indices})];
  }).join('\n');
}
module.exports = { OPERATIONS, calculate, evidenceFor, calculationContext };
