"""Blender 5.2.6 LTS / bpy. Run in a dedicated process, never a working scene.

python model.py --blend ../build/interior.blend
blender -b --factory-startup --python model.py -- --blend ../build/interior.blend

The glTF part library uses a common origin per part, Y up, +Z front.
The optional .blend keeps the eight editable meshes separated on a display row.
"""
from argparse import ArgumentParser
from collections import defaultdict
from hashlib import sha256
from math import cos, sin, radians, pi, tau, hypot, dist
from pathlib import Path
import json
import struct
import sys

import bpy

ROOT = Path(__file__).resolve().parent
BUILD = {}
PALETTE = {}
# sRGB swatches, roughness, metallic, emission strength. All authored here.
COLORS = {
    'metal.alu': ('bcc3c6', .28, .72),
    'metal.edge': ('dbe0e0', .20, .82),
    'metal.dark': ('525a60', .31, .7),
    'metal.brass': ('c89859', .34, .6),
    'leather.seat': ('936c50', .56, 0),
    'leather.piping': ('553b30', .61, 0),
    'rubber.grip': ('252528', .66, 0),
    'rubber.tread': ('333538', .83, 0),
    'paint.base': ('e9e8e3', .38, .08),
    'paint.case': ('46566b', .36, .17),
    'paint.accent': ('a12736', .37, .05),
    'stone.worktop': ('cdc3b6', .31, 0),
    'paint.screen': ('20272b', .38, 0),
    'glass.lcd': ('153443', .15, .14),
    'light.go': ('35ed99', .28, 0, .76),
    'light.display': ('d2eff5', .31, 0, .34),
    'light.led': ('fff7e8', .39, 0, 1.60),
    'wood.oak': ('a2704a', .51, 0),
    'wood.edge': ('68472f', .55, 0),
}


def linear(hexadecimal):
    def channel(v):
        c = v / 255
        return c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4
    return tuple(channel(v) for v in bytes.fromhex(hexadecimal)) + (1.,)


def paint(key):
    if key not in PALETTE:
        tint, rough, metal, *power = COLORS[key]
        m = bpy.data.materials.new(key)
        m.diffuse_color = linear(tint)
        s = m.node_tree.nodes.get('Principled BSDF').inputs
        s['Base Color'].default_value = m.diffuse_color
        s['Metallic'].default_value = metal
        s['Roughness'].default_value = rough
        if power:
            s['Emission Color'].default_value = m.diffuse_color
            s['Emission Strength'].default_value = power[0]
        m.use_backface_culling = True
        PALETTE[key] = m
    return PALETTE[key]


