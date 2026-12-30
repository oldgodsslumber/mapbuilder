import path from 'node:path';
import fs from 'node:fs';
import {boot, OUT} from './harness.mjs';
const t=await boot('captain-woman');
const {page,open,check}=t;
const wait=ms=>new Promise(r=>setTimeout(r,ms));
try {
 await open();
 await page.evaluate(()=>MB.doc.load(MB.doc.newWorld('Menswear test')));
 await page.click('#design-btn'); await page.click('#person-builder-btn');await wait(500);
 await page.evaluate(()=>[...document.querySelectorAll('.vd-card')].find(b=>b.textContent.startsWith('Woman')).click());
 await wait(1400);
 await page.click('.pd-captain');await wait(900);
 const pd=await page.evaluate(()=>MB.personDesigns.list()[0]);
 check('outfit preset',pd.parts.top==='captainarmor' && pd.parts.bottom==='captainpants',pd.parts);
 const result=await page.evaluate(async()=>{
  const P=MB.personDesigns,p=P.list()[0],T=MB.personDesigner.state.preview.THREE;
  await P.loadClips();
  for(const lod of [0,1,2]){
    const m=P.build(p,'stand',lod);
    if(!m.count || !P.chosen(p,lod).some(c=>c.piece.id==='captainarmor') || !Array.from(m.box).every(Number.isFinite))throw Error('bad captain lod '+lod);
  }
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
  for(const [name,change] of [['shirt',{parts:{bottom:'jeans'}}],['pants',{parts:{top:'tshirt'}}],['bust',{body:{breasts:1}}],['small',{body:{breasts:-1}}]]){
   const q=structuredClone(p);for(const key of Object.keys(change))Object.assign(q[key],change[key]);
   const test=P.textured(q,T);sc.remove(model.mesh);sc.add(test.mesh);shot(name,.2);sc.remove(test.mesh);test.dispose();sc.add(model.mesh);
  }
  shot('side',Math.PI/2);shot('front',0);shot('three',.58);shot('back',Math.PI);shot('collar',.16,2.35,1.3);
  for(const muscle of [0,.5,1]){
   const q=structuredClone(p);Object.assign(q.parts,{hair:null,top:null,bottom:null,shoes:null});q.body.muscle=muscle;
   const test=P.textured(q,T);sc.remove(model.mesh);sc.add(test.mesh);shot('gain'+muscle,0);sc.remove(test.mesh);test.dispose();sc.add(model.mesh);
  }
  const clips=P.clipNames('woman');let samples=0,error=0;
  for(const [weight,muscle] of [[0,0],[0,.5],[0,1],[0,-1],[0,-.5],[1,1],[-1,-1],[1,-1],[-1,1]]){
   const q=JSON.parse(JSON.stringify(p));Object.assign(q.body,{weight,muscle});
   sc.remove(model.mesh);const r=P.textured(q,T);sc.add(r.mesh);
   const pos=r.mesh.geometry.attributes.position, pairs=[];
   for(const group of r.mesh.geometry.groups){
    if(!['top','bottom','outer'].includes(r.mesh.material[group.materialIndex].userData.role))continue;
    const seen=new Map();
    for(let i=group.start;i<group.start+group.count;i++){
     const j=r.mesh.geometry.index.array[i], key=[pos.getX(j),pos.getY(j),pos.getZ(j)].join('/');
     if(seen.has(key)&&seen.get(key)!==j)pairs.push([seen.get(key),j]);else seen.set(key,j);
    }
   }
   if(!pairs.length)throw Error('no garment seams tested');
   if(weight||muscle)shot('body'+weight+'_'+muscle,.32);
   for(const clip of clips){
    const info=P.clipInfo('woman',clip);
    for(let i=0;i<12;i++){
     const skin=P.poseMatrices('woman',P.samplePose('woman',clip,info.duration*i/12)).skin;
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
 for(const [name,data] of Object.entries(result.shots))fs.writeFileSync(path.join(OUT,'woman-captain-'+name+'.png'),Buffer.from(data.split(',')[1],'base64'));
 check('animated seams stay together',result.samples>0&&result.error<.00001,[result.error,result.samples,result.clips]);
 const glb=await page.evaluate(async()=>{
  const P=MB.personDesigns,buf=await P.riggedGlbTextured(P.list()[0]),b=new Uint8Array(buf),chunks=[];
  for(let i=0;i<b.length;i+=24576)chunks.push(btoa(String.fromCharCode(...b.subarray(i,i+24576))));
  return chunks.join('');
 });
 const bytes=Buffer.from(glb,'base64'),g=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)).toString());
 check('rigged export',g.skins.length&&['captainarmor','captainpants'].every(id=>g.materials.some(m=>m.name===id&&m.pbrMetallicRoughness.baseColorTexture)),g.materials.map(m=>m.name));
 fs.writeFileSync(path.join(OUT,'woman-captain.glb'),bytes);
 for(const [title,role,hex] of [['Bottom','bottom','#403e42'],['Top','top','#cde5fa']]){
  await page.click('.pd-slot button[title="'+title+' colour"]');
  await page.waitForSelector('.cp-hex');
  await page.evaluate(hex=>{const input=document.querySelector('.cp-hex');input.value=hex;input.dispatchEvent(new Event('input',{bubbles:true}));},hex);
  await page.click('.cp-pop button.primary');await wait(250);
  check('colour '+role,await page.evaluate(([role,hex])=>MB.personDesigns.list()[0].colors[role].toLowerCase()===hex,[role,hex]));
 }
 for(const [slot,id] of [['top','captainarmor'],['bottom','captainpants']]){
  await page.evaluate(id=>{const sel=[...document.querySelectorAll('.pd-slot select')].find(s=>s.value===id);sel.value='';sel.dispatchEvent(new Event('change',{bubbles:true}));},id);
  await wait(220);
  check('remove '+id,await page.evaluate(slot=>{const p=MB.personDesigns.list()[0];return p.parts[slot]===null && (slot!=='top'||p.parts.bottom==='captainpants');},slot));
 }
} finally {await t.done();}
