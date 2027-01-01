"""Kawasaki source IDs only. No changes to the decoded vehicle graph or the native railway."""
from pathlib import Path
import json
WORK=Path(__file__).resolve().parents[1]/'work/native033'
def amend(i,p):
    if i==10100:
        assert p[0]==[-9554.3,-6663.4] and p[-1]==[-9986.5,-6884.8]
        return [[[-9971.3,-6880.7],p[-1]]]
    if i==10772:
        assert p[0]==[-9335.7,-7660.1] and p[-1]==[-9667.7,-7376.4]
        return [p[:2],p[-2:]]
    if i==17474:
        assert p[1]==[-11306.9,-6606.4]
        return [p[1:]]
    raise ValueError(i)
def adjust(app=None):
    if app:
        path=app/'data/roads.json'
        data=json.loads(path.read_text('utf8'))
    else:
        data=json.loads((WORK/'pieces.json').read_text('utf8'))
    for i,k in [(10100,10100),(10772,10766),(17474,17462)]:
        if app:
            rows=data['roads']
            row=rows[i]
            points=[[sum(row[6:j+1:2])/10,sum(row[7:j+2:2])/10] for j in range(6,len(row),2)]
            def encode(r):
                return row[:6]+[int(round((x-y)*10)) for a,b in zip(r,[[0,0]]+r) for x,y in zip(a,b)]
            k=i
        else:
            rows=data['pieces']
            row=rows[k]
            points=row[-1]
            def encode(r):return row[:6]+[r]
        first,*extra=amend(i,points)
        rows[k]=encode(first)
        rows.extend(encode(r) for r in extra)
    out=path if app else WORK/'corrected.json'
    out.write_text(json.dumps(data,separators=(',',':')),encoding='utf8')
if __name__=='__main__':adjust()
