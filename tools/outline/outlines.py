#!/usr/bin/env python3
"""Part outlines for the BMW build viewer.

Each part is traced on the 2:1 photo in a 1600x800 coordinate space, then smoothed into an SVG path.
Run `python3 tools/outline/outlines.py` to rewrite the <svg> overlays in snippets/build-viewer.liquid,
or `--preview DIR` to also write overlay images for checking the fit.
"""
import math, re, sys, os

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SNIPPET = os.path.join(ROOT, 'snippets', 'build-viewer.liquid')

def ellipse(cx, cy, rx, ry, tilt=0, n=28):
    t = math.radians(tilt)
    return [(cx + rx*math.cos(a)*math.cos(t) - ry*math.sin(a)*math.sin(t),
             cy + rx*math.cos(a)*math.sin(t) + ry*math.sin(a)*math.cos(t))
            for a in (2*math.pi*i/n for i in range(n))]

# view -> outline number (matches data-match on the pins) -> list of closed shapes
PARTS = {
 'front': {
  1: [[(334,421),(343,414),(360,412),(400,412),(411,415),(415,424),(415,455),(412,474),(404,485),(392,488),(352,484),(341,478),(335,462)],
      [(421,424),(430,416),(450,413),(520,412),(538,414),(541,422),(536,450),(528,472),(517,486),(500,490),(432,490),(424,483),(420,460)]],
  2: [[(560,452),(575,440),(600,426),(661,410),(742,403),(766,410),(759,425),(713,448),(655,459),(597,462),(568,459)],
      [(291,398),(302,402),(314,412),(321,430),(322,449),(313,455),(300,451),(292,441),(288,420)]],
  3: [[(264,456),(300,459),(325,471),(338,483),(352,491),(415,496),(500,498),(545,491),(565,477),(576,465),(600,466),(650,466),(700,461),(742,447),(768,428),(752,470),(741,520),(738,570),(737,618),(700,625),(600,628),(480,626),(380,620),(300,611),(262,602),(257,560),(257,500)]],
  4: [[(262,603),(300,611),(380,620),(480,626),(600,628),(700,626),(738,620),(740,630),(700,637),(600,641),(480,639),(380,633),(300,624),(263,614)]],
  5: [ellipse(830,552,58,100,-3), ellipse(1286,497,38,89,-2)],
  6: [ellipse(812,543,11,15), ellipse(1272,490,8,12)],
  7: [[(962,302),(968,289),(985,281),(1010,277),(1040,280),(1056,290),(1063,305),(1061,320),(1050,327),(1000,328),(970,327),(962,316)],
      [(553,293),(560,281),(574,275),(585,278),(582,292),(571,305),(558,308)]],
  8: [[(893,580),(1000,565),(1100,548),(1215,525),(1222,562),(1100,590),(1000,606),(888,622)]],
 },
 'side': {
  1: [[(538,551),(700,549),(900,546),(1000,537),(1070,524),(1076,560),(1068,588),(1000,592),(700,594),(540,593),(532,575)]],
  2: [ellipse(428,522,13,13), ellipse(1173,522,13,13)],
  3: [ellipse(430,523,79,79), ellipse(1175,523,77,77)],
  4: [[(672,331),(678,316),(690,308),(705,304),(722,303),(740,306),(748,315),(751,330),(748,345),(735,350),(700,352),(680,350),(669,345)]],
 },
 'rear': {
  1: [[(1000,304),(1010,297),(1060,292),(1150,288),(1250,290),(1300,296),(1306,301),(1300,305),(1250,301),(1150,299),(1060,302),(1010,307)]],
  2: [[(905,352),(920,343),(960,338),(1010,333),(1035,340),(1045,350),(1060,352),(1068,362),(1072,385),(1068,398),(1050,405),(1000,403),(960,400),(930,397),(912,385),(905,370)],
      [(1283,340),(1300,330),(1306,340),(1318,360),(1323,385),(1318,398),(1300,400),(1285,392),(1280,370)]],
  3: [[(893,410),(960,406),(1050,411),(1080,428),(1200,432),(1300,426),(1322,406),(1340,420),(1350,470),(1346,515),(1300,518),(1200,525),(1100,527),(1030,531),(1005,545),(990,575),(975,600),(900,605),(885,560),(883,480)]],
  4: [[(1003,550),(1030,531),(1100,527),(1200,525),(1300,518),(1340,514),(1343,540),(1336,566),(1320,580),(1250,589),(1150,593),(1050,593),(1000,588),(992,570)]],
  5: [ellipse(1086,571,16,18), ellipse(1300,560,14,19)],
 },
 'engine': {
  1: [[(232,447),(255,435),(320,438),(385,447),(397,470),(415,486),(450,495),(500,510),(560,528),(615,543),(652,548),(655,610),(620,614),(560,616),(500,610),(450,596),(415,582),(395,588),(350,600),(290,603),(250,596),(228,575),(217,530),(220,480)]],
  2: [[(1052,400),(1060,378),(1090,366),(1125,370),(1145,385),(1165,415),(1180,450),(1185,490),(1182,505),(1178,530),(1172,580),(1160,640),(1105,645),(1100,600),(1100,545),(1092,510),(1085,470),(1070,440),(1055,420)]],
  3: [[(357,262),(362,240),(385,230),(402,232),(560,182),(580,180),(1012,180),(1030,184),(1200,226),(1225,228),(1248,245),(1250,270),(1238,290),(1215,292),(1200,275),(1195,252),(1030,208),(1012,204),(585,204),(562,210),(425,255),(410,275),(395,292),(370,292)]],
  4: [[(612,215),(700,208),(960,208),(1000,222),(1020,290),(1038,360),(1040,400),(1032,444),(948,483),(894,504),(864,525),(714,525),(606,477),(572,452),(575,430),(590,330),(600,250)]],
 },
}