class Part:
    """Capped lofts. UVs use metres on the profile and along the neutral axis."""
    def __init__(self, name):
        self.name = name
        self.v, self.faces, self.info = [], [], []
        BUILD[name] = self

    def loft(self, mat, axis, rings, smooth=True, origin=(0., 0., 0.)):
        # Each section consists of a station and a CCW profile in its own plane.
        x, y, z = origin
        def xyz(t, u, v):
            if axis == 'z':
                return x+u, y+v, z+t
            if axis == 'x':
                return x+t, y+u, z+v
            return x+u, y+t, z-v
        def face(indices, uv, soft):
            self.faces.append(indices)
            self.info.append((mat, uv, soft))
        start = len(self.v)
        width = len(rings[0][1])
        prev, prev_uv = None, None
        arc = [0.] * width
        for step, (station, p) in enumerate(rings):
            assert width == len(p) and width >= 3
            area2 = sum(a*d-b*c for (a,b),(c,d) in zip(p,p[1:]+p[:1]))
            assert area2 > 1e-10, (self.name, mat, step)
            assert step == 0 or rings[step - 1][0] < station
            base = len(self.v)
            row = [xyz(station, u, v) for u, v in p]
            self.v.extend(row)
            if prev is not None:
                arc = [s + dist(a, b) for s, a, b in zip(arc, row, prev)]
            lengths = [0.]
            for i in range(width):
                lengths.append(lengths[-1] + dist(row[i], row[(i+1) % width]))
            uv = [(u, arc[i % width]) for i, u in enumerate(lengths)]
            if not step:
                face(list(reversed(range(start, start+width))), list(reversed(p)), False)
            else:
                for i in range(width):
                    a, b = base + i, base + (i+1) % width
                    face([a-width, b-width, b, a],
                         [prev_uv[i], prev_uv[i+1], uv[i+1], uv[i]], smooth)
            prev, prev_uv = row, uv
        face(list(range(base, base+width)), p, False)

    def rect(self, mat, xyz, dims, r, axis='y', edge=0., steps=2):
        # Skin follows a rounded polygon, with optional rolled edge before the cap.
        w, h, d = dims
        a, b, l = {'y': (w,d,h), 'z': (w,h,d), 'x': (h,d,w)}[axis]
        ring = lambda q: rounded(a-2*q, b-2*q, r-q, steps)
        ends = [(-l/2, ring(0)), (l/2, ring(0))]
        if edge:
            assert edge < min(r, l/2)
            ends = [(-l/2, ring(edge)), (-l/2+edge*.32, ring(edge*.32)),
                    (-l/2+edge, ring(0)), (l/2-edge, ring(0)),
                    (l/2-edge*.32, ring(edge*.32)), (l/2, ring(edge))]
        self.loft(mat, axis, ends, origin=xyz)

    def lathe(self, mat, xyz, stations, n=16, axis='y'):
        self.loft(mat, axis, [(t, [(cos(i*tau/n)*r, sin(i*tau/n)*r)
                                   for i in range(n)]) for t,r in stations], origin=xyz)

    def finish(self):
        # glTF (x,y,z) -> Blender (x,-z,y). The glTF exporter handles the inverse.
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata([(x, -z, y) for x,y,z in self.v], [], self.faces)
        assert not mesh.validate(verbose=True)
        index = {}
        uv = mesh.uv_layers.new(name="Metres")
        for poly, (key, coords, smooth) in zip(mesh.polygons, self.info, strict=True):
            if key not in index:
                index[key] = len(index)
                mesh.materials.append(paint(key))
            poly.material_index = index[key]
            poly.use_smooth = smooth
            for loop, pair in zip(poly.loop_indices, coords, strict=True):
                uv.data[loop].uv = pair
        mesh.update()
        mesh.calc_loop_triangles()
        # Closed individual component skins and oriented edges, including cap edges.
        incidence = defaultdict(list)
        for face in self.faces:
            for a,b in zip(face, face[1:] + face[:1]):
                incidence[min(a,b),max(a,b)].append(a < b)
        assert all(len(flags) == 2 and sum(flags) == 1 for flags in incidence.values())
        assert all(t.area > 1e-12 for t in mesh.loop_triangles), self.name
        obj = bpy.data.objects.new(self.name, mesh)
        bpy.context.scene.collection.objects.link(obj)
        obj['studio_unit'] = 'metre'
        self.obj = obj
        print(self.name, len(mesh.loop_triangles), 'triangles', len(index), 'materials')


def rounded(w, d, radius, n=3, u=0., v=0.):
    a, b = w/2-radius, d/2-radius
    assert min(a,b,radius) > 0., (w,d,radius)
    return [(u+i*a+radius*cos(q*pi/2+k*pi/(2*n)),
             v+j*b+radius*sin(q*pi/2+k*pi/(2*n)))
            for q,(i,j) in enumerate(((1,1),(-1,1),(-1,-1),(1,-1)))
            for k in range(n+1)]


