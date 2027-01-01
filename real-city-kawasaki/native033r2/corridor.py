"""Paint plan for the two ends of the Noborito overpass, in local metres."""
from base import json,read,write,config,once
config()
import numpy as np
import shapely as g
from shapely.affinity import affine_transform
O=np.array([-9793.8,-7261.2])
U=np.array([.757,-.653])
U/=np.linalg.norm(U)
V=np.array([-U[1],U[0]])
def world(s,r):
    return O+U*s+V*r
def local(p):
    return (np.asarray(p)-O)@np.stack([U,V]).T
def place(p):
    return affine_transform(p,[U[0],V[0],U[1],V[1],*O])

class Striping:
    def __init__(self):self.paint=[]
    def bar(self,pts,w=.15,dash=None):
        line=g.LineString(pts)
        if not dash:self.paint.append(line.buffer(w/2,cap_style='flat',join_style='round'))
        else:
            from shapely.ops import substring
            for s in np.arange(0,line.length,sum(dash)):
                if line.length-s>.08:self.bar(list(substring(line,s,min(s+dash[0],line.length)).coords),w)
    def zebra(self,at,across,limits,length=3.3):
        # The bars run along the traffic lane, across the pedestrian's line of travel.
        lo,hi=limits
        n=max(1,round((hi-lo)/.9))
        for j in range(n):
            r=lo+(j+.5)*(hi-lo)/n
            a,b=at-length/2,at+length/2
            self.bar([(r,a),(r,b)] if across else [(a,r),(b,r)],.45)
    def hatch(self,ring,step=2.15):
        field=g.Polygon(ring)
        assert field.is_valid
        self.bar(ring+[ring[0]],.16)
        x0,y0,x1,y1=field.bounds
        for s in np.arange(x0-5,x1+6,step):
            line=g.LineString([(s-1.7,y0-1),(s+1.7,y1+1)])
            self.paint.append(field.intersection(line.buffer(.43/2)))
    def arrow(self,s,r,direction,side=0,straight=True,scale=1):
        # side is +1 toward increasing transverse coordinate, in this local frame.
        def xy(x,y):return (s+direction*x*scale,r+y*scale)
        self.bar([xy(-2.2,0),xy(1.15 if straight else -.25,0)],.19*scale)
        def head(x,y,dx,dy):
            p=[(0,0),(-1.48,.43),(-1.08,.095),(-1.08,-.095),(-1.48,-.43)]
            self.paint.append(g.Polygon([xy(x+u*dx-v*dy,y+u*dy+v*dx) for u,v in p]))
        if straight:head(2.18,0,1,0)
        if side:
            self.bar([xy(-.63,0),xy(-.28,side*.03),xy(-.06,side*.17),xy(.02,side*.48)],.19*scale)
            self.paint.append(g.Polygon([xy(x,y*side) for x,y in
                [(.02,1.2),(-.40,.30),(-.07,.48),(.11,.48),(.44,.30)]]))
    def output(self,layer,zone):
        return layer,place(zone),place(g.union_all(self.paint))

def city():
    p=Striping()
    z=g.union_all([g.box(-56,-6.65,22,12.45),g.box(-21,-11.65,18.3,16.7),
       g.box(-1.9,-19.6,7,0),g.box(-11,9,1,23.3),
       g.box(13,-5.2,45,14.3),g.box(33,-8.45,44,-4),
       g.Polygon([(43,-5.3),(101,-2.5),(101,8.4),(97,9),(98.4,19),(91.9,19),(89,9.75),(43,14.25)])])
    # Stop faces correspond to signal 6. Clear the conflict area on the inside.
    p.zebra(14.2,False,(-4.53,13.20))
    p.zebra(-13.2,False,(-5.89,2.89))
    p.zebra(-15.65,False,(5.18,11.28))
    p.zebra(-9.95,True,(-.57,5.88))
    p.zebra(16.65,True,(-9.62,-.53))
    p.zebra(-5.92,True,(36.61,40.29),2.5)
    for a,b in [[(18.5,3.29),(18.5,13.25)],[(-17.5,-5.93),(-17.5,3.49)],
                [(2.48,-14.5),(5.44,-14.5)],[(-10.86,21),(-6.36,21)]]:
        p.bar([a,b],.45)
    # The southwest arm, 3 lanes inbound, 2 outbound.
    for i in range(4):
        y=-5.98+3.18*i
        p.bar([(-56,y-.91),(-21.5,y),(-17.7 if 0<i<3 else -15.1,y)],.15)
    for i in range(3):
        p.bar([(-55.99,4.34+3.2*i),(-17.52,4.93+3.2*i)],.15,(4,5) if i==1 else None)
    for j in range(3):p.arrow(-26,-4.45+3.16*j,1,j-1,j!=2,.94)
    for a,b in [(2.33,-19.6),(5.52,-19.6),(-.69,-19.6)]:p.bar([(a,b),(a+.26,-11.85)])
    p.bar([(-6.69,23.26),(-5.62,18.55)])
    # Flared return lanes from the bridge. Terminate the pocket line in the taper.
    p.bar([(16.0,3.08),(33,3.08),(58,2.52)])
    p.bar([(16.0,13.29),(29,13.29)])
    p.bar([(34.05,13.29),(59.4,12.12),(87.3,8.64)])
    p.bar([(18.75,6.45),(34,6.45),(52,6.1),(68,4.62)])
    p.bar([(18.75,9.85),(34,9.85),(55,9.22)])
    p.bar([(55,9.22),(67.5,8.37),(74,7.96)],.15,(1.2,1.25))
    for j in range(3):p.arrow(24,4.74+3.40*j,-1,j-1,j!=0)
    p.arrow(43.0,4.53,-1,-1,False,.92)
    p.arrow(43.2,8.0,-1,0,True,.94)
    # Taper the painted median independently of the physical island.
    p.hatch([(45.6,2.71),(61,.29),(86.5,1.47),(100.37,2.28),
             (100.37,2.98),(81,3.34),(62.5,3.07)])
    p.bar([(16.0,2.23),(32,2.23),(45.65,2.70)])
    p.bar([(16.0,-4.48),(20.4,-4.48)])
    p.bar([(25.31,-4.48),(35.2,-4.22)])
    p.bar([(41,-4.22),(58,-3.90),(83,-2.49),(100.43,-1.5)])
    p.bar([(16.05,-1.01),(39.2,-1.02)],.15,(4.4,4))
    p.bar([(39.2,-1.02),(48.6,-1.51),(52.2,-2.29)],.14,(1.75,1.25))
    p.arrow(29.3,-2.85,1,-1,True,.87)
    p.arrow(28.8,.64,1,0,True,.88)
    p.bar([(95.48,7.06),(100.48,6.76)])
    # End the edge line at the mouth, leave room for the low side street.
    p.bar([(87.32,8.64),(95.44,7.10)],.14,(.91,1.13))
    p.bar([(90.73,11.26),(93.34,10.4)],.38)
    p.bar([(93.47,10.51),(96.21,18.65)],.13,(1.1,1.2))
    return p.output('ground',z)