def smooth_path(pts, tension=.5):
    """Closed Catmull-Rom spline through pts, written as cubic Béziers."""
    n = len(pts)
    f = lambda v: ('%.1f' % v).rstrip('0').rstrip('.')
    d = 'M%s %s' % (f(pts[0][0]), f(pts[0][1]))
    for i in range(n):
        p0, p1, p2, p3 = pts[i-1], pts[i], pts[(i+1) % n], pts[(i+2) % n]
        c1 = (p1[0] + (p2[0]-p0[0])*tension/3, p1[1] + (p2[1]-p0[1])*tension/3)
        c2 = (p2[0] - (p3[0]-p1[0])*tension/3, p2[1] - (p3[1]-p1[1])*tension/3)
        d += 'C%s %s %s %s %s %s' % tuple(f(v) for v in (*c1, *c2, *p2))
    return d + 'Z'

def area(shapes):
    return sum(abs(sum(p[i][0]*p[(i+1) % len(p)][1] - p[(i+1) % len(p)][0]*p[i][1] for i in range(len(p)))) / 2 for p in shapes)

def svg(view):
    # Largest first, so smaller parts sit on top where shapes overlap.
    parts = sorted(PARTS[view].items(), key=lambda kv: -area(kv[1]))
    paths = ''.join('<path data-outline="%d" d="%s"/>' % (k, ''.join(smooth_path(s) for s in shapes)) for k, shapes in parts)
    return '<svg aria-hidden="true" viewBox="0 0 1600 800" preserveAspectRatio="none">%s</svg>' % paths

def write_snippet():
    s = open(SNIPPET, encoding='utf-8').read()
    for view in PARTS:
        a = s.index('<section id="%s"' % view); b = s.index('</section>', a)
        sec = re.sub(r'<svg aria-hidden="true".*?</svg>', '', s[a:b], flags=re.S)
        sec, n = re.subn(r'(<div class="build-shot"><img[^>]*>)', lambda m: m.group(1) + svg(view), sec, count=1)
        assert n == 1, view
        s = s[:a] + sec + s[b:]
    open(SNIPPET, 'w', encoding='utf-8').write(s)

def preview(out):
    from PIL import Image, ImageDraw
    for view in PARTS:
        im = Image.open(os.path.join(ROOT, 'assets', 'build-bmw-%s-3840.webp' % view)).convert('RGB').resize((3200, 1600))
        d = ImageDraw.Draw(im, 'RGBA')
        for k, shapes in PARTS[view].items():
            for pts in shapes:
                dense = []
                n = len(pts)
                for i in range(n):
                    p0, p1, p2, p3 = pts[i-1], pts[i], pts[(i+1) % n], pts[(i+2) % n]
                    c1 = (p1[0]+(p2[0]-p0[0])/6, p1[1]+(p2[1]-p0[1])/6); c2 = (p2[0]-(p3[0]-p1[0])/6, p2[1]-(p3[1]-p1[1])/6)
                    for j in range(12):
                        t = j/12; u = 1-t
                        dense.append((2*(u**3*p1[0]+3*u*u*t*c1[0]+3*u*t*t*c2[0]+t**3*p2[0]), 2*(u**3*p1[1]+3*u*u*t*c1[1]+3*u*t*t*c2[1]+t**3*p2[1])))
                d.polygon(dense, fill=(247,101,72,50))
                d.line(dense + dense[:1], fill=(255,255,0,255), width=2)
        im.save(os.path.join(out, 'outline-%s.jpg' % view), quality=88)

if __name__ == '__main__':
    write_snippet()
    if '--preview' in sys.argv: preview(sys.argv[sys.argv.index('--preview') + 1])