def lounge():
    m = Part('chair.link')
    # A slung cushion with a waterfall front, shallow bolster wings, twin creases
    # and a dark cord following the stitched edge of each of the side returns.
    def cushion(axis, sections):
        rows = []
        for t, width, thick, centre, hollow in sections:
            corners = rounded(width, thick, min(.032, thick*.415), 3)
            row = []
            for i, (x, y) in enumerate(corners):
                side = -1 if axis == 'y' else 1
                row.append((x, y + side*(centre + hollow*(x*2/width)**2)))
                if i == (3 if axis == 'z' else 11):
                    # The two soft welts are inset from the side piping.
                    for f, inset in [(.79,.0),(.72,.004),(.65,0.),(.36,0.),(0.,0.),
                                     (-.36,0.),(-.65,0.),(-.72,.004),(-.79,0.)]:
                        row.append((f*width/2*side, side*(centre+thick/2+hollow*f*f-inset)))
            rows.append((t,row))
        m.loft('leather.seat', axis, rows)
        for side in [-1,1]:
            cord = []
            for t, width, thick, centre, hollow in sections:
                x = side * (width*.5-.003)
                y = (1 if axis == 'z' else -1)*(centre+hollow+.005)
                cord.append((t, [(x+cos(i*tau/5)*.0046, y+sin(i*tau/5)*.0046) for i in range(5)]))
            m.loft('leather.piping', axis, cord)
    cushion('z', [
        (-.221,.426,.039,.419,.012),(-.201,.478,.079,.418,.014),
        (-.144,.494,.091,.415,.016),(-.042,.505,.088,.409,.021),
        (.094,.519,.096,.414,.019),(.183,.529,.098,.424,.014),
        (.226,.526,.096,.427,.009),(.251,.515,.081,.426,.007),
        (.269,.483,.043,.421,.005),(.273,.452,.019,.422,.005)])
    cushion('y', [
        (.442,.408,.043,-.171,.016),(.469,.457,.081,-.171,.026),
        (.54,.491,.099,-.183,.032),(.603,.505,.092,-.189,.035),
        (.731,.517,.076,-.218,.036),(.819,.523,.073,-.257,.031),
        (.918,.524,.081,-.283,.022),(.969,.506,.077,-.299,.016),
        (.99,.464,.054,-.303,.012),(.996,.428,.027,-.305,.012)])
    # Stamped rear shell and continuous cross beam between adjacent chairs.
    m.loft('metal.dark','y',[(y,rounded(w,.021,.009,2,v=-z)) for y,w,z in [
        (.36,.357,-.141),(.423,.437,-.205),(.51,.475,-.232),(.69,.488,-.262),
        (.916,.476,-.327),(.973,.421,-.337)]])
    m.rect('metal.dark',(0,.326,-.012),(.638,.072,.102),.011,'x')
    for side in (-1,1):
        x = .29*side
        # Cast arm: two swept tapered stays join the cap, leaving daylight.
        for sections in [[(.329,-.026,.11),(.38,.013,.082),(.448,.091,.048),
                          (.594,.167,.033),(.63,.173,.035),(.659,.156,.075)],
                         [(.329,-.054,.095),(.372,-.107,.051),(.523,-.181,.032),
                          (.601,-.172,.032),(.65,-.144,.072),(.662,-.126,.087)]]:
            m.loft('metal.alu','y',[(y, rounded(.027,w,.009,2,x,-z)) for y,z,w in sections])
        m.loft('rubber.grip','z',[(z,rounded(w,h,.009,2,x,y)) for z,y,w,h in [
            (-.201,.665,.038,.024),(-.177,.666,.056,.042),(-.081,.671,.055,.043),
            (.128,.673,.057,.044),(.205,.671,.052,.039),(.225,.667,.039,.024)]])
        m.lathe('metal.edge',(x,.349,-.013),[(-.016,.009),(.016,.009)],8,'x')
        # Offset forked base, recessed shoes, non-slip pads and a shadow line.
        x = side * .196
        m.loft('metal.alu','y',[(y,rounded(w,d,.012,2,x,-z)) for y,w,d,z in [
            (.029,.068,.509,-.012),(.055,.069,.512,-.012),(.083,.063,.252,-.024),
            (.11,.056,.118,-.031),(.145,.048,.076,-.054),(.243,.045,.067,-.044),
            (.308,.052,.106,-.015),(.322,.054,.122,-.014)]])
        for z in [-.228,.204]:
            m.lathe('rubber.grip',(x,0,z),[(0,.027),(.006,.032),(.032,.032)],10)
        m.rect('metal.dark',(x,.369,0),(.035,.049,.356),.012,'x')


