import path from 'node:path';
import fs from 'node:fs';
import {boot, OUT} from './harness.mjs';
const t=await boot('menswear');
const {page,open,check}=t;
const wait=ms=>new Promise(r=>setTimeout(r,ms));
try {
 await open();
 await page.evaluate(()=>MB.doc.load(MB.doc.newWorld('Menswear test')));
 await page.click('#design-btn'); await page.click('#person-builder-btn');await wait(500);
 await page.evaluate(()=>[...document.querySelectorAll('.vd-card')].find(b=>b.textContent.startsWith('Man')).click());
 await wait(1400);
 for(const [slot,id] of [['top','clubpolo'],['bottom','straightdenim']]){
  const ok=await page.evaluate(id=>{
   const s=[...document.querySelectorAll('.pd-slot select')].find(el=>[...el.options].some(o=>o.value===id));
   if(!s)return false;
   s.value=id;s.dispatchEvent(new Event('change',{bubbles:true}));return true;
  },id);
  await wait(400);
  check('wear '+id,ok && await page.evaluate(([slot,id])=>MB.personDesigns.list()[0].parts[slot]===id,[slot,id]));
 }
 const pd=await page.evaluate(()=>MB.personDesigns.list()[0]);
 check('reference colors',pd.colors.top==='#b3a0ce'&&pd.colors.bottom==='#6289ac',pd.parts);
 if(pd.parts.top!=='clubpolo'||pd.parts.bottom!=='straightdenim') throw Error('select failed');
 check('no additional mesh boundaries at seams',await page.evaluate(()=>{
   const P=MB.personDesigns;
   return ['top','bottom'].every(slot=>{
     const p=P.piece('man',slot,slot==='top'?'clubpolo':'straightdenim');
     const decode=(s,T)=>new T(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer);
     const xyz=decode(p.pos,Int16Array), f=decode(p.index,Uint16Array);
     const keys=new Map(),ids=[],edges=new Map(),border=new Map();
     for(let i=0;i<xyz.length;i+=3){
       const k=xyz.slice(i,i+3).join(',');if(!keys.has(k))keys.set(k,keys.size);ids.push(keys.get(k));
     }
     for(let t=0;t<f.length;t+=3)for(let j=0;j<3;j++){
       const pair=[ids[f[t+j]],ids[f[t+(j+1)%3]]].sort((a,b)=>a-b).join(',');
       edges.set(pair,(edges.get(pair)||0)+1);
     }
     for(const [key,n] of edges){
       if(n>2)return false;
       if(n===1){const [a,b]=key.split(',');for(const [x,y] of [[a,b],[b,a]]){
         if(!border.has(x))border.set(x,[]);border.get(x).push(y);
       }}
     }
     let loops=0;
     for(const a of border.values())if(a.length!==2)return false;
     while(border.size){
       const stack=[border.keys().next().value];loops++;
       while(stack.length){const x=stack.pop();if(border.has(x)){stack.push(...border.get(x));border.delete(x);}}
     }
     return loops===(slot==='top'?4:3);
   });
 }));
 const result=await page.evaluate(async()=>{
  const P=MB.personDesigns,p=P.list()[0],T=MB.personDesigner.state.preview.THREE;
  await P.loadClips();
  const sc=new T.Scene(),rn=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
  sc.background=new T.Color(0xd7d7d4);
  sc.add(new T.HemisphereLight(0xffffff,0x888992,1.95));
  const sun=new T.DirectionalLight(0xfff8ef,1.85);sun.position.set(-3,4,4);sc.add(sun);
  const cam=new T.OrthographicCamera(-.67,.67,1,-1,.01,15);
  const shots={};rn.setSize(660,986);
  function shot(name,angle,zoom=1,h=.89){
    cam.position.set(Math.sin(angle)*4,h+.16,Math.cos(angle)*4);cam.lookAt(0,h,0);cam.zoom=zoom;cam.updateProjectionMatrix();
    rn.render(sc,cam);shots[name]=rn.domElement.toDataURL();
  }
  const model=P.textured(p,T);sc.add(model.mesh);await new Promise(r=>setTimeout(r,1200));
  shot('front',0);shot('three',.58);shot('back',Math.PI);shot('collar',.16,2.35,1.3);
  const clips=P.clipNames('man');let samples=0,error=0;
  for(const [weight,muscle] of [[0,0],[1,1],[-1,-1],[1,-1],[-1,1]]){
   const q=JSON.parse(JSON.stringify(p));Object.assign(q.body,{weight,muscle});
   sc.remove(model.mesh);const r=P.textured(q,T);sc.add(r.mesh);
   const pos=r.mesh.geometry.attributes.position, pairs=[];
   for(const group of r.mesh.geometry.groups){
    if(!['top','bottom'].includes(r.mesh.material[group.materialIndex].userData.role))continue;
    const seen=new Map();
    for(let i=group.start;i<group.start+group.count;i++){
     const j=r.mesh.geometry.index.array[i], key=[pos.getX(j),pos.getY(j),pos.getZ(j)].join('/');
     if(seen.has(key)&&seen.get(key)!==j)pairs.push([seen.get(key),j]);else seen.set(key,j);
    }
   }
   if(!pairs.length)throw Error('no garment seams tested');
   if(weight)shot('body'+weight+'_'+muscle,.32);
   for(const clip of clips){
    const info=P.clipInfo('man',clip);
    for(let i=0;i<12;i++){
     const skin=P.poseMatrices('man',P.samplePose('man',clip,info.duration*i/12)).skin;
     r.update(skin);samples++;
     for(const [a,b] of pairs)for(let k=0;k<3;k++)error=Math.max(error,Math.abs(pos.array[3*a+k]-pos.array[3*b+k]));
     if(!weight && /^(run|walk|sit$|crouch$|dance|jump)/i.test(clip)&&i===3)shot(clip,.62);
    }
   }
   sc.remove(r.mesh);r.dispose();
  }
  model.dispose();rn.dispose();
  return {shots,clips,samples,error};
 });
 for(const [name,data] of Object.entries(result.shots))fs.writeFileSync(path.join(OUT,'menswear-'+name+'.png'),Buffer.from(data.split(',')[1],'base64'));
 check('animated seams stay together',result.samples>0&&result.error<.00001,[result.error,result.samples,result.clips]);
 const glb=await page.evaluate(async()=>{
  const P=MB.personDesigns,buf=await P.riggedGlbTextured(P.list()[0]),b=new Uint8Array(buf),chunks=[];
  for(let i=0;i<b.length;i+=24576)chunks.push(btoa(String.fromCharCode(...b.subarray(i,i+24576))));
  return chunks.join('');
 });
 const bytes=Buffer.from(glb,'base64'),g=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)).toString());
 check('rigged export',g.skins.length&&['clubpolo','straightdenim'].every(id=>g.materials.some(m=>m.name===id&&m.pbrMetallicRoughness.baseColorTexture)),g.materials.map(m=>m.name));
 fs.writeFileSync(path.join(OUT,'menswear.glb'),bytes);
 for(const [slot,id] of [['top','clubpolo'],['bottom','straightdenim']]){
  await page.evaluate(id=>{const sel=[...document.querySelectorAll('.pd-slot select')].find(s=>s.value===id);sel.value='';sel.dispatchEvent(new Event('change',{bubbles:true}));},id);
  await wait(220);
  check('remove '+id,await page.evaluate(slot=>{const p=MB.personDesigns.list()[0];return p.parts[slot]===null && (slot!=='top'||p.parts.bottom==='straightdenim');},slot));
 }
} finally {await t.done();}
