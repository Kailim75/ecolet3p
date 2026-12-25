"""Recette sans réseau externe. Les pages, dates et réponses sont toutes locales."""
import sys
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
from fixtures import data, catalog_rows, set_time

ROOT = Path('dist').resolve()
HOST = 'https://ecolet3p.fr'
PROFILES = [('webkit','iPhone 13'), ('chromium','Pixel 5'), ('webkit',None), ('firefox',None)]

def run(pw, engine, device):
    browser = getattr(pw,engine).launch()
    config = dict(pw.devices[device]) if device else {'viewport':{'width':1366,'height':768}}
    config.pop('default_browser_type',None)
    ctx = browser.new_context(**config, locale='fr-FR',timezone_id='Europe/Paris',
                              service_workers='block',reduced_motion='reduce')
    state = dict(rows=data('vtc','night','fco','taxi'),reads=[],validations=[],mode='active')
    posts,errors = [],[]
    def intercept(route):
        req=route.request
        u=urlparse(req.url)
        path=(ROOT/u.path.strip('/')).resolve()
        if path.is_dir(): path=path/'index.html'
        if u.hostname=='ecolet3p.fr' and req.method=='GET' and path.is_relative_to(ROOT) and path.is_file():
            return route.fulfill(path=path)
        if u.hostname=='planning.example.invalid':
            hdr={'Access-Control-Allow-Origin':HOST,'Access-Control-Allow-Methods':'GET,POST,OPTIONS',
                 'Access-Control-Allow-Headers':req.headers.get('access-control-request-headers','*')}
            if req.method=='OPTIONS':return route.fulfill(status=204,body='',headers=hdr)
            if u.path.endswith('/formation_sessions'):
                status,rows=catalog_rows(u,state)
                return route.fulfill(status=status,json=rows,headers=hdr)
            if req.method=='POST':posts.append(u.path)
            return route.fulfill(status=200,json=[],headers=hdr)
        return route.abort()
    ctx.route('**/*',intercept)
    p=ctx.new_page()
    p.set_default_timeout(10000)
    p.on('pageerror',lambda e:errors.append(str(e)[:160]))
    set_time(p)
    def visit(path):
        p.goto(HOST+path,wait_until='load')
        p.wait_for_timeout(580)
        assert p.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
    def dialog():
        p.locator('main').get_by_text('Demander une place',exact=True).first.click()
        d=p.locator('[role="dialog"]').first
        d.wait_for()
        return d
    label=engine+' '+(device or '1366x768')
    def ok(t):print('PARCOURS OK',label,t,flush=True)
    try:
        visit('/formations/vtc')
        bar=p.locator('[data-renew-consent]')
        bar.wait_for()
        p.wait_for_timeout(410)
        cta=p.locator('main').get_by_text('Demander une place',exact=True).first
        cta.scroll_into_view_if_needed()
        cta.evaluate("e=>e.scrollIntoView({block:'center',behavior:'instant'})")
        p.wait_for_timeout(250)
        assert cta.evaluate("e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}")
        bar.get_by_text('Tout refuser',exact=True).click()
        bar.wait_for(state='detached')
        ok('cookies et accès à la fiche')
        visit('/formations')
        card=p.locator('[data-offer="initiale-vtc-soiree"]')
        card.locator('.cat-program').click()
        p.wait_for_url('**/formations/vtc?*')
        d=dialog()
        assert d.locator('input:visible').count()==7 and '18' in d.inner_text()
        ok('VTC soirée et sept champs')
        visit('/formations/taxi/92')
        p.locator('main a[href*="departement=92"]:visible').first.click()
        p.wait_for_url('**/formations/taxi?*')
        d=dialog()
        select=d.locator('select').first
        assert select.input_value()=='92'
        select.select_option('75')
        assert select.input_value()=='75'
        ok('département de préparation')
        visit('/formations/continue-taxi')
        d=dialog()
        assert d.locator('input:visible').count()==8
        card_number=d.locator('[name="cardNumber"]')
        p.wait_for_timeout(420)
        card_number.scroll_into_view_if_needed()
        card_number.click()
        if device:
            viewport=p.viewport_size
            p.set_viewport_size(dict(width=viewport['width'],height=420))
        p.wait_for_function("() => !window.visualViewport || Math.abs(window.visualViewport.height - innerHeight) < 3",timeout=4500)
        p.wait_for_timeout(240)
        card_number.fill('075AB000123')
        card_number.evaluate("e=>e.scrollIntoView({block:'center',behavior:'instant'})")
        p.wait_for_timeout(320)
        rect=card_number.evaluate("e=>{const r=e.getBoundingClientRect();return [r.top,r.bottom,innerHeight,e===document.activeElement,document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===e]}")
        print('CHAMP',label,rect,flush=True)
        assert rect[0]>=0 and rect[1]<=rect[2]+1 and rect[3] and rect[4] and card_number.input_value()=='075AB000123'
        if device:p.set_viewport_size(viewport)
        ok('huit champs et saisie sur écran réduit')
        state['rows']=[]
        visit('/formations')
        card=p.locator('[data-offer="initiale-vtc-soiree"]')
        card.locator('summary').click()
        card.locator('[data-pay]').click()
        d=p.locator('[role="dialog"]').first
        assert '247,50' in d.inner_text() and d.locator('input').count()==0
        assert not posts and not errors,(posts,errors)
        ok('simulation sans saisie et sans envoi')
    except Exception:
        print("DIAGNOSTIC",label,p.url,len(state['reads']),errors,p.locator("main").inner_text()[:390],flush=True)
        raise
    finally:
        ctx.close()
        browser.close()

with sync_playwright() as pw:
    run(pw,*PROFILES[int(sys.argv[1])])