def checkin():
    m = Part('counter.check')
    # Solid-surface desk, floating fascia and a shadow gap at the foot. The small
    # departures screen and number board above the counter remain in the engine.
    m.rect('rubber.grip',(0,.053,0),(1.309,.106,.657),.032)
    m.rect('metal.dark',(0,.122,.008),(1.36,.084,.683),.034)
    m.loft('paint.base','y',[
        (y,rounded(w,d,r,4,0,-z)) for y,w,d,r,z in [
            (.144,1.398,.69,.039,.0),(.152,1.428,.702,.047,.0),
            (.212,1.447,.72,.064,.004),(.264,1.446,.726,.073,.004),
            (.713,1.395,.697,.06,-.008),(.872,1.429,.717,.069,.004),
            (.956,1.449,.734,.073,.006),(.991,1.45,.736,.071,.006)]])
    # Three inlaid ribbons track the break in section across the face.
    m.loft('paint.accent','y',[
        (y,rounded(w,d,.074,4,0,-z)) for y,w,d,z in [
            (.282,1.446,.73,.005),(.288,1.45,.738,.005),
            (.35,1.441,.736,.003),(.356,1.44,.73,.003)]])
    m.rect('metal.alu',(0,.225,.002),(1.45,.016,.735),.078)
    m.rect('metal.alu',(0,.919,.005),(1.449,.013,.74),.075)
    m.rect('metal.dark',(0,.992,.007),(1.428,.033,.735),.047)
    m.rect('stone.worktop',(0,1.045,0),(1.48,.09,.77),.062,'y',.015,4)
    # Raised inset plate and fasteners.
    m.rect('metal.edge',(0,.608,.348),(.739,.267,.023),.024,'z',.006)
    m.rect('paint.base',(0,.608,.36),(.695,.226,.012),.014,'z')
    for x in [-.313,.313]:
        for y in [.532,.685]:
            m.lathe('metal.dark',(x,y,.366),[(0.,.007),(.002,.007)],8,'z')
    # Winged Hokkaido ridge graphic, constructed from two profiles.
    for s in [-1,1]:
        points=[(-.216,.562),(-.162,.562),(-.081,.608),(-.012,.562),(.037,.562),(-.077,.663)]
        points=[(s*x,y+.008*s) for x,y in points][::s]
        m.loft('paint.accent','z',[(.3661+.001*s,points),(.369+.001*s,points)],False)
    # Pivoting LCD, cable neck, hinge, hardware buttons, vent slots and LED.
    m.rect('paint.screen',(.082,1.101,.046),(.304,.022,.202),.043,'y',.007)
    m.loft('metal.dark','y',[(y,rounded(w,d,.013,2,.082,-z)) for y,w,d,z in [
        (1.109,.099,.089,.045),(1.162,.08,.073,.039),
        (1.332,.071,.065,.008),(1.4,.09,.099,.046)]])
    m.lathe('metal.alu',(.082,1.393,.095),[(-.071,.036),(.071,.036)],18,'x')
    m.rect('paint.screen',(.082,1.404,.147),(.521,.331,.082),.025,'z',.012,3)
    m.rect('metal.dark',(.082,1.41,.188),(.493,.292,.006),.009,'z')
    m.rect('glass.lcd',(.082,1.41,.192),(.48,.281,.006),.006,'z')
    for i in range(9):
        m.rect('rubber.grip',(-.078+i*.04,1.519,.105),(.024,.004,.005),.001,'z',steps=1)
    m.lathe('light.go',(.295,1.254,.188),[(0,.0035),(.003,.0035)],8,'z')
    # Abstract linework on LCD. No authentic reservation codes or personal data.
    for j in range(4):
        for i,w in enumerate([.141,.066,.055]):
            m.rect('light.display' if j else 'light.go',
                   ([-.049,.119,.219][i],1.493-j*.044,.1954),
                   (w-j*.006,.008,.001),.002,'z',steps=1)
    # A plate reader on the staff side and passenger information placard.
    m.rect('metal.alu',(.537,1.098,.165),(.198,.016,.162),.016)
    m.rect('paint.base',(.537,1.224,.172),(.165,.253,.052),.018,'z',.006)
    m.rect('paint.accent',(.537,1.227,.199),(.141,.223,.004),.008,'z')
    for y,w in [(1.305,.102),(1.172,.094),(1.15,.074)]:
        m.rect('paint.base',(.537,y,.2016),(w,.007,.002),.002,'z',steps=1)
    for dx,dy in [(-.019,.02),(.019,.02),(-.019,-.018)]:
        m.rect('paint.base',(.537+dx,1.235+dy,.2016),(.031,.031,.002),.003,'z')
    m.rect('paint.screen',(-.431,1.115,.066),(.208,.05,.281),.014,'y',.009)
    m.rect('glass.lcd',(-.431,1.141,.073),(.147,.005,.159),.012)
    m.rect('light.go',(-.431,1.142,.18),(.069,.005,.006),.002)


