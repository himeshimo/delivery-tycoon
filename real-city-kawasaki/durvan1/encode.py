from pathlib import Path
from subprocess import run,check_output
import json
base=Path('work/durvan1/release')
dest=Path('../../../../outputs')
for clip in ('cabin','mirrors','bridge','night'):
    src=base/(clip+'-frames/frames.txt')
    target=dest/('REAL-CITY-0.4-DURVAN.1-'+clip+'.mp4')
    ff=['ffmpeg','-nostdin','-loglevel','error','-y','-f','concat','-safe','0','-i',str(src),'-i',str(base/(clip+'-audio.webm')),
        '-vf',"fps=30,drawtext=fontfile='C\\:/Windows/Fonts/arial.ttf':text='© OpenStreetMap contributors    |    PLATEAU    |    GSI Japan    |    Nambu Simulator by Himeyama':fontsize=12:fontcolor=white:box=1:boxcolor=black@0.62:boxborderw=4:x=9:y=h-21,format=yuv420p",'-c:v','libx264','-threads','3','-preset','veryfast','-crf','17',
        '-af','aresample=async=1:first_pts=0','-c:a','aac','-b:a','160k','-movflags','+faststart','-shortest',str(target)]
    run(ff,check=True)
    probe=json.loads(check_output(['ffprobe','-v','error','-show_entries','stream=codec_name,duration,nb_frames,width,height','-of','json',str(target)]))
    vid,audio=probe['streams']
    assert vid['codec_name']=='h264' and audio['codec_name']=='aac' and abs(float(vid['duration'])-float(audio['duration']))<.2
    assert int(vid['nb_frames'])>100
    data=check_output(['ffmpeg','-nostdin','-v','error','-i',str(target),'-map','0:a','-f','s16le','-ar','8000','-ac','1','pipe:'])
    peak=max(memoryview(data).cast('h'))
    print(clip,vid['duration'],audio['duration'],vid['width'],vid['height'],peak)
    assert peak>50
