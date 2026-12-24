"""Tarayıcı ön test denetimleri (ön test 18 Aralık 2026). Çalıştırma: python3 tests/tarayici_on_test.py
Playwright Chromium ister.
1) İki sekme: bir sekmenin kaydı öbüründe çözülen alıştırmayı silmemeli (eskiden son yazan kazanıyordu).
2) Yedekten geri yükleme: eskiden yedek bu cihazdaki ilerlemenin yerine geçiyordu (yeni ilerleme siliniyordu) ve "e"
   kimlikli 125 ek alıştırma yedekten düşüyordu. Artık birleştirir, hiçbir şey silinmez."""
import functools, http.server, json, os, sys, tempfile, threading
from playwright.sync_api import sync_playwright

KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/docs'
ANAHTAR = 'kesit-excel-v1'


class Sessiz(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def main():
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Sessiz, directory=KOK))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    adres = f'http://127.0.0.1:{srv.server_address[1]}/'
    hatalar, sorun = [], []
    with sync_playwright() as p:
        tarayici = p.chromium.launch()
        ctx = tarayici.new_context(service_workers='block')
        b = ctx.new_page(); b.on('pageerror', lambda e: hatalar.append(str(e)))
        b.goto(adres + '#ders/m2-d6'); b.wait_for_selector('#iz2-fx', timeout=60000)
        a = ctx.new_page(); a.on('pageerror', lambda e: hatalar.append(str(e)))
        a.goto(adres); a.wait_for_timeout(1500)
        a.evaluate("""(k) => { const o = JSON.parse(localStorage.getItem(k) || 'null') || {surum: 1, dersler: {}, rol: null, tema: null, seviye: null, son: null};
          o.dersler['m9-d1'] = {a: {e1: 111}, t: null}; localStorage.setItem(k, JSON.stringify(o)); }""", ANAHTAR)
        b.wait_for_timeout(500)
        # B sekmesi (A'nın yazdığını okumamış) m2-d6 / a1'i çözer: alıştırma tamam kaydı yazar
        b.fill('#iz2-fx', '=BÜYÜK(I2:I241;2)'); b.locator('#iz2-fx').press('Enter'); b.wait_for_timeout(300)
        b.evaluate("() => { const fx = document.querySelector('#iz2-fx'); let e = fx; for (let i = 0; i < 8 && e; i++) { const btn = [...e.querySelectorAll('button')].find(x => /Kontrol et/.test(x.innerText)); if (btn) { btn.click(); return; } e = e.parentElement; } }")
        b.wait_for_timeout(800)
        son = json.loads(a.evaluate('(k) => localStorage.getItem(k)', ANAHTAR) or '{}')
        d = son.get('dersler') or {}
        if 'e1' not in ((d.get('m9-d1') or {}).get('a') or {}):
            sorun.append("iki sekme: A sekmesinde çözülen m9-d1/e1 silindi")
        if not ((d.get('m2-d6') or {}).get('a') or {}):
            sorun.append('iki sekme: B sekmesinin kendi çözümü kaydedilmedi (test B tarafında kayıt tetikleyemedi)')
        # Yedekten geri yükleme birleştirmeli
        c = ctx.new_page(); c.on('pageerror', lambda e: hatalar.append(str(e)))
        c.goto(adres + '#ilerleme'); c.wait_for_selector('#yedek-dosya', state='attached')
        yedek = {'uygulama': 'Kesit Excel', 'tarih': '2026-12-01', 'surum': 1, 'dersler': {'m14-d1': {'a': {'e1': 5, 'a1': 6}, 't': None}}, 'rol': None, 'tema': None, 'dolgu': 'x' * 300000}  # 200 KB sınırı uygulamanın kendi yazdığı büyük yedeği reddediyordu
        with tempfile.NamedTemporaryFile('w', suffix='.json', delete=False) as f:
            json.dump(yedek, f)
        c.set_input_files('#yedek-dosya', f.name); c.wait_for_timeout(1000); os.unlink(f.name)
        son = json.loads(c.evaluate('(k) => localStorage.getItem(k)', ANAHTAR) or '{}')
        d = son.get('dersler') or {}
        if 'm2-d6' not in d or 'm9-d1' not in d:
            sorun.append('yedek: geri yükleme bu cihazdaki ilerlemeyi sildi (' + ', '.join(sorted(d)) + ')')
        if 'e1' not in ((d.get('m14-d1') or {}).get('a') or {}):
            sorun.append("yedek: 'e' kimlikli ek alıştırma (m14-d1/e1) yedekten düştü")
        # Seviye testi sonucu ve son ders yedekle yeni cihaza geçer; bu cihazda varsa cihazdaki kalır (KEX-04)
        y = tarayici.new_context(service_workers='block').new_page(); y.on('pageerror', lambda e: hatalar.append(str(e)))
        y.goto(adres + '#ilerleme'); y.wait_for_selector('#yedek-dosya', state='attached')
        for gelen, beklenen in (({'seviye': 'm5', 'son': 'm2-d6'}, ('m5', 'm2-d6')), ({'seviye': 'm9', 'son': 'm1-d1'}, ('m5', 'm2-d6'))):
            with tempfile.NamedTemporaryFile('w', suffix='.json', delete=False) as f:
                json.dump({**yedek, **gelen}, f)
            y.set_input_files('#yedek-dosya', f.name); y.wait_for_timeout(600); os.unlink(f.name)
            son = json.loads(y.evaluate('(k) => localStorage.getItem(k)', ANAHTAR) or '{}')
            if (son.get('seviye'), son.get('son')) != beklenen:
                sorun.append(f"yedek: seviye/son ders {beklenen} olmalıydı, {(son.get('seviye'), son.get('son'))}")
        y.goto(adres + '?x=1'); y.wait_for_timeout(800)
        if 'önerilen modül' not in y.inner_text('main') or '–' in y.inner_text('main').split('önerilen modül')[0][-12:]:
            sorun.append('yedek: yeni cihazda ana sayfada önerilen modül görünmüyor')
        # Dolu depo (denetim, 23 Aralık 2026): kaydedilemeyen ilerleme sessiz kalmaz; dolgu 1 bayta kadar doldurur
        dol = """()=>{localStorage.removeItem('dolgu');let s='',n=1<<20;while(n>=1){try{localStorage.setItem('dolgu',s+'x'.repeat(n));s+='x'.repeat(n)}catch{n>>=1}}}"""
        z = tarayici.new_context(service_workers='block').new_page(); z.on('pageerror', lambda e: hatalar.append(str(e)))
        z.goto(adres + '#ilerleme'); z.wait_for_selector('#yedek-dosya', state='attached'); z.evaluate(dol)
        buyuk = {**yedek, 'dersler': {f'm1-d{i}': {'a': {'a1': 1, 'a2': 1, 'a3': 1}, 't': 5} for i in range(1, 9)}}
        with tempfile.NamedTemporaryFile('w', suffix='.json', delete=False) as f:
            json.dump(buyuk, f)
        z.set_input_files('#yedek-dosya', f.name); z.wait_for_timeout(600); os.unlink(f.name)
        ileti = z.evaluate("document.querySelector('#toast')?.innerText || ''")
        if 'geri yüklendi' in ileti or 'kaydedilemedi' not in ileti:
            sorun.append('dolu depo: yedek kaydedilemedi ama söylenmedi: ' + ileti[:80])
        # Depo baştan kapalı: uyarı, sayfa açılır açılmaz görünür
        kapali = tarayici.new_context(service_workers='block'); kapali.add_init_script("Storage.prototype.setItem=function(){throw new DOMException('x','QuotaExceededError')}")
        z = kapali.new_page(); z.goto(adres + '#ders/m2-d6'); z.wait_for_timeout(1200)
        if 'kaydedilemedi' not in z.evaluate("document.querySelector('#toast')?.innerText || ''"):
            sorun.append('kapalı depo: açılışta uyarı yok')
        # Telefonda üst çubuk hangi uygulamada olunduğunu söyler (KGH-03); masaüstünde yan menüdeki ad yeter
        m = tarayici.new_context(service_workers='block', viewport={'width': 390, 'height': 800}).new_page()
        m.goto(adres + '#dersler'); m.wait_for_timeout(800)
        ad = m.evaluate("(()=>{const e=document.querySelector('header .ust-marka');if(!e)return '';const r=e.getBoundingClientRect();return r.width>0&&r.right<=innerWidth&&r.height>=44?e.innerText.trim():''})()")
        if ad != 'Excel': sorun.append(f'telefonda üst çubukta uygulama adı yok: {ad!r}')
        m.set_viewport_size({'width': 1280, 'height': 800})
        if m.is_visible('header .ust-marka'): sorun.append('masaüstünde üst çubukta ad iki kez görünüyor')
        # Tekrar (KEX-05): eski kayıtla açılır, bugün bekleyen sorulur, yanlış yarına döner, ders ilerlemesi değişmez
        eski = json.load(open(os.path.dirname(KOK) + '/tests/veri/eski-kayit.json', encoding='utf-8'))['kayit']
        kc = tarayici.new_context(service_workers='block'); kc.add_init_script("(()=>{const s=navigator.storage;if(s)s.persist=()=>{window.__kalici=(window.__kalici||0)+1;return Promise.resolve(true)};if(s)s.persisted=()=>Promise.resolve(false)})()")
        k = kc.new_page(); k.on('pageerror', lambda e: hatalar.append(str(e)))
        k.goto(adres + 'favicon.svg'); k.evaluate("([k, r]) => { r.tekrar = {'m2-d6/a1': {b: 0, d: '2026-01-01'}}; localStorage.setItem(k, JSON.stringify(r)); localStorage.setItem('kesit.yedek.excel', JSON.stringify({ilk: Date.now() - 31 * 864e5})); }", [ANAHTAR, eski])
        k.goto(adres + '#tekrar'); k.wait_for_timeout(1200)
        if 'yedeği yok' not in (k.inner_text('#kesit-yedek') if k.locator('#kesit-yedek').count() else ''): sorun.append('30 gündür yedek alınmadı, hatırlatma yok')
        k.click('text=Tekrara başla'); k.wait_for_timeout(700); fx = k.locator('.alistirma .fxcubuk input').last
        oku = lambda: json.loads(k.evaluate('(a) => localStorage.getItem(a)', ANAHTAR))
        k.click('text=Kontrol et'); k.wait_for_timeout(400)
        if oku()['tekrar']['m2-d6/a1']['d'] != '2026-01-01': sorun.append('tekrar: boş cevap yanlış sayıldı')
        fx.fill('=BÜYÜK(I2:I241;3)'); fx.press('Enter'); k.click('text=Kontrol et'); k.wait_for_timeout(1500)
        r = oku()['tekrar']['m2-d6/a1']
        if r['b'] != 0 or r['d'] <= '2026-01-01' or 'yarın' not in k.inner_text('.tekrar-sonuc'): sorun.append(f'tekrar: yanlış cevap yarına dönmedi: {r}')
        fx.fill('=BÜYÜK(I2:I241;2)'); fx.press('Enter'); k.click('text=Kontrol et'); k.wait_for_timeout(1500); y = oku()
        if y['tekrar']['m2-d6/a1']['b'] != 0: sorun.append('tekrar: yanlıştan sonra doğru yapınca aralık uzadı')
        if y['dersler'] != eski['dersler'] or y['taslak'] != eski['taslak']: sorun.append('tekrar: ders ilerlemesi ya da taslak değişti')
        if k.evaluate('window.__kalici') != 1: sorun.append(f"kalıcı saklama bir kez istenmeliydi: {k.evaluate('window.__kalici')}")
        with k.expect_download() as inen: k.click('#kesit-yedek >> text=Yedeği indir')
        if json.load(open(inen.value.path(), encoding='utf-8'))['dersler'] != eski['dersler']: sorun.append('hatırlatmadan indirilen yedek eksik')
        k.reload(); k.wait_for_timeout(800)
        if k.locator('#kesit-yedek').count(): sorun.append('yedek alındıktan sonra hatırlatma sürüyor')
        tarayici.close()
    srv.shutdown()
    if hatalar: sorun.append('sayfa hatası: ' + hatalar[0][:200])
    if sorun:
        print('TARAYICI ÖN TEST: KIRMIZI\n- ' + '\n- '.join(sorun)); sys.exit(1)
    print('TARAYICI ÖN TEST: TEMİZ (iki sekme ve yedekten geri yükleme ilerlemeyi koruyor)')


if __name__ == '__main__':
    main()