def baggage():
    m = Part('baggage.belt')
    # Tapered weighing conveyor, grooved rubber, guide lips, exposed nose roller.
    m.rect('metal.dark',(0,.078,-.032),(.738,.156,1.493),.047)
    m.loft('metal.alu','x',[(x,[(.071,-.781),(.212,-.815),(.254,-.802),
                                (.256,.746),(.23,.797),(.191,.799),(.084,.688)] )
                            for x in [-.39,.39]],False)
    m.loft('rubber.tread','x',[(x,[(.228,-.799),(.258,-.81),(.271,-.797),
                                    (.271,.68),(.252,.713),(.226,.704)]) for x in [-.359,.359]],False)
    for i in range(29):
        z = -.751 + i*.049
        m.rect('rubber.grip',(0,.2724,z),(.705,.0034,.0064),.001,'x',steps=1)
    for side in (-1,1):
        m.loft('metal.edge','x',[(.375*side+x,[(.064,-.821),(.403,-.821),(.436,-.785),
                                               (.437,-.63),(.385,-.388),(.333,.54),
                                               (.311,.77),(.274,.821),(.208,.826),
                                               (.164,.81),(.082,.699)])
                                  for x in [-.021,.021]],False)
        for z in [-.69,-.087,.684]:
            m.lathe('metal.dark',(side*.398,.21,z),[(-.006,.013),(.006,.013)],8,'x')
        m.lathe('metal.alu',(side*.371,.208,.746),[(-.033,.045),(.033,.045)],14,'x')
    m.lathe('metal.edge',(0,.208,.746),[(-.357,.068),(.357,.068)],20,'x')
    m.rect('metal.dark',(0,.11,.737),(.423,.099,.092),.014,'z',.007)
    m.rect('glass.lcd',(0,.111,.786),(.354,.072,.009),.006,'z')
    for x in (-.044,.006,.082):
        for y in [.091,.131]:
            m.rect('light.go',(x,y,.791),(.029,.004,.002),.001,'z',steps=1)
        for side in [-1,1]:
            m.rect('light.go',(x+side*.015,.111,.791),(.004,.04,.002),.001,'z',steps=1)
    m.rect('light.go',(.044,.092,.791),(.006,.006,.002),.001,'z',steps=1)


# Direct translation of app/wickets.js lines 118–125 (Nambu, af340cc3).
# Unchanged control points and arc tessellation. Airport scale below this block.
def bow(cl, ch, rl, rh, start, stop, n):
    result = []
    for i in range(n+1):
        a = radians(start + ((stop-start)*i)/n)
        result.append((cl-cos(a)*rl, ch+sin(a)*rh))
    return result


FOOT = bow(.09,.15,.09,.09,-80,0,5)
READER = FOOT + bow(.22,.6,.22,.24,0,70,9) + [
    (.345,.899),(.362,.922),(.38,.938),(.47,.958),(.5,.957),
    (.55,.938),(.61,.902),(.67,.877),(.8,.868)]
PLAIN = FOOT + bow(.22,.6,.22,.23,0,78,9) + [(.34,.853),(.5,.864),(.8,.868)]


def whole(near, far):
    return near + [(1.6-l,h) for l,h in far[::-1][1:]]


def gate():
    m = Part('reader.portal')
    contour = list(reversed(whole(READER,PLAIN)))
    def shell(x, delta):
        return (x,[(.543 + (y*1.207-.543)*(1-delta),(.5-z*.625)*(1-delta))
                   for z,y in contour])
    m.loft('paint.base','x',[shell(x,d) for x,d in [
        (-.121,.027),(-.118,.009),(-.108,0),(.108,0),(.118,.009),(.121,.027)]])
    m.rect('metal.dark',(0,.05,0),(.214,.1,.906),.039,'y',.012)
    m.rect('rubber.grip',(0,.013,0),(.232,.026,.938),.034)
    # Narrow waved bezel follows the imported top profile.
    edge = [(.0,.6)] + READER[7:] + [(1.6-t,y) for t,y in PLAIN[-2:5:-1]]
    rim = [(1.207*y+.011,.5-x*.625) for x,y in edge]
    rim += [(1.207*y-.029,.5-x*.618) for x,y in reversed(edge)]
    m.loft('paint.screen','x',[(x,rim[::-1]) for x in [-.119,.119]])
    for side in (-1,1):
        m.rect('metal.alu',(side*.12,.422,-.109),(.003,.578,.411),.031,'x')
        m.rect('metal.dark',(side*.122,.622,-.224),(.003,.025,.081),.008,'x')
    m.rect('metal.dark',(0,.455,.498),(.174,.63,.026),.064,'z',.01,4)
    m.rect('light.go',(0,.455,.511),(.153,.578,.011),.056,'z',.003,4)
    m.rect('paint.base',(0,.455,.518),(.122,.545,.01),.044,'z',.003,4)
    m.rect('glass.lcd',(0,.756,.484),(.138,.103,.045),.038,'z')
    for y,w in [(.733,.071),(.746,.051),(.759,.031),(.772,.013)]:
        m.rect('light.go',(0,y,.508),(w,.01,.006),.004,'z',steps=1)
    # Casting under the terminal, level on top and tapered to meet the arch.
    m.loft('paint.screen','y',[(h,rounded(w,d,.024,3,0,-z)) for h,w,d,z in [
        (.946,.156,.117,.339),(.998,.177,.132,.337),(1.047,.183,.155,.327),
        (1.086,.19,.174,.319),(1.123,.19,.178,.319)]])
    m.rect('paint.screen',(0,1.127,.319),(.193,.03,.18),.024,'y',.008)
    m.rect('glass.lcd',(0,1.143,.319),(.149,.009,.132),.029)
    for s in (-1,1):
        m.rect('light.go',(s*.061,1.148,.319),(.006,.003,.072),.002)
    m.rect('glass.lcd',(0,1.163,.197),(.166,.032,.09),.011)
    m.rect('light.go',(0,1.18,.195),(.11,.003,.012),.005)


