"""Closed endurance course on the existing 13.6 metre four-lane arterial. Test use only."""
import json
import runpy
import sys
from pathlib import Path
from terrain import BASE, DATA, OUT, read
sys.path.insert(0,str(BASE/'vendor'))
import numpy as np
import shapely as g


def main():
    seg = read(BASE/'corrected.json')['pieces']
    ids = [10008,10009,10010,10011,10006,10007,10012,10013,10014,10015,10016,
           10017,10018,10029,10028,10019,10020,10021,10022,10023,10024,
           10025,10026,10027,10030,10031,10032,10033,10034]
    pts = []
    for i in ids:
        kind,width,count,one,_,_,p=seg[i]
        assert kind and width==136 and count==4 and not one
        if pts:
            assert p[0]==pts[-1]
            pts.extend(p[1:])
        else:
            pts.extend(p)
    c=g.LineString(pts)
    length=c.length
    assert 1521<length<1523
    u=np.linspace(35,length-45,1+round((length-80)/2))
    q=lambda t:g.get_coordinates(g.line_interpolate_point(c,t))
    mid=q(u)
    direction=q(u+8)-q(u-8)
    direction/=np.linalg.norm(direction,axis=1)[:,None]
    left=direction[:,::-1]*[1,-1]
    r=3.4
    def bend(i,sign):
        turn=np.arange(1,24)[:,None]*np.pi/24
        return mid[i]+sign*r*(left[i]*np.cos(turn)+direction[i]*np.sin(turn))
    track=np.vstack([mid+r*left,bend(-1,1),(mid-r*left)[::-1],bend(0,-1)])
    assert g.is_simple(g.LinearRing(track))
    include=runpy.run_path(str(Path(__file__).with_name('terrain-audit.py')))['loaded_samples']
    footprint=np.vstack([track,(track+np.roll(track,1,axis=0))/2])
    layers=include(footprint)
    mask=np.array(['C' not in s for s in layers])
    print('points',len(track),'straight',len(mid),'metres',g.LinearRing(track).length,'missed',sum(mask),footprint[mask][:6])
    assert not mask.any()
    for key,a in [('route',track),('center',mid)]:
        OUT.mkdir(exist_ok=True,parents=True)
        (OUT/(key+'.json')).write_text(json.dumps(np.round(a,5).tolist())+'\n',encoding='utf8')
    print('start',track[:2],'yaw',np.arctan2(*direction[0]))


if __name__=='__main__':
    main()
