# Speed check (#53, #53b): loads a busy 64 by 64 map (six furnished houses with walls and floors, a forest
# of about 1,500 plants, Meadow and Forest floor terrain and a stream; about 1,700 objects in all) into a
# build served at <url> (default the vite preview, http://localhost:4173/) opened with ?perf, then times
# what a player does: moving the pointer with the select tool and while holding an item, dragging a
# floor, a stream and the terrain brush, each of the four camera turns, and moving zoomed all the way
# out. "game" is the game's own work per drawn frame, "pixi" is Pixi drawing it; medians and worst cases
# in ms. Run it before and after a change that could slow drawing.
# Usage: python3 tools/bench.py [url]
import json, sys, random, time
from playwright.sync_api import sync_playwright
URL = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:4173/'
random.seed(7); N=64
objs=[]; walls=[]; tiles=[]; occ=set()
def o(d,x,y,w=1,h=1,r=0):
    cells=[(x+i,y+j) for i in range(w) for j in range(h)]
    if any(c in occ or not(0<=c[0]<N and 0<=c[1]<N) for c in cells): return
    occ.update(cells); objs.append(dict(id=len(objs)+1,defId=d,x=x,y=y,w=w,h=h,rotation=r))
def wall(x,y,ax,st='brick'): walls.append(dict(x=x,y=y,axis=ax,styleId=st,opening=None,paint={'before':'cream' if False else None,'after':None},finish={'before':None,'after':None}))
# six houses with floors and furniture
for hx,hy in [(4,4),(16,4),(28,4),(4,16),(16,16),(28,16)]:
    for i in range(8): wall(hx+i,hy,'x'); wall(hx+i,hy+6,'x')
    for j in range(6): wall(hx,hy+j,'y'); wall(hx+8,hy+j,'y')
    for i in range(8):
        for j in range(6): tiles.append((hx+i,hy+j,'wood-floor'))
    for k in range(10): o(random.choice(['office-chair','bookshelf','armchair','student-desk','stool','chair','filing-cabinet']),hx+1+random.randrange(6),hy+1+random.randrange(4))
    o('sofa',hx+1,hy+4,2,1); o('dining-table',hx+4,hy+2,2,1)
# a stream through the south of the map, kept clear of trees
stream=[(x,40) for x in range(0,46)]+[(45,y) for y in range(41,64)]
occ.update(stream)
# a forest on the rest
trees='oak birch palm cherry-blossom maple chestnut-tree hazel holly pine tall-pine bramble woodland-fern tulips flowering-bush toadstools'.split()
for y in range(N):
    for x in range(N):
        if (x,y) in occ or (x<40 and y<26): continue
        if random.random()<0.55: o(random.choice(trees),x,y)
tiles+=[(x,y,'stream') for x,y in stream]
tiles.sort(key=lambda t:(t[1],t[0])); pal=[];runs=[]
for x,y,d in tiles:
    if d not in pal: pal.append(d)
    runs+=[x,y,1,pal.index(d)]
g=dict(version=4,w=N,h=N,rotation=0,nextId=len(objs)+1,objects=objs,walls=walls,culverts=[],tiles=dict(palette=pal,runs=runs),ground='grass',terrain=dict(palette=['meadow','forest-floor'],runs=[v for y in range(28,64) for v in ([0,y,32,0] + [32,y,32,1])]))
S={'iso-sandbox:save:1':json.dumps(g),'iso-sandbox:saves':json.dumps({"version":1,"saves":[{"id":1,"name":"Bench","w":N,"h":N,"savedAt":1795063487845}]}),'iso-sandbox:last':'1'}

def stats(v):
    v = sorted(v)
    return f"{v[len(v)//2]:.1f}/{v[-1]:.0f}" if v else '-'
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 1400, 'height': 850})
    pg.on('pageerror', lambda e: print('pageerror:', e))
    pg.goto(URL + '?perf'); pg.wait_for_timeout(400)
    pg.evaluate("s => { localStorage.clear(); for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); }", S)
    pg.reload(); pg.wait_for_timeout(3000)
    # drawing ahead runs between frames, which take about half a second here (software drawing), so it
    # gets longer steps than on a real machine
    pg.evaluate('() => { window.__aheadStep = 200; }')
    print(f'{len(objs)} objects, {len(walls)} walls')
    frame = "() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))"
    def run(label, act):
        pg.evaluate("() => { window.__perf.game.length = 0; window.__perf.pixi.length = 0; }")
        t = time.time(); act(); pg.evaluate(frame)
        P = pg.evaluate("() => window.__perf")
        print(f"{label:26s} {(time.time() - t) * 1000:7.0f} ms in all | game {stats(P['game'])} | pixi {stats(P['pixi'])}")
    def moves(n=30):
        for i in range(n): pg.mouse.move(500 + i * 9, 380 + (i % 5) * 7)
    def pick(cat, tab, key='Digit1'):
        pg.keyboard.press('Escape'); pg.keyboard.press('Escape')
        pg.click(f'#bar >> button:has-text("{cat}")'); pg.wait_for_timeout(250)
        if tab: pg.click(f'button:has-text("{tab}")'); pg.wait_for_timeout(250)
        pg.keyboard.press(key); pg.wait_for_timeout(250)
    def drag(x0, y0, x1, y1, n=20):
        def act():
            pg.mouse.move(x0, y0); pg.mouse.down()
            for i in range(1, n + 1): pg.mouse.move(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n); pg.wait_for_timeout(30)
            pg.mouse.up()
        return act
    run('30 pointer moves, select', moves)
    pick('Scenery', None)
    run('30 moves, holding an item', moves)
    pick('Flooring', 'Floors'); run('drag a floor', drag(560, 300, 760, 400))
    pick('Flooring', 'Water', 'Digit2'); run('drag a stream', drag(560, 430, 800, 330))
    pick('Terrain', None, 'Digit2'); run('drag the terrain brush', drag(600, 330, 800, 430))
    pg.keyboard.press('Escape'); pg.keyboard.press('Escape'); pg.wait_for_timeout(200)
    # a player pauses before turning: meanwhile the other sides are drawn ahead (#53b)
    pg.wait_for_timeout(8000)
    for k in range(4):
        run(f'camera turn {k + 1}', lambda: pg.keyboard.press('.'))
        pg.wait_for_timeout(4000)
    pg.mouse.move(700, 420)
    for _ in range(12): pg.mouse.wheel(0, 400); pg.wait_for_timeout(80)
    pg.wait_for_timeout(500)
    run('30 moves, zoomed out', moves)
    b.close()
