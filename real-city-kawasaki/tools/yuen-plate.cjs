// South entrance, photographed from the left. Stainless letters stand over the canopy.
const fs=require('fs'), path=require('path'), sharp=require('sharp');
const dir=path.resolve(__dirname,'../work/art');fs.mkdirSync(dir,{recursive:true});
const metalStops='<stop stop-color="#e1e4e7"/><stop offset=".25" stop-color="#b1b9be"/><stop offset=".48" stop-color="#818b96"/><stop offset=".51" stop-color="#616d77"/><stop offset=".78" stop-color="#929aa0"/><stop offset="1" stop-color="#444f5a"/>';
// Outlines use an individual 100-unit square for each of the six large characters.
const glyphs=[
 'M55 4L46 20M11 94V22H89V85Q89 91 84 91H72M34 42H66V72H34Z',
 'M39 22Q35 47 17 62M33 40H87M64 40Q64 75 37 92',
 'M81 8Q53 15 22 16V87M22 46H90M63 46V87M5 88H95',
 'M7 8L21 24M4 43H17V77L5 89M17 77Q25 89 44 89H96M40 4V19M24 19H57M34 19V39Q34 63 24 75M34 37H50Q50 68 47 74Q46 76 38 76M70 4Q65 21 55 31M64 19H96M62 34H90L79 47V71Q79 77 73 77H68M56 53H96',
 'M10 95V9H90V95M10 89H90M50 14V32M26 23H74M19 33H81M30 43H70V55H30ZM50 55Q40 68 20 74M47 60V84M53 56Q64 69 81 76M64 68L76 58',
 'M12 59V10H47M12 25H43M12 40H43M30 10V55M12 55H45L42 84Q41 92 35 92H28M8 66L5 87M16 66L17 83M24 65L28 80M32 64L36 75M48 91Q58 71 58 44V10H89V42H58M73 43Q77 72 96 91'
];
async function draw(){
 const src=await sharp(path.join(dir,'odMetal.png')).resize(880,314,{fit:'contain',background:'#0000'}).png().toBuffer();
 const brand=src.toString('base64');
 const letters=glyphs.map((d,i)=>'<g transform="translate('+(355+i*112)+' 4)"><path d="'+d+'" stroke-width="'+[11,11,11,7.5,7.8,7.9][i]+'"/></g>').join('');
 const svg='<svg width="3108" height="432" viewBox="0 0 1036 144" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">'+
 '<defs><linearGradient id="steel" x1="0%" y1="0%" x2="14%" y2="100%" gradientUnits="userSpaceOnUse">'+metalStops+'</linearGradient>'+
 '<mask id="ink"><image x="2" y="16" width="318" height="114" xlink:href="data:image/png;base64,'+brand+'" filter="url(#white)"/></mask>'+
 '<filter id="white" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 1 0"/></filter></defs>'+
 '<rect width="340" height="144" fill="url(#steel)" mask="url(#ink)"/>'+
 '<g fill="none" stroke="url(#steel)" stroke-linejoin="miter" stroke-linecap="butt">'+letters+'</g></svg>';
 const text='<svg xmlns="http://www.w3.org/2000/svg" width="3108" height="432" viewBox="0 0 1036 144"><text x="0" y="37" font-family="Arial" font-size="40" font-weight="bold" fill="#677480">Mukogaoka-yuen Station</text></svg>';
 const en=await sharp(Buffer.from(text)).trim().resize(1542,99,{fit:'fill'}).png().toBuffer();
 const crown=await sharp(Buffer.from(svg)).composite([{input:en,left:1308,top:325}]).png().toBuffer();
 const stats=await sharp(crown).extract({left:0,top:0,width:990,height:432}).png().toBuffer();
 if((await sharp(stats).stats()).channels[3].max<180)throw Error('Invalid Odakyu symbol');
 await sharp(crown).png().toFile(path.join(dir,'odYuen.png'))
}
draw().catch(e=>{console.error(e);process.exitCode=1})
