"""Grafik ayarındaki sayı kutuları (ileri hoyrat bulgusu, 1 Ocak 2027): eşiğe 0.5 yazınca nokta silinip 5 oluyordu. Tema öbür sekmede de değişir.
Çalıştırma: python3 tests/grafik_sayi_test.py · Playwright Chromium ister."""
import functools, http.server, os, sys, threading
from playwright.sync_api import sync_playwright

DOCS = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'docs')


class Sessiz(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def main():
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Sessiz, directory=DOCS))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    adres, sorun, hatalar = f'http://127.0.0.1:{srv.server_address[1]}/', [], []

    def bekle(ad, gelen, beklenen):
        if gelen != beklenen: sorun.append(f'{ad}: {gelen!r}, beklenen {beklenen!r}')

    with sync_playwright() as p:
        t = p.chromium.launch(args=['--no-proxy-server', '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1, EXCLUDE localhost'])
        c = t.new_context(viewport={'width': 1366, 'height': 860}, service_workers='block'); c.set_default_timeout(60000)

        def ac(h): s = c.new_page(); s.on('pageerror', lambda e: hatalar.append(str(e))); s.goto(adres + h, wait_until='domcontentloaded'); s.wait_for_selector('#theme-select', state='attached'); s.wait_for_timeout(800); return s
        s = ac('#gorsel'); s.wait_for_selector('label:has-text("Renk eşiği")')
        for etiket in ('Renk eşiği', 'Hedef çizgisi', 'Değer ekseni en az'):
            # Yazılan → kutuda kalan değer (Türkçe yazım); hücreye yazılan sayıyla aynı okuma
            for yazilan, kalan in (('0.5', '0,5'), ('0,5', '0,5'), ('0.125', '0,125'), ('1.250', '1250'), ('1.250,5', '1250,5'), ('12.5', '12,5'), ('-3', '-3'), ('500', '500'), ('', '')):
                k = s.get_by_label(etiket, exact=True); k.fill(yazilan); k.press('Tab'); s.wait_for_timeout(120); bekle(f'{etiket} {yazilan!r}', s.get_by_label(etiket, exact=True).input_value(), kalan)
        k = s.get_by_label('Renk eşiği', exact=True); k.fill('beş yüz'); k.press('Tab'); s.wait_for_timeout(200)
        bekle('okunamayan değer söylenir', 'sayı olarak okunamadı' in s.inner_text('body'), True); bekle('okunamayan değer alınmaz', s.get_by_label('Renk eşiği', exact=True).input_value(), '')
        # İki sekme: tema öbür sekmede de değişir, orada ders açılınca geri dönmez
        s.select_option('#theme-select', 'light'); b = ac('#dersler'); s.select_option('#theme-select', 'dark'); s.wait_for_timeout(300)
        bekle('öbür sekmenin teması', (b.evaluate('document.documentElement.dataset.theme'), b.input_value('#theme-select')), ('dark', 'dark'))
        b.evaluate("() => { location.hash = '#ders/m1-d1'; }"); b.wait_for_timeout(600); s.reload(); s.wait_for_selector('#theme-select', state='attached'); s.wait_for_timeout(600); bekle('yenilenen sekmenin teması', s.input_value('#theme-select'), 'dark')
        t.close()
    srv.shutdown()
    if hatalar: sorun.append('sayfa hatası: ' + hatalar[0][:200])
    print('GRAFİK SAYI KUTULARI VE TEMA: ' + ('KIRMIZI\n- ' + '\n- '.join(sorun) if sorun else 'TEMİZ')); sys.exit(1 if sorun else 0)


if __name__ == '__main__':
    main()
