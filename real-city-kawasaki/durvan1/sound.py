"""Stage the optional three-cylinder voice alongside the unmodified PCX voice."""
from pathlib import Path


def apply(vehicle: Path):
    path = Path(vehicle) / 'ride-audio.js'
    source = path.read_text(encoding='utf-8')
    if '// DURVAN audio extension' in source:
        return
    factory = '    this.sound=sound;this.on=false;this.tick=false'
    entry = '  update(state,settings,{on,mode,distance,pan,traffic,road,bump}){'
    if source.count(factory) != 1 or source.count(entry) != 1:
        raise ValueError('DURVAN sound needs PCX.2-R RideAudio hooks')
    source = source.replace(factory, factory + """
    this.createVan=()=>new VanAudio(this,gain,wave,noise)""")
    source = source.replace(entry, """  update(state,settings,listener){
    if(state.gear){
      if(this.muted)return
      this.van??=this.createVan()
      return this.van.update(state,settings,listener)
    }
    if(this.van?.active)this.van.release()
    const {on,mode,distance,pan,traffic,road,bump}=listener""")
    extension = Path(__file__).with_name('van-audio.js').read_text(encoding='utf-8')
    path.write_text(source.rstrip() + '\n\n' + extension, encoding='utf-8', newline='\n')
