const {chromium}=require('playwright'), assert=require('node:assert/strict'), fs=require('fs'), path=require('path'), sharp=require('sharp');
const {pathToFileURL}=require('node:url');
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true});
 const errors=[],directory=path.resolve(__dirname,'..');
 try{
  const p=await b.newPage({viewport:{width:1340,height:860},offline:true,acceptDownloads:true});
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(pathToFileURL(path.join(directory,'assets/station/Odakyu-Editor.html')).href);
  const snap=async name=>p.screenshot({path:path.join(directory,'evidence',name+'.jpg'),quality:94});
  const save=async(ext,file)=>{
    const [dl]=await Promise.all([p.waitForEvent('download',{timeout:8000}),p.click('#'+ext)]);
    await dl.saveAs(path.join(directory,'work',file+'.'+ext));
    if(ext==='png'){
     const data=await sharp(path.join(directory,'work',file+'.png')).metadata();
     assert.equal(data.width,3210);assert.equal(data.height,600)
    }
  };
  await snap('editor');await save('png','default');
  await p.fill('#ja','新百合ヶ丘駅');await p.fill('#en','Shin-Yurigaoka Station');
  const pos=()=>p.locator('#plate text').first().getAttribute('transform');
  let before=await pos();await p.locator('#gap').press('Home');assert.notEqual(await pos(),before);
  await p.locator('#gap').press('End');assert.notEqual(await pos(),before);
  await p.click('#night');await snap('template');
  await save('png','test-editor');await save('svg','test-editor');
  assert(fs.readFileSync(path.join(directory,'work/test-editor.svg'),'utf8').includes('Shin-Yurigaoka Station'));
  await p.click('#reset');assert.equal(await p.inputValue('#ja'),'登戸駅');
  assert.deepEqual(errors,[]);fs.writeFileSync(path.join(directory,'evidence/editor.json'),JSON.stringify({version:b.version(),offline:true,errors,export:['png 3210x600','svg'],labels:['登戸駅','新百合ヶ丘駅'],spacing:true,reset:true},null,2));console.log('Editor checks passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
