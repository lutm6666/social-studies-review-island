"""Run with Python, Playwright and npm three@0.128.0. See README.md for setup."""
import base64
import functools
import hashlib
import http.server
import json
import os
import re
import subprocess
import sys
import tempfile
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
BASE = "2aec22ce6d8caba72a54141ce4b67f60fc0f9044"
THREE = Path(os.environ["THREE_JS"])
OLD = subprocess.check_output(["git", "show", BASE + ":index.html"], cwd=ROOT).decode()
NEW = (ROOT / "index.html").read_text()
ERRORS = []
# Harness exists only in temporary HTML. Keep the game frame, replace its scheduler.
HOOK = """
window.qa={renderer,cam,camera,lmGroups,walkers,spinners,focusLm,focusIsland,focusLink,focusCross,
  islets, ALL_READY,BANK,LM_INFO,links:LINKS,cross:CROSS,ST,offerResume,setLite,toCode,fromText,
  backupData,view:()=>S,app:()=>scene3d,
  step(n=1){for(let i=0;i<n;i++) frame(last+50)},
  shot(id){
    setUiHidden(true);focusLm(id);window.__skyHour(11);
    const m=lmGroups[id], tall=['cnh6','wdh3','wdh5','wdh6','wdg3','law7','wdh7','wdh4','jpe','asg5','soc6','twg3'].includes(id);
    cam.tTarget.copy(m.getWorldPosition(new T.Vector3()));
    cam.tTarget.y=id==='twg5'?2.04:tall?1.86:1.4;
    cam.tYaw=m.userData.angle+.33; cam.tPitch=.46;
    cam.tDist=id==='voy'?6.65:id==='twg5'?6.6:5.36;
    fit=1;off.x=off.y=0;occ={l:0,r:W,t:0,b:H};occT=last;lodT=0;
    this.step(); return canvas.toDataURL();
  },
  metric(){
    const {calls,triangles}=renderer.info.render;
    return {calls,triangles,pixels:canvas.width*canvas.height,shadow:sun.shadow.mapSize.x};
  }
};
"""
def page(browser, html, size=(390,844), reduce=True, mobile=True, instrument=True):
    w,h = size
    p = browser.new_page(viewport=dict(width=w,height=h), device_scale_factor=3 if mobile else 1,
                         has_touch=mobile,is_mobile=mobile,reduced_motion="reduce" if reduce else "no-preference")
    p.on("pageerror", lambda err: ERRORS.append(str(err)))
    p.on("console", lambda m: ERRORS.append(m.text) if m.type=="error" else None)
    if instrument:
        key = "  return {\n    pause(){ paused=true;"
        assert html.count(key)==1
        html = html.replace("requestAnimationFrame(frame);","0;").replace(key, HOOK + key)
    html = re.sub(r'<link [^>]*fonts\.g[^>]*>', '', html)
    html = html.replace('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/', './')
    (site / "index.html").write_text(html)
    p.goto(f"http://127.0.0.1:{server.server_port}/")
    if instrument:
        p.wait_for_function("!!window.qa")
        p.evaluate("window.__skyHour(11);qa.step(3)")
    else:
        p.wait_for_function("!!window.__skyHour")
    return p

