// Bind the supplied ES modules to the existing renderer without a second THREE instance.
const fs=require('fs'),path=require('path'),esbuild=require(path.resolve('node_modules/esbuild'));
esbuild.build({absWorkingDir:process.cwd(),entryPoints:['src/entry.js'],bundle:true,format:'iife',
  globalName:'RailDependency',outfile:'link.js',charset:'utf8',target:'es2022',metafile:true,
  define:{'import.meta.url':'document.baseURI'},plugins:[{name:'local-rail',setup(build){
    build.onResolve({filter:/^three$/},()=>({path:'three',namespace:'shared'}));
    build.onLoad({filter:/.*/,namespace:'shared'},()=>({contents:'module.exports=window.THREE'}));
    build.onLoad({filter:/[\\/]src[\\/]app[\\/].*\.js$/},arg=>{
      const name=path.basename(arg.path,'.js');
      let code=fs.readFileSync(arg.path,'utf8').replaceAll('.js?v=84','.js');
      if(name==='wickets')code=require('./wicket-link.cjs')(code);
      if(name==='shops')code=code.replace('Object.entries(LOGOS).map','Object.entries({}).map');
      if(name==='stations')code=code.replace('for (const at of [-34, 26]) nearby', 'for (const at of (spec[0]==="down"&&station.name==="宿河原"?[63,95]:[-34,26])) nearby').replace('const ends = look?.toward',`
        board.userData.rc={number,track:spec[0],label:number+"番線　"+(look?(ways[to][2]??look.name):NAMBU.name)+"　"+(look?ways[to][0]:up?way:station.i===0?"立川方面":"登戸・立川方面")};
        const ends = look?.toward`);
      if(name==='bake'){
        const a=code.indexOf('    if (lamp_) {'),b=code.indexOf('\n    }',a);
        if(a<0||b<0||!code.slice(a,b).includes('ROOM_SHADE'))throw Error('Check station lighting shader');
        code+='\nexport const hallPass='+JSON.stringify(code.slice(a,b+6))+';';
      }
      if(name==='light')code+='\nexport {skyMaterial};';
      if(name==='rides')code+='\nexport {SPECS};';
      if(name==='photos')code=code.replace(/^const url = .*$/m,'const url=(name,map)=>RCFiles.dataURL(name+"_"+map+"_1k.jpg");')
        .replace('map.addLayerUpdate(i)','map.addLayerUpdate?.(i)');
      if(['surface','bake','roomlight','shade','photos'].includes(name))
        code=code.replace(/new URL\(([^,\n]+), import\.meta\.url\)/g,(_,file)=>'new URL(RCFiles.url('+file+'))');
      if(name==='sound')code=code.replace(/new URL\("[^"]+\.mp3[^"]*", import\.meta\.url\)/g,'null');
      return {contents:code,loader:'js',resolveDir:path.dirname(arg.path)};
    });
  }}]
}).then(r=>fs.writeFileSync('modules.json',JSON.stringify(Object.keys(r.metafile.inputs)
  .filter(x=>x.startsWith('src/app/')).map(x=>x.slice(4))))).catch(()=>process.exitCode=1);