def approaches(d):
    # Chain 19 follows the active two-way carriageway. Source geometry is in
    # descending station order, rising from the signal toward the railway.
    payload=json.loads((d/'app/data/overpasses.json').read_bytes())['chains'][19]
    pts=np.array(payload['pts']).reshape(-1,3)[:,[0,2]]
    local_pts=local(pts)[::-1]
    run,mid=local_pts.T
    half=payload['width']/2+np.array(payload['rcFlare'])[::-1]
    assert abs(run[0]-100.2)<.5 and 605<run[-1]<608
    def marker(start,end):
        s=np.r_[start,run[(run>start)&(run<end)],end]
        c=np.interp(s,run,mid)
        w=np.interp(s,run,half)
        p=Striping()
        def strip(r,**kw):p.bar(list(zip(s,r)),**kw)
        strip(c-w+.5)
        strip(c+w-.5)
        zone=g.Polygon([*zip(s,c-w-.45),*zip(s[::-1],(c+w+.45)[::-1])])
        if start<200:
            p.bar([(start,2.28),(108,2.10),(116,2.0)],.16)
            p.bar([(start,2.98),(108,2.51),(116,2.0)],.16)
            for j in range(101,113,2):
                y=np.interp(j,[100,108,116],[2.28,2.10,2.0])
                p.bar([(j,y),(j+.43,np.interp(j+.43,[100,108,116],[2.98,2.51,2.0]))],.18)
            p.bar([(116,2.),*[(x,y) for x,y in zip(s,c) if x>116]])
        else:
            inner=c+np.maximum(w-3.7,0)*.13
            p.bar([(x,y) for x,y in zip(s,inner) if x<502]+[(502,float(np.interp(502,s,inner)))])
            # Channelise the extra paved width at the river end. The central
            # pocket remains paint, never a cross connection to the streets below.
            def pt(x,y):return (x,float(np.interp(x,s,c))+y)
            p.hatch([pt(502,.31),pt(537,-1.56),pt(564,-1.37),pt(606.9,-1.19),
                     pt(606.9,2.95),pt(559,3.24),pt(530,4.08)])
            for lane,a in [(0,531),(1,560),(2,539)]:
                ys=(c-w+.52+(2.86 if lane==0 else 6.06)) if lane<2 else c+w-3.71
                line=[(x,y) for x,y in zip(s,ys) if x>=a]
                if lane<2:
                    p.bar([(x,y) for x,y in line if x<=583]+[pt(584,(-6.52 if lane==0 else -3.42))],dash=(3.8,4.6))
                    p.bar([pt(584,(-6.86 if lane==0 else -3.76)),*[(x,y) for x,y in line if x>584]])
                else:p.bar(line,dash=(4,5.5))
            # Centre arrowheads inside the usable width of the turning pocket.
            for j,y in enumerate([.50,3.46,6.36]):p.arrow(593,y,1,j-1,j!=2,.85)
        return p.output('deck',zone)
    return [marker(run[0]-.45,137),marker(485,run[-1]+.5)]

def bank():
    p=Striping()
    # Only the join to the overpass, not the embankment through lanes.
    zone=g.box(604.5,-2.1,616.3,20.17)
    for r in [-1.1,1.76,4.96,7.88,12.03,16.,19.2]:p.bar([(606.23,r),(613.15,r)])
    p.bar([(613.15,-1.09),(613.15,7.88)],.43)
    return p.output('ground',zone)

def apply(d):
    app=d/'app'
    zebras=json.loads((app/'data/roads.json').read_bytes())['zebras']
    ids=[1500,1501,1525,1529,1530,1531,1532]
    assert all(np.linalg.norm(np.array(zebras[j][:2])*.1-O)<42 for j in ids)
    # Retain lights and crossing metadata but omit raised strip meshes.
    check=' || '.join('(x==%d && z==%d)'%tuple(zebras[j][:2]) for j in ids)
    f=app/'ground.js'
    marker='for (const [x, z, turn, w, oneway, rcIncoming] of zebras) {'
    write(f,once(read(f),marker,marker+'\n      if ('+check+') continue;'))
    return [city(),*approaches(d),bank()]
