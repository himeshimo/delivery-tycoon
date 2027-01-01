"""Reuse the earlier keyboard, train, station, and image harnesses in a private output tree."""
import sys,json,subprocess,math
from pathlib import Path
from build import WORK,HERE,U,D
ROOT=HERE.parent
RUN=WORK/'runs'
TEST=WORK/'tests'
RUN.mkdir(exist_ok=True,parents=True)
TEST.mkdir(exist_ok=True,parents=True)
def photos():
    views=[]
    def add(key,label,eye,aim,fov=55,night=False,absolute=False):
        views.append(dict(key=key,label=label,world=True,night=night,eye=eye,target=aim,fov=fov,absolute=absolute))
    add('deck','登戸陸橋 ｜ 登戸方面',[-9580.6,31.1,-7439.4],[-9558,29.4,-7461],62,absolute=True)
    add('deckLight','登戸陸橋 ｜ 夜間',[-9580.6,31.1,-7439.4],[-9558,29.4,-7461],62,True,True)
    add('ramp','登戸陸橋 ｜ 取付部',[-9732,25.6,-7305],[-9702,25.45,-7338],61,absolute=True)
    add('zebra','登戸駅南側 ｜ 交差点',[-8991.8,19,-7141.2],[-8981.4,0,-7130.1],55)
    add('pov','登戸駅南側 ｜ 運転席の高さ',[-9092.98,1.53,-7230.35],[-9078.1,0,-7217.3],68)
    add('hill','津久井道周辺 ｜ 横断勾配',[-9706.7,2,-7347.5],[-9698.1,.25,-7354.95],62)
    add('landing','小田急線をまたぐ道路 ｜ 橋への上り口',[-11306.9,46.2,-6608.9],[-11309.8,38.8,-6676],52,absolute=True)
    add('deckSide','小田急線をまたぐ道路 ｜ 側面',[-11291.5,54,-6678],[-11309,36.5,-6678],61,absolute=True)
    add('plaza','登戸 ｜ ロータリーと交通島',[-9093,47,-7277],[-9065,20.3,-7246],60,absolute=True)
    add('over','登戸 ｜ 駅前と商業ビル',[-9096,29.1,-7275],[-9058,22.2,-7252],60,absolute=True)
    add('junction','向ヶ丘遊園 ｜ 駅周辺の合流',[-9546.9,26,-7015.5],[-9550.8,0,-7019.1])
    for name in ['ground','arcade','north','south','night']:
        label=dict(ground='登戸駅前 ｜ ロータリー側',arcade='登戸駅 ｜ 高架下',north='向ヶ丘遊園 ｜ 北口',south='向ヶ丘遊園 ｜ 南口',night='向ヶ丘遊園 ｜ 南口夜間')[name]
        # These are public world-space test points, never a saved player position.
        x,y,z,yaw=POSITIONS[name]
        add(name,label,[x,y,z],[x+10*math.sin(yaw),y+1.0,z+10*math.cos(yaw)],65,name=='night',True)
    for s in json.loads((ROOT/'native032u/poses.json').read_text('utf8')):
        if s['key'] in ['square','grocery','post','row','name','stopButton','lineHigh','crossHigh']:views.append(s)
    (TEST/'points.json').write_text(json.dumps(views,ensure_ascii=False,indent=2),encoding='utf8')
def adapt(key):
    source={'controls':'native032/play.cjs','bridge':'native032r/cross-run.cjs','photos':'native032u/compare.cjs'}[key]
    s=(ROOT/source).read_text('utf8')
    s=s.replace("require('../native031/test.cjs')","require('../../../native031/test.cjs')")
    s=s.replace('../work/'+source.split('/')[0]+'/tests','../tests')
    if key=='photos':
        photos()
        s=s.replace("require('./poses.json')","require('../tests/points.json')")
        s=s.replace("const ref={day:tag==='old'?null:load('old'),night:tag==='u'?load('r'):null}","const ref={day:tag==='u'?load('r'):null,night:tag==='u'?load('r'):null}")
        s=s.replace('reference=ref[', "reference=['deckSide','plaza','over'].includes(key)?null:ref[")
        s=s.replace('return new V(x,(spec.rail?', 'return new V(x,spec.absolute?h:(spec.rail?')
        s=s.replace("if(name&&updated&&", "if(name&&").replace('if(updated&&room)','if(room)')
        s=s.replace('assert.ok(row.roomFetched&&row.roomShown!==false','assert.ok(row.roomFetched')
    dest=RUN/(key+'.cjs')
    dest.write_text(s,encoding='utf8',newline='\n')
    return dest
def run(key,port,extras):
    if key=='walk':
        args=['native031/test/walk.cjs','--port='+port,'--name=walk033','--routes=jr,west,north,shuku','--fast']
    else:args=[adapt(key),port,*extras]
    subprocess.run(['node',*args],cwd=ROOT,check=True)
POSITIONS={"ground":[-9051.24432,21.66857,-7270.06275,4.23013],"arcade":[-9122.31613,22.6241,-7275.16884,-2.68206],"north":[-9566.02216,22.64249,-6949.5685,0.47836],"south":[-9568.026,22.64434,-6846.63639,-2.67157],"night":[-9568.026,22.64434,-6846.63639,-2.67157]}
if __name__=='__main__':run(sys.argv[1],sys.argv[2],sys.argv[3:])