def column():
    m = Part('column.oak')
    # Grained bent veneer around a dark core. Expansion joints, turned brass
    # trim and a polished toe guard carry around the entire drum.
    m.lathe('wood.edge',(0,0,0),[(.014,.314),(4.11,.314)],48)
    for a,b in [(.235,1.2),(1.216,2.86),(2.876,4.025)]:
        m.lathe('wood.oak',(0,0,0),[(a,.316),(a+.006,.32),(b-.006,.32),(b,.316)],48)
    for h in [1.208,2.868]:
        m.lathe('metal.brass',(0,h,0),[(-.004,.318),(.004,.318)],48)
    m.lathe('metal.alu',(0,0,0),[(0,.321),(.012,.333),(.034,.333),(.046,.328),
                                 (.201,.328),(.222,.327),(.228,.318)],48)
    m.lathe('metal.dark',(0,0,0),[(4.029,.318),(4.042,.326),(4.097,.326),
                                  (4.119,.364),(4.14,.364)],48)


def luminaire():
    m = Part('strip.recess')
    # Recessed double diffuser, shadow slots, folded reflector and separate caps.
    m.loft('metal.alu','x',[(x,[(-.072,-.121),(-.012,-.121),(0,-.107),(0,.107),
                                (-.012,.121),(-.072,.121),(-.079,.111),(-.079,-.111)])
                             for x in [-2.401,2.401]],False)
    m.rect('metal.dark',(0,-.081,0),(4.788,.009,.195),.003,'x',steps=1)
    for x in [-1.8,-.6,.6,1.8]:
        for z in [-.044,.044]:
            m.loft('light.led','x',[(x+dx,[(-.085,-.035+z),(-.085,.035+z),(-.098,.032+z),
                                           (-.105,.018+z),(-.105,-.018+z),(-.098,-.032+z)])
                                   for dx in [-.591,.591]])
    for x in [-2.404,-1.2,0.,1.2,2.404]:
        m.rect('paint.base',(x,-.055,0),(.012,.104,.239),.016,'x',steps=1)


def luggage():
    m = Part('case.cabin')
    m.rect('rubber.grip',(0,.365,0),(.529,.591,.102),.058,'z',.017)
    for side in [-1,1]:
        m.rect('paint.case',(0,.365,.091*side),(.534,.601,.157),.07,'z',.034,4)
        m.rect('metal.dark',(0,.365,side*.013),(.535,.6,.012),.071,'z',.004)
        # Stiffening ribs swept over a pair of half-shells.
        for i in range(-3,4):
            m.loft('paint.case','y',[
                (h,rounded(w,d,.004,2,i*.058,-side*z)) for h,w,z,d in [
                (.124,.019,.165,.011),(.142,.034,.168,.021),
                (.581,.034,.168,.021),(.605,.019,.165,.011)]])
        x = .086*side
        m.lathe('metal.edge',(x,0,0),[(.651,.011),(.742,.011)],12)
        m.rect('rubber.grip',(x,.666,0),(.039,.032,.069),.012)
        for d in [-1,1]:
            x,z = side*.203,d*.103
            m.rect('rubber.grip',(x,.071,z),(.069,.054,.074),.009,'x')
            for delta in [-.024,.024]:
                m.lathe('rubber.tread',(x+delta,.037,z),
                        [(-.011,.031),(-.007,.037),(.007,.037),(.011,.031)],12,'x')
            m.lathe('metal.dark',(x,.037,z),[(-.036,.013),(.036,.013)],12,'x')
    m.rect('rubber.grip',(0,.738,0),(.209,.044,.045),.017,'x',.008)
    m.rect('metal.brass',(0,.517,.178),(.113,.044,.009),.011,'z',.003)
    m.rect('rubber.grip',(.263,.386,0),(.021,.193,.047),.016,'x')
    for h in [.315,.421]:
        m.rect('metal.dark',(.274,h,0),(.013,.021,.031),.009,'x')


