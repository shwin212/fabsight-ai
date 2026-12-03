/* FabSight AI — synthetic-data diagnostic prototype. */
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.FabSight=api;})(typeof window!=='undefined'?window:globalThis,()=>{
'use strict';
const TYPES=['Clean','Edge ring','Scratch','Cluster','Center spot','Random'];
const CAUSES={
'Clean':['No strong defect pattern observed.','Continue routine process monitoring.'],
'Edge ring':['Potential edge-bead, coating, polishing, or handling nonuniformity.','Inspect edge exclusion, radial thickness profiles, and recent tool changes.'],
'Scratch':['Potential mechanical contact, handling, or polishing-related damage.','Review handling events; compare microscopy images and scratch orientation across wafers.'],
'Cluster':['Potential localized particle contamination or local process nonuniformity.','Inspect the affected area using microscopy and check neighboring wafers for recurrence.'],
'Center spot':['Potential center-region deposition, temperature, or flow nonuniformity.','Compare center-to-edge process measurements and reference wafers.'],
'Random':['Potential distributed particle contamination or measurement variation.','Review inspection calibration, chamber condition, particle counts, and lot history.']};
function seeded(seed){let a=seed>>>0;return()=>{a=(1664525*a+1013904223)>>>0;return a/4294967296;};}
function normal(r){return Math.sqrt(-2*Math.log(Math.max(r(),1e-12)))*Math.cos(2*Math.PI*r());}
function synth(type='Cluster',seed=42,n=35,severity=1){if(!TYPES.includes(type))throw Error('Unknown scenario');const r=seeded(seed),out=[];const theta=r()*Math.PI, ox=(r()-.5)*.75, oy=(r()-.5)*.75, offset=(r()-.5)*.24;
for(let j=0;j<n;j++)for(let i=0;i<n;i++){const x=(i-(n-1)/2)/((n-1)/2),y=(j-(n-1)/2)/((n-1)/2),radius=Math.hypot(x,y);if(radius>1)continue;
let d=0;
if(type==='Edge ring')d=5.5*Math.exp(-(((radius-.9)/.055)**2) / 2);
if(type==='Scratch')d=6*Math.exp(-(((x*Math.sin(theta)-y*Math.cos(theta)-offset)/.04)**2)/2)*(Math.abs(x*Math.cos(theta)+y*Math.sin(theta))<.8);
if(type==='Cluster')d=7*Math.exp(-((x-ox)**2+(y-oy)**2)/(.145**2*2));
if(type==='Center spot')d=6.8*Math.exp(-(radius**2)/(.15**2*2));
if(type==='Random')d=r()<.09?5+r()*3:0;
out.push({x:i,y:j,value:+(100+normal(r)*.7+d*severity).toFixed(3)});}
return out;}
function quantile(a,q){const s=[...a].sort((x,y)=>x-y);return s[Math.floor((s.length-1)*q)];}
function median(a){return quantile(a,.5);}
function analyze(points,threshold=3){if(!Array.isArray(points)||points.length<25)throw Error('Upload at least 25 valid die measurements.');
const val=points.map(p=>p.value);const center=median(val);const sigma=Math.max(1.4826*median(val.map(v=>Math.abs(v-center))),1e-9);
const x0=Math.min(...points.map(p=>p.x)),x1=Math.max(...points.map(p=>p.x)),y0=Math.min(...points.map(p=>p.y)),y1=Math.max(...points.map(p=>p.y));
const dx=(x1-x0)/2,dy=(y1-y0)/2;if(!dx||!dy)throw Error('Measurements must span both x and y.');
const scored=points.map(p=>{const u=(p.x-x0-dx)/dx,v=(p.y-y0-dy)/dy,z=(p.value-center)/sigma;return {...p,u,v,z,bad:Math.abs(z)>threshold};});
const bad=scored.filter(p=>p.bad),f=bad.length/scored.length;
const rmean=bad.length?bad.reduce((s,p)=>s+Math.hypot(p.u,p.v),0)/bad.length:0;
const edge=bad.length?bad.filter(p=>Math.hypot(p.u,p.v)>.76).length/bad.length:0;
const central=bad.length?bad.filter(p=>Math.hypot(p.u,p.v)<.36).length/bad.length:0;
const mx=bad.length?bad.reduce((s,p)=>s+p.u,0)/bad.length:0,my=bad.length?bad.reduce((s,p)=>s+p.v,0)/bad.length:0;
const varx=bad.length?bad.reduce((s,p)=>s+(p.u-mx)**2,0)/bad.length:0,vary=bad.length?bad.reduce((s,p)=>s+(p.v-my)**2,0)/bad.length:0,cov=bad.length?bad.reduce((s,p)=>s+(p.u-mx)*(p.v-my),0)/bad.length:0;
const anis=(varx+vary)>0?Math.sqrt((varx-vary)**2+4*cov**2)/(varx+vary):0;
const badSet=new Set(bad.map(p=>p.x+','+p.y));const stepsX=[...new Set(points.map(p=>p.x))].sort((a,b)=>a-b),stepsY=[...new Set(points.map(p=>p.y))].sort((a,b)=>a-b);const sx=median(stepsX.slice(1).map((v,i)=>v-stepsX[i]))||1,sy=median(stepsY.slice(1).map((v,i)=>v-stepsY[i]))||1;
const adjacent=bad.length?bad.filter(p=>[[sx,0],[-sx,0],[0,sy],[0,-sy]].some(([a,b])=>badSet.has((p.x+a)+','+(p.y+b)))).length/bad.length:0;
return {scored,bad,center,sigma,threshold,yield:1-f,features:[f*5,rmean,edge,central,Math.hypot(mx,my),anis,adjacent,Math.sqrt(varx+vary)],range:[x0,x1,y0,y1]};}
let training=null;
function train(){return TYPES.flatMap((type,k)=>Array.from({length:18},(_,i)=>({type,features:analyze(synth(type,1000+k*100+i,35,.8+i/40)).features})));}
function classify(result){if(!training)training=train();const a=result.features;const weights=[3,1,1,1,1,1,2,1];const rankings=training.map(t=>({type:t.type,dist:Math.sqrt(t.features.reduce((s,b,i)=>s+weights[i]*(a[i]-b)**2,0))})).sort((a,b)=>a.dist-b.dist).slice(0,7);const votes={};for(const v of rankings)votes[v.type]=(votes[v.type]||0)+1/(v.dist+.05);const sorted=Object.entries(votes).sort((a,b)=>b[1]-a[1]);const sum=sorted.reduce((s,p)=>s+p[1],0);return {label:sorted[0][0],agreement:rankings.filter(v=>v.type===sorted[0][0]).length/7,rankings:sorted.map(([label,score])=>({label,score:score/sum})),guidance:CAUSES[sorted[0][0]]};}
function parseCSV(text){const lines=text.replace(/^\uFEFF/,'').trim().split(/\r?\n/);const head=lines.shift().toLowerCase().split(',').map(s=>s.trim().replace(/^"|"$/g,''));let indices=['x','y','value'].map(s=>head.indexOf(s));if(indices.some(i=>i<0))throw Error('CSV headers must include x,y,value.');
let seen=new Set();let points=lines.filter(x=>x.trim()).map((line,i)=>{const cells=line.split(',').map(x=>x.trim().replace(/^"|"$/g,''));const nums=indices.map(j=>cells[j]===''||cells[j]===undefined?NaN:Number(cells[j]));if(nums.some(v=>!Number.isFinite(v)))throw Error('Invalid numerical measurement on row '+(i+2));const [x,y,value]=nums,key=x+','+y;if(seen.has(key))throw Error('Duplicate die at row '+(i+2));seen.add(key);return {x,y,value};});if(points.length>15000)throw Error('Maximum 15,000 measurements.');return points;}
return {TYPES,CAUSES,synth,analyze,classify,parseCSV};
});