def verify(browser):
    results = {}
    for version,html in [('before',OLD),('after',NEW)]:
        p=page(browser,html)
        q=p.evaluate('JSON.stringify(qa.BANK)')
        counts=p.evaluate('[qa.ALL_READY.length, new Set(qa.ALL_READY.map(q=>q.id)).size,qa.walkers.length,qa.links.length,qa.cross.length]')
        assert counts[0]==counts[1] and counts[2]==86
        print(version,counts,flush=True)
        result=results[version]=dict(bank=hashlib.sha256(q.encode()).hexdigest(),counts=counts)
        result['overview']=p.evaluate('qa.metric()')
        result['law2']=p.evaluate("""qa.focusLm('law2');qa.step(8);qa.metric()""")
        if version=='before':
            save=p.evaluate("""() => {
              document.querySelector('#cGo').click();
              const s=qa.view(); qa.ST.flag[s.qs[0].id]=true;
              document.querySelectorAll('.opt')[s.opts.indexOf(s.qs[0].c)].click();
              document.querySelector('#nextBtn').click();
              return {state:qa.ST.q,flag:qa.ST.flag,storage:{...localStorage},
                      id:s.qs[1].id,opts:s.opts};
            }""")
        else:
            assert results['before']['bank']==result['bank']
            assert p.evaluate("""Object.keys(qa.LM_INFO).length===58 && Object.keys(qa.lmGroups).every(id=>{
              qa.focusLm(id);
              return document.querySelector('.landmark-note')?.innerText &&
                qa.lmGroups[id].children.some(c=>c.geometry?.index?.count>c.geometry?.userData.baseCount);
            })""")
            p.evaluate("""qa.focusLink(0);document.querySelector('#cGo').click()""")
            assert p.evaluate("qa.view().o.scope==='link' && qa.view().qs.length>0")
            p.evaluate("""qa.focusCross(0);document.querySelector('#cGo').click()""")
            assert p.evaluate("qa.view().o.scope==='cross' && qa.view().qs.length>0")
            p.evaluate("data=>{localStorage.clear();Object.assign(localStorage,data)}",save['storage'])
            p.reload()
            p.wait_for_selector('#rsGo',state='attached')
            p.evaluate("document.querySelector('#rsGo').click()")
            assert p.evaluate("""s=>JSON.stringify(qa.ST.q)===JSON.stringify(s.state) &&
              JSON.stringify(qa.fromText(qa.toCode(qa.backupData())).flag)===JSON.stringify(s.flag) &&
              qa.view().qs[qa.view().i].id===s.id && JSON.stringify(qa.view().opts)===JSON.stringify(s.opts)""",save)
            p.evaluate("""document.querySelector('.opt').click()""")
            assert p.locator(".opt.is-right").count()==1
            p.evaluate("""qa.setLite(true);qa.setLite(false);qa.step();""")
            assert p.is_visible("#scene")
        p.close()
        p=page(browser,html,(844,390))
        result['landscape']=p.evaluate("qa.focusLm('law2');qa.step(8);qa.metric()")
        if version=='after':
            assert p.evaluate("""() => {
              const card=document.querySelector('#card').getBoundingClientRect();
              const dock=document.querySelector('.dock').getBoundingClientRect();
              const v=qa.cam.target.clone().project(qa.camera);
              return card.right<(v.x+1)*innerWidth/2 && card.bottom<=dock.top && dock.bottom<=innerHeight;
            }""")
        p.close()
    print(json.dumps(results,indent=2),flush=True)
    p=page(browser,NEW,(480,320),reduce=False,mobile=False)
    assert p.evaluate("""() => {
      const q=qa;q.focusLm('wdg3');q.cam.target.copy(q.cam.tTarget);q.cam.dist=q.cam.tDist;
      const blade=q.spinners.at(-1).o, old=blade.rotation.z;
      q.step(6); const person=q.walkers.find(w=>w.p.g.visible && !w.guide && !w.bridge);
      person.wait=0; person.target.copy(person.pos); person.target.x+=.8;
      q.step(9);
      return blade.rotation.z!==old && person.stride>.5 && person.p.legL.rotation.x!==0 &&
        q.walkers.every(w=>w.pos.toArray().every(Number.isFinite));
    }""")
    p.close()
    # Run the actual scheduler and use real touch events through Chromium.
    p=page(browser,NEW,instrument=False)
    p.set_default_timeout(15000)
    p.wait_for_timeout(4650)
    if p.is_visible('.tour .btn[data-t="end"]'):
        p.locator('.tour .btn[data-t="end"]').tap()
    p.locator('#dock .chip').filter(has_text='臺灣史').first.tap()
    p.locator('.lmchip').filter(has_text='熱蘭遮城').first.tap()
    p.locator('#cGo').wait_for()
    p.wait_for_timeout(600)
    session=p.context.new_cdp_session(p)
    def touch(kind,points):
        session.send("Input.dispatchTouchEvent",dict(type=kind,touchPoints=[
            dict(x=x,y=y,id=i) for i,(x,y) in enumerate(points)]))
    def snap():
        return p.screenshot(clip=dict(x=110,y=200,width=150,height=170),scale="css")
    old=snap()
    touch("touchStart",[(130,260)])
    touch("touchMove",[(237,290)])
    touch("touchEnd",[])
    p.wait_for_timeout(430)
    moved=snap()
    assert moved!=old
    touch("touchStart",[(138,285),(244,285)])
    touch("touchMove",[(80,285),(299,285)])
    touch("touchEnd",[])
    p.wait_for_timeout(460)
    assert snap()!=moved
    p.set_viewport_size(dict(width=844,height=390))
    if p.is_visible('.tour .btn[data-t="end"]'):
        p.locator('.tour .btn[data-t="end"]').tap()
    p.locator("#cGo").tap()
    p.locator(".opt").first.tap()
    assert p.locator(".opt.is-right").count()==1
    p.locator("#closeBtn").tap()
    p.locator("#backBtn").tap()
    if not p.is_visible('#examBtn'):
        p.locator('#hudMin').tap()
    p.locator('#examBtn').tap()
    p.locator('#exGo').tap()
    p.locator(".opt").first.tap()
    assert p.locator("#qtimer").count()==1 and p.locator(".opt.is-right").count()==1
    p.close()
    assert not ERRORS,ERRORS
    print('PASS',flush=True)

def shoot(browser,directory):
    for name,html in [('before',OLD),('after',NEW)]:
        p=page(browser,html,(900,620),mobile=False)
        target=directory/name
        target.mkdir(parents=True,exist_ok=True)
        for key in p.evaluate('Object.keys(qa.LM_INFO)'):
            data=p.evaluate("key=>qa.shot(key)",key)
            (target/(key+'.png')).write_bytes(base64.b64decode(data.split(',')[1]))
        p.close()
    assert not ERRORS,ERRORS

if __name__=="__main__":
    with tempfile.TemporaryDirectory() as tmp,sync_playwright() as pw:
        site=Path(tmp)
        (site/'three.min.js').write_bytes(THREE.read_bytes())
        for name in ['favicon.png','manifest.webmanifest','icon-192.png','icon-512.png','apple-touch-icon.png']:
            (site/name).write_bytes((ROOT/name).read_bytes())
        handler=functools.partial(http.server.SimpleHTTPRequestHandler,directory=tmp)
        with http.server.ThreadingHTTPServer(("127.0.0.1",0),handler) as server:
            threading.Thread(target=server.serve_forever,daemon=True).start()
            browser=pw.chromium.launch(executable_path=os.getenv('CHROME_BIN'),
                       args=['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'])
            if len(sys.argv)>1: shoot(browser,Path(sys.argv[1]))
            else: verify(browser)
            browser.close()
