const assert=require('node:assert/strict');
const M=require('./model.js');
let tested=0,correct=0;
for(const type of M.TYPES){
  for(let seed=12;seed<22;seed++){
    const data=M.synth(type,seed);
    const a=M.analyze(data);const c=M.classify(a);
    assert.equal(data.length,901);
    assert.ok(a.yield>=0&&a.yield<=1);
    assert.equal(a.bad.length+a.scored.filter(p=>!p.bad).length,data.length);
    assert.ok(M.TYPES.includes(c.label));tested++;correct+=Number(type===c.label);
  }
}
assert.ok(correct/tested>=.75,'Synthetic holdout accuracy below threshold');
assert.deepEqual(M.parseCSV('x,y,value\n0,1,2\n2,1,3'),[{x:0,y:1,value:2},{x:2,y:1,value:3}]);
assert.throws(()=>M.parseCSV('x,y,value\n0,1,foo'));
assert.throws(()=>M.parseCSV('x,y,value\n0,1,2\n0,1,3'));
assert.throws(()=>M.analyze([]));
console.log('All tests passed; synthetic holdout: '+correct+'/'+tested+' ('+(100*correct/tested).toFixed(1)+'%). Not real-wafer validation.');