def post():
    m = Part('stanchion.queue')
    m.lathe('rubber.grip',(0,0,0),[(0,.158),(.012,.166),(.026,.166)],32)
    m.lathe('metal.alu',(0,0,0),[(.023,.166),(.031,.164),(.038,.158),(.055,.121),
                                 (.067,.062),(.076,.047),(.09,.035),(.81,.035)],32)
    m.lathe('metal.dark',(0,0,0),[(.804,.034),(.819,.051),(.925,.051),(.933,.046)],24)
    m.lathe('metal.edge',(0,0,0),[(.925,.049),(.934,.049),(.943,.041),(.948,.028),(.95,.009)],24)
    for x,z in [(0.,.049),(0.,-.049),(-.049,0.),(.049,0.)]:
        m.rect('rubber.grip',(x,.876,z),(.018,.082,.018),.005,steps=1)


def validate(path):
    raw = path.read_bytes()
    magic, version, total, count, chunk = struct.unpack_from('<4sIII4s',raw)
    assert (magic,version,total,chunk) == (b'glTF',2,len(raw),b'JSON')
    gltf = json.loads(raw[20:20+count])
    assert not any(k in gltf for k in ('images','skins','animations','cameras'))
    assert len(gltf['nodes']) == len(BUILD)
    assert not gltf.get('extensionsRequired')
    assert set(BUILD) == {node['name'] for node in gltf['nodes']}
    for node in gltf['nodes']:
        assert not any(k in node for k in ('matrix','scale','rotation','translation','children'))
        primitives = gltf['meshes'][node['mesh']]['primitives']
        tris = 0
        for primitive in primitives:
            assert primitive.get('mode',4) == 4 and 'extensions' not in primitive
            assert {'POSITION','NORMAL','TEXCOORD_0'} <= primitive['attributes'].keys()
            tris += gltf['accessors'][primitive['indices']]['count']//3
        assert tris == len(BUILD[node['name']].obj.data.loop_triangles)
    print(path.name, len(raw), sha256(raw).hexdigest())


def main():
    parser = ArgumentParser()
    parser.add_argument('--blend',type=Path)
    parser.add_argument('--output',type=Path,default=ROOT/'interior.glb')
    argv = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else sys.argv[1:]
    args = parser.parse_args(argv)
    if not bpy.app.background or bpy.data.filepath:
        raise SystemExit("Use background mode or bpy in a fresh Python process.")
    bpy.ops.wm.read_factory_settings(use_empty=True)
    context = bpy.context
    context.scene.unit_settings.system = 'METRIC'
    for maker in (lounge, checkin, baggage, gate, column, luminaire, luggage, post):
        maker()
    for part in BUILD.values():
        part.finish()
    args.output.parent.mkdir(parents=True,exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=str(args.output.resolve()),export_format='GLB',
        export_yup=True,export_texcoords=True,export_normals=True,
        export_animations=False,export_cameras=False,export_lights=False,
        export_materials='EXPORT',export_extras=False)
    validate(args.output)
    if args.blend:
        args.blend.parent.mkdir(parents=True,exist_ok=True)
        x = 0.
        for part in BUILD.values():
            w = max(p[0] for p in part.v) - min(p[0] for p in part.v)
            part.obj.location.x = x + w/2
            if part.name == 'strip.recess':
                part.obj.location.z = 2.8
            x += w + .38
        context.preferences.filepaths.save_version = 0
        context.preferences.filepaths.file_preview_type = 'NONE'
        bpy.ops.wm.save_as_mainfile(filepath=str(args.blend.resolve()),compress=True)


if __name__ == '__main__':
    main()
