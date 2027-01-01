// Single entry point for the offline build. Only the map binding is city-specific.
const engine17=startNambu17(Tokachi17);
const {scene,world,camera,renderer,sky,draw,stream,resize}=engine17;
const {tiles:active,jobs:queue}=engine17.city,dom=renderer.domElement;
engine17.boot().catch(e=>{
 $('loadtext').textContent='描画を開始できませんでした。ブラウザのハードウェア アクセラレーションをご確認ください。';
 console.error(e);throw e
});
