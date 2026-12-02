# Gera os ícones e a tela de abertura do app (rode uma vez; os arquivos ficam em recursos/).
from PIL import Image, ImageDraw
import os
BLUE=(20,70,160,255); WHITE=(255,255,255,255); SUN=(255,176,32,255)
OUT=os.path.join(os.path.dirname(__file__),'..','recursos','android','res')
def bell(d,cx,cy,s,col,dot=True):
    # sino desenhado num espaço de 256 com centro em (128,134); s = escala
    T=lambda x,y:(cx+(x-128)*s, cy+(y-134)*s)
    box=lambda x0,y0,x1,y1:[*T(x0,y0),*T(x1,y1)]
    d.pieslice(box(78,74,178,174),180,360,fill=col)
    d.polygon([T(78,124),T(178,124),T(178,168),T(198,190),T(58,190),T(78,168)],fill=col)
    d.pieslice(box(108,172,148,212),0,180,fill=col)
    d.ellipse(box(116,56,140,80),fill=col)
    if dot: d.ellipse(box(170,44,214,88),fill=SUN)
def make(size,kind):
    S=4; W=size*S; im=Image.new('RGBA',(W,W),(0,0,0,0)); d=ImageDraw.Draw(im)
    if kind=='square': d.rounded_rectangle([0,0,W-1,W-1],radius=int(W*.22),fill=BLUE); bell(d,W/2,W/2,W/256*.78,WHITE)
    elif kind=='round': d.ellipse([0,0,W-1,W-1],fill=BLUE); bell(d,W/2,W/2,W/256*.72,WHITE)
    else: bell(d,W/2,W/2,W/256*.56,WHITE)   # frente do ícone adaptativo (zona segura)
    return im.resize((size,size),Image.LANCZOS)
dens={'mdpi':1,'hdpi':1.5,'xhdpi':2,'xxhdpi':3,'xxxhdpi':4}
for k,f in dens.items():
    p=os.path.join(OUT,'mipmap-'+k); os.makedirs(p,exist_ok=True)
    make(int(48*f),'square').save(os.path.join(p,'ic_launcher.png'))
    make(int(48*f),'round').save(os.path.join(p,'ic_launcher_round.png'))
    make(int(108*f),'fg').save(os.path.join(p,'ic_launcher_foreground.png'))
splash={'drawable':(480,320),'drawable-land-mdpi':(480,320),'drawable-land-hdpi':(800,480),'drawable-land-xhdpi':(1280,720),'drawable-land-xxhdpi':(1600,960),'drawable-land-xxxhdpi':(1920,1280),
        'drawable-port-mdpi':(320,480),'drawable-port-hdpi':(480,800),'drawable-port-xhdpi':(720,1280),'drawable-port-xxhdpi':(960,1600),'drawable-port-xxxhdpi':(1280,1920)}
for k,(w,h) in splash.items():
    p=os.path.join(OUT,k); os.makedirs(p,exist_ok=True)
    S=2; im=Image.new('RGBA',(w*S,h*S),BLUE); d=ImageDraw.Draw(im); m=min(w,h)*S
    bell(d,w*S/2,h*S/2,m/256*.32,WHITE)
    im.resize((w,h),Image.LANCZOS).convert('RGB').save(os.path.join(p,'splash.png'))
os.makedirs(os.path.join(OUT,'values'),exist_ok=True)
open(os.path.join(OUT,'values','ic_launcher_background.xml'),'w').write('<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#1446A0</color>\n</resources>\n')
open(os.path.join(OUT,'drawable','ic_stat_bell.xml'),'w').write('''<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="24dp" android:height="24dp" android:viewportWidth="32" android:viewportHeight="32">
    <path android:fillColor="#FFFFFFFF"
        android:pathData="M16,5.5a1.6,1.6 0,0 1,1.6 1.6v0.6a7,7 0,0 1,5.4 6.8v5l2.2,2.4H6.8L9,19.5v-5a7,7 0,0 1,5.4 -6.8v-0.6A1.6,1.6 0,0 1,16 5.5zM13.2,23.6h5.6a2.8,2.8 0,0 1,-5.6 0z"/>
</vector>
''')
# prévia para conferir
prev=Image.new('RGBA',(560,200),(240,240,240,255))
prev.paste(make(192,'square'),(10,4),make(192,'square')); prev.paste(make(192,'round'),(212,4),make(192,'round'))
fg=Image.new('RGBA',(144,144),BLUE); f=make(144,'fg'); fg.paste(f,(0,0),f); prev.paste(fg,(410,28))
prev.save('/tmp/icones.png'); print('ok')
