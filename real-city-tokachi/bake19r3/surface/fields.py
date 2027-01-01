"""Original periodic surfaces for Cycles, in local metres. Y increases upwards."""
import numpy as np

SPECS = [
    # identifier, tile width (m), paint sRGB, Ra, metal, displacement (mm per unit height)
    ('enamel', .32, (229,228,224), .35, .025, .42),
    ('steel', .35, (181,183,186), .27, .88, .28),
    ('oak', 1.2, (148,93,56), .48, .0, 1.1),
    ('weave', .18, (159,132,111), .84, .0, .98),
    ('carpet', .50, (166,160,149), .91, .0, 1.48),
    ('panel', 1.2, (218,217,211), .41, .04, 4.8),
    ('stone', .50, (202,197,186), .28, .0, 1.3),
    ('ceiling', .60, (225,225,217), .77, .01, 3.8),
]

def fields(index, n=512):
    """Return base (sRGB bytes), ORM (linear bytes), height (linear bytes)."""
    rng = np.random.default_rng(218487+index)
    t = (np.arange(n,dtype='f')+.5)/n
    u, v = np.meshgrid(t,t)
    pi = np.pi
    def noise(nx,ny=None,x=u,y=v):
        # Wrap both axes of a smooth random lattice, including warped samples.
        ny = ny or nx
        points = rng.standard_normal((ny,nx),dtype='f')
        def p(a,m):
            b = a*m
            i = np.floor(b).astype('i')
            b = b-i
            return i%m, (i+1)%m, b*b*(3-2*b)
        i, j, a = p(x,nx)
        k, l, b = p(y,ny)
        return (1-b)*((1-a)*points[k,i]+a*points[k,j])+b*((1-a)*points[l,i]+a*points[l,j])
    def seam(x,width):
        return np.exp(-(((x+.5)%1-.5)/width)**2)
    def cosine(x):
        return np.cos(2*pi*x)
    def clamp(x):
        return np.clip(x,0,1)

    _,_,rgb,rough,metal,_ = SPECS[index]
    speck = rng.standard_normal((n,n),dtype='f')
    mottled = noise(6)*.74 + noise(28)*.26
    hue = 0.
    occl = 1.
    if index==0:
        # Fine powder-coated orange peel and a lightly stippled mould.
        pebble = .43*noise(121)+.24*noise(234)+.12*speck
        pits = clamp(-pebble-1.05)
        h = .23*pebble-.46*pits
        tone = .022*pebble+.008*mottled-.09*pits
        rough = rough+.086*pebble+.02*mottled
    elif index==1:
        buff = .65*noise(4,310)+.35*noise(11,114)
        marks = clamp(noise(12,430)-1.41)
        h = .098*buff+.12*marks+.062*speck
        tone = .080*buff+.048*speck+.027*mottled+.035*marks
        rough = rough+.112*buff+.068*speck+.14*marks
        metal = metal-.05*marks-.01*mottled
    elif index==2:
        # Flatsawn grain. Warp annual layers and ray fleck along the trunk.
        x = u+.018*noise(4,3)+.004*noise(15,5)+.0017*noise(30,12)
        rings = 29*x+.28*noise(29,6,x=x)
        late = (cosine(rings)*.5+.5)**7
        fibre = noise(159,7,x=x)+.48*noise(347,36,x=x)
        pores = clamp(-noise(260,61,x=x)-1.25)
        h = -.164*late-.224*pores+.058*fibre+.03*speck
        tone = -.148*(late-late.mean())-.18*pores+.075*fibre+.044*noise(8,4,x=x)+.041*speck
        hue = np.stack((tone*2,tone*10,tone*13),-1)
        rough = rough+.058*late+.11*pores+.028*fibre
    elif index==3:
        # Alternating twill, soft warp and raised weft with a two-thread float.
        a = 50*u+.045*noise(12,8)
        b = 60*v+.055*noise(4,9)
        warp = .5-.5*cosine(a)
        weft = .5-.5*cosine(b)
        diagonal = .5+.5*np.tanh(cosine((a-b)/2)*2.8)
        rib = diagonal*warp+(1-diagonal)*weft
        dye = .06*noise(28,2)+.035*noise(5,25)
        h = .41*(rib-.5)+.037*noise(171)+.02*speck
        tone = dye+.133*(diagonal-.5)+.13*(rib-.5)+.053*speck
        rough = rough-.092*(rib-.5)+.044*speck
        occl = 1-.18*(1-warp)*(1-weft)
    elif index==4:
        # Loop pile, discontinuous spun fibres and irregular adjacent yarn groups.
        strand = noise(221,17)
        tufts = noise(208,263)
        band = np.tanh(1.45*noise(17,1))
        row = .82*cosine(81*u+.041*noise(9))+.18*cosine(65*v)
        edge = np.maximum(seam(u,.005),seam(v,.005))
        h = .12*tufts+.093*strand+.07*row-.314*edge+.024*speck
        tone = .078*strand+.065*tufts+.058*band+.049*speck+.044*row-.105*edge
        rough = rough+.035*row+.043*strand
        occl = 1-.18*edge
    elif index==5:
        # Matte cladding with stepped reveal and eased edges, repeated 600x1200.
        d = np.minimum(abs((u+.25)%.5-.25),abs((v+.5)%1-.5))
        recess = np.exp(-(d/.0026)**2)
        rebate = np.exp(-(d/.0061)**2)
        h = .246-.466*recess-.144*rebate+.003*noise(105)
        tone = .006*mottled+.008*speck-.27*recess-.067*rebate+.008*np.sign(np.sin(2*pi*u))
        occl = 1-.32*recess
        rough = rough+.056*noise(77)+.15*recess
    elif index==6:
        # Chips of warm marble and graphite, retained in a light fine binder.
        y = v+.002*noise(57)
        x = u+.002*noise(61)
        chips = clamp((noise(86,74,x,y)-.92)*6)
        dark = clamp((noise(107,81,x,y)-1.41)*7)
        dots = clamp(noise(221)-1.34)
        joint = np.maximum(seam(u,.003),seam(v,.003))
        h = .102+.031*chips-.038*dark-.13*dots-.52*joint+.009*speck
        tone = -.15*chips-.27*dark-.34*dots+.044*speck+.022*mottled-.245*joint
        hue = np.stack((4*chips,-2*chips,-10*chips),-1)
        occl = 1-.2*joint
        rough = rough+.057*noise(88)+.114*dots+.26*joint
    else:
        # Punched acoustic ceiling with a rolled rim and edge rails.
        x = (u*32)%1-.5
        y = (v*32)%1-.5
        radius = np.hypot(x,y)
        edge = np.minimum(abs((u+.5)%1-.5),abs((v+.5)%1-.5))
        holes = (1-clamp((radius-.098)/.077))*clamp((edge-.024)*136)
        roll = np.exp(-((radius-.188)/.049)**2)*clamp((edge-.024)*136)
        channel = np.exp(-(edge/.0049)**2)
        h = .19-.62*holes+.048*roll-.424*channel+.008*noise(178)
        tone = -.57*holes-.21*channel+.012*mottled+.014*speck
        rough = rough+.11*holes+.034*noise(146)
        occl = 1-.29*holes-.15*channel

    def byte(x):
        return np.rint(255*clamp(x)).astype('uint8')
    base = byte(((1+tone[...,None])*rgb+hue)/255)
    orm = byte(np.stack(np.broadcast_arrays(occl,rough,metal),-1))
    return base, orm, byte(h+.5)
