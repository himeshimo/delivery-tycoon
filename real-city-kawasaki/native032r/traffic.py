"""Attach the optional bridge traffic guard to a newly assembled 032-R."""
from pathlib import Path


def integrate(d):
    app=Path(d)/'app'
    source=Path(__file__).with_name('traffic-follow.js')
    def update(name,anchor,body):
        path=app/name
        text=path.read_text(encoding='utf-8-sig')
        if text.count(anchor)!=1:
            raise ValueError('Unexpected traffic attachment in '+name)
        path.write_text(text.replace(anchor,body),encoding='utf8',newline='\n')

    (app/source.name).write_text(source.read_text(encoding='utf8'),encoding='utf8',newline='\n')
    key='function rideScooter() {'
    update('main.js',key,'''import { frontLimit } from "./traffic-follow.js";
walker.rcFrontLimit=frontLimit(streetcars,overpasses.chains.find(c=>c.rcFlare));
'''+key)
    key='    const v = Math.abs(this.pace), most ='
    update('walker.js',key,'''    if(this.rcFrontLimit && this.pace>0){
      const safe=this.rcFrontLimit(this,dt)
      if(safe<this.pace){this.pace=safe;this.braking=true}
    }
'''+key)
