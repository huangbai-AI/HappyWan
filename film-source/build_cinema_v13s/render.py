"""按第十三版剪辑表重建带字幕的静态分镜，保留原成片。"""
import json,os,subprocess as sp,concurrent.futures as cf
from pathlib import Path
from imageio_ffmpeg import get_ffmpeg_exe
W=Path(__file__).resolve().parent
os.chdir(W.parent)
F=get_ffmpeg_exe()
cuts=json.load(open(W/'cuts.json'))
target=W/'film-rebuilt.mp4'
required={Path(p) for _,_,_,p,_ in cuts if p!='black'}
required.update([Path('assets/frames_v13s/dusk4.png'), W/'master.wav',W/'chapters.txt', W/'lines.ass'])
missing=sorted(str(p.relative_to(W.parent) if p.is_absolute() else p) for p in required if not p.is_file())
if missing:
 raise SystemExit(f'缺少 {len(missing)} 个文件，请把媒体包按原目录解压到 film-source。例如缺少 '+missing[0])
if target.exists():
 raise SystemExit('已存在 film-rebuilt.mp4，请先移走此前的重建文件。')
if not (cuts[0][1]==0 and cuts[-1][2]==10033 and all(left[2]==right[1] for left,right in zip(cuts,cuts[1:]))):
 raise ValueError('请核对剪辑表中的起止帧')
ff=[F,'-nostdin','-v','error','-threads','1','-filter_threads','1']
dims='1440x1080';size=1440*1080*3//2
def prepare(x):
 i,a,b,p,c=x
 if p=='black':return sp.check_output(ff+['-f','lavfi','-i',f'color=black:s={dims}:r=24','-frames:v','1','-pix_fmt','yuv420p','-f','rawvideo','-'])
 fx=[]
 if c:
  z,x,y=c
  fx.append(f'crop=trunc(iw/{z}/4)*4:trunc(iw/{z}/4)*3:(iw-ow)*{x}:(ih-oh)*{y}')
 if i==25:
  fade=round((b-a)*.26);d=round((b-a)*.60)
  return sp.Popen(ff+['-loop','1','-framerate','24','-i',p,'-loop','1','-framerate','24','-i','assets/frames_v13s/dusk4.png','-filter_complex_threads','1','-filter_complex',f"[0:v][1:v]blend=all_expr='A*(1-clip((N-{fade})/{d},0,1))+B*clip((N-{fade})/{d},0,1)',scale=1440:1080:flags=lanczos:out_color_matrix=bt709:out_range=tv,format=yuv420p",'-frames:v',str(b-a),'-f','rawvideo','-'],stdout=sp.PIPE)
 if i==138:
  fx+=['scale=3600:2700:flags=bicubic',f"zoompan=z='1+0.72*(1+cos(PI*on/{b-a-1}))/2':x='(iw-iw/zoom)*0.07':y='(ih-ih/zoom)*0.57':d={b-a}:s=1440x1080:fps=24"]
 fx+=['scale=1440:1080:flags=lanczos:out_color_matrix=bt709:out_range=tv','setsar=1','format=yuv420p']
 cmd=ff+['-i',p,'-vf',','.join(fx),'-frames:v',str(b-a if i==138 else 1),'-pix_fmt','yuv420p','-f','rawvideo','-']
 if i==138:return sp.Popen(cmd,stdout=sp.PIPE)
 return sp.check_output(cmd)
cmd=[F,'-nostdin','-loglevel','error','-n','-f','rawvideo','-pix_fmt','yuv420p','-s',dims,'-framerate','24','-i','pipe:0','-i',str(W/'master.wav'),'-f','ffmetadata','-i',str(W/'chapters.txt'),'-map','0:v','-map','1:a','-map_metadata','2','-map_chapters','2','-vf','ass=build_cinema_v13s/lines.ass','-c:v','libx264','-preset','veryfast','-threads','7','-crf','15','-g','72','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-af','volume=-1.2dB','-c:a','aac','-b:a','288k','-movflags','+faststart',str(target)]
enc=sp.Popen(cmd,stdin=sp.PIPE)
with cf.ThreadPoolExecutor(4) as pool:
 jobs=[pool.submit(prepare,x) for x in cuts]
 for j,(i,a,b,p,c) in enumerate(cuts):
  val=jobs[j].result();jobs[j]=None
  if i in (25,138):
   for _ in range(b-a):
    frm=val.stdout.read(size);assert len(frm)==size
    enc.stdin.write(frm)
   assert val.wait()==0
  else:
   assert len(val)==size
   for _ in range(b-a):enc.stdin.write(val)
  if isinstance(i,int) and i%10==0:print(i,b,flush=True)
enc.stdin.close()
if enc.wait()!=0:raise RuntimeError('导出中断，请检查字幕字体和媒体文件。')
print('已生成',target.name)
