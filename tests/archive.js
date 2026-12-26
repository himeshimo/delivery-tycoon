
'use strict';
// Start from each archived situation and replay through the current program.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const scope=vm.createContext({});
for(const name of ['base','market','life','traffic','events','game','missions']){
 vm.runInContext(fs.readFileSync(path.join(__dirname,'..','reference','DeliveryTycoon-0.4','src',name+'.js'),'utf8'),scope);
}
module.exports=id=>scope.DT.game.encode(scope.DT.mission(id));

