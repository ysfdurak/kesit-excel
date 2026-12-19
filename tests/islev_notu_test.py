"""Kullanıcı kararı (19 Aralık 2026): "Kullanılacak işlev" notu soru metninin hemen altında belirgin durur.
Çalıştırma: python3 tests/islev_notu_test.py  (Playwright Chromium ister)
Denetlenen (1280 ve 390 px):
- Not, soru başlığının (h3) hemen ardındaki öğedir.
- Soluk küçük yazı değil: ayrı arka plan ve sol çizgi, yazı en az 14 px, renk soluk (--muted) değil.
- İşlev adları ayrı ayrı vurgulu (code) ve not yatay taşmaz; sayfada yatay kaydırma ve 'undefined' yok."""
import functools, http.server, os, sys, threading
from playwright.sync_api import sync_playwright

KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/docs'
DERS = 'm1-d4'  # ilk alıştırması iki işlev ister: ROUND, AVERAGE


class Sessiz(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


OLC = """() => {
  const n = document.querySelector('.islev-notu');
  if (!n) { const eski = [...document.querySelectorAll('p')].find(p => p.textContent.startsWith('Kullanılacak işlev')); return { yok: true, sinif: eski && eski.className }; }
  const s = getComputedStyle(n), muted = getComputedStyle(document.documentElement).getPropertyValue('--muted').trim();
  const r = n.getBoundingClientRect(), ana = n.parentElement.getBoundingClientRect();
  const yaz = document.createElement('span'); yaz.style.color = muted; document.body.append(yaz); const mutedRgb = getComputedStyle(yaz).color; yaz.remove();
  return { onceki: n.previousElementSibling && n.previousElementSibling.tagName, boyut: parseFloat(s.fontSize), arka: s.backgroundColor,
    sol: parseFloat(s.borderLeftWidth), renk: s.color, mutedRgb, kod: [...n.querySelectorAll('code')].map(c => c.textContent),
    metin: n.textContent, tasma: r.right > ana.right + 1 || r.left < ana.left - 1,
    sayfaGen: document.documentElement.scrollWidth, pencere: innerWidth, undef: document.body.innerText.includes('undefined') };
}"""


def main():
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', int(os.environ.get('PORT', 0))), functools.partial(Sessiz, directory=KOK))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    adres = f'http://127.0.0.1:{srv.server_address[1]}/#ders/{DERS}'
    sorun, hatalar = [], []
    with sync_playwright() as p:
        tarayici = p.chromium.launch()
        for gen in (1280, 390):
            ctx = tarayici.new_context(service_workers='block', viewport={'width': gen, 'height': 900})
            s = ctx.new_page(); s.on('pageerror', lambda e: hatalar.append(str(e)))
            s.goto(adres); s.wait_for_selector('h3', timeout=60000); s.wait_for_timeout(500)
            o = s.evaluate(OLC)
            print(gen, o)
            if o.get('yok'):
                sorun.append(f'{gen} px: belirgin işlev notu (.islev-notu) yok; eski not sınıfı: {o.get("sinif")}')
            else:
                if o['onceki'] != 'H3': sorun.append(f'{gen} px: not soru metninin hemen altında değil (önceki öğe {o["onceki"]})')
                if o['boyut'] < 14: sorun.append(f'{gen} px: not yazısı küçük ({o["boyut"]} px)')
                if o['arka'] in ('rgba(0, 0, 0, 0)', 'transparent') or o['sol'] < 3: sorun.append(f'{gen} px: notun arka planı/sol çizgisi yok')
                if o['renk'] == o['mutedRgb']: sorun.append(f'{gen} px: not soluk renkte')
                if o['kod'] != ['YUVARLA', 'ORTALAMA']: sorun.append(f'{gen} px: işlev adları ayrı vurgulu değil: {o["kod"]}')
                if not o['metin'].startswith('Kullanılacak işlev'): sorun.append(f'{gen} px: not metni değişti: {o["metin"]}')
                if o['tasma']: sorun.append(f'{gen} px: not taşıyor')
            if o.get('sayfaGen', 0) > o.get('pencere', 1e9): sorun.append(f'{gen} px: sayfa yatay taşıyor')
            if o.get('undef'): sorun.append(f'{gen} px: sayfada undefined')
            if os.environ.get('GORSEL'):
                s.locator('.islev-notu').first.evaluate("e => e.scrollIntoView({block: 'center'})")
                s.screenshot(path=f'{os.environ["GORSEL"]}/soru-{gen}.png')
            ctx.close()
        tarayici.close()
    srv.shutdown()
    if hatalar: sorun.append('sayfa hatası: ' + hatalar[0][:200])
    if sorun:
        print('İŞLEV NOTU: KIRMIZI\n- ' + '\n- '.join(sorun)); sys.exit(1)
    print('İŞLEV NOTU: YEŞİL')


if __name__ == '__main__':
    main()
