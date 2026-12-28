"""Metin olarak yazılmış sayı notu (28 Aralık 2026). Çalıştırma: python3 tests/metin_sayi_test.py [ekran görüntüsü klasörü] · Playwright Chromium ister.
Formül metin sayıya bakıyorsa formülün altında tek satır çıkar; "Sayıya çevir" sonucu yeniler, "Geri al" eski hâline döndürür.
Hesap kendiliğinden değişmez. Alıştırmada ve cevabı söyleyeceği örnekte (hatalı hücreyi bul) not çıkmaz."""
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
        t = p.chromium.launch()
        for cihaz, en, boy in (('telefon', 390, 844), ('masaustu', 1366, 860)):
            s = t.new_context(viewport={'width': en, 'height': boy}, has_touch=en < 500, service_workers='block').new_page(); s.on('pageerror', lambda e: hatalar.append(str(e)))

            def yaz(kok, hucre, formul):
                k = s.locator(kok).first; k.locator('.adkutu').fill(hucre); k.locator('.adkutu').press('Enter'); k.locator('.fx').fill(formul)
                k.locator('button:has-text("Yaz")').click(); s.wait_for_timeout(120)
            # Formül atölyesi: tek hücre, çevir, geri al
            s.goto(adres + '#atolye'); s.wait_for_selector('#at-sayfa'); s.select_option('#at-sayfa', 'Bayi'); K = '.izgara-kap'
            d = lambda r, c: s.locator(f'{K} td[data-r="{r}"][data-c="{c}"]').first.inner_text()
            not_ = lambda: s.locator(f'{K} .metinsayi').first
            yaz(K, 'F2', '=TOPLA(D3;1)')
            bekle(cihaz + ' hesap Excel gibi', d(2, 6), '1')
            bekle(cihaz + ' not', not_().locator('span').inner_text(), "D3'te metin olarak yazılmış sayı var; Excel bunu toplamaz.")
            if len(sys.argv) > 1: s.screenshot(path=f'{sys.argv[1]}/{cihaz}-not.png')
            not_().locator('button').click(); s.wait_for_timeout(120)
            bekle(cihaz + ' çevrilince', d(2, 6), '1251,5'); bekle(cihaz + ' ileti', not_().locator('span').inner_text(), 'D3 sayıya çevrildi.')
            if len(sys.argv) > 1: s.screenshot(path=f'{sys.argv[1]}/{cihaz}-cevrildi.png')
            bekle(cihaz + ' odak', s.evaluate('document.activeElement.textContent'), 'Geri al')
            not_().locator('button').click(); s.wait_for_timeout(120)
            bekle(cihaz + ' geri alınca', d(2, 6), '1'); bekle(cihaz + ' metin döndü', d(3, 4), '1.250,50')
            yaz(K, 'F2', '=TOPLA(D3:D13)'); bekle(cihaz + ' aralık notu', not_().locator('span').inner_text(), 'D3, D4, D7 ve 5 hücrede daha metin olarak yazılmış sayı var; Excel bunları toplamaz.')
            # Başka formüle geçince "Geri al" durur; notla birlikte iki satır görünür ve iki çevirme sırayla geri alınır
            yaz(K, 'F2', '=TOPLA(D3;1)'); not_().locator('button').click(); s.wait_for_timeout(120); yaz(K, 'F3', '=TOPLA(D4;1)')
            bekle(cihaz + ' iki satır', not_().locator('span').all_inner_texts(), ["D4'te metin olarak yazılmış sayı var; Excel bunu toplamaz.", 'D3 sayıya çevrildi.'])
            if len(sys.argv) > 1: s.screenshot(path=f'{sys.argv[1]}/{cihaz}-iki.png')
            not_().locator('button:has-text("çevir")').click(); s.wait_for_timeout(120); not_().locator('button').click(); s.wait_for_timeout(120)
            bekle(cihaz + ' önceki çevirme durur', not_().locator('span').all_inner_texts()[-1], 'D3 sayıya çevrildi.')
            not_().locator('button:has-text("Geri al")').click(); s.wait_for_timeout(120); bekle(cihaz + ' ikisi de döndü', (d(3, 4), d(2, 6), d(3, 6)), ('1.250,50', '1', '1'))
            # Metin formülden geliyorsa düğme yok, formül ezilmez
            yaz(K, 'G2', '=SOLDAN("120 TL";3)'); yaz(K, 'F2', '=TOPLA(G2;1)')
            bekle(cihaz + ' formül notu', not_().inner_text(), "G2'deki formül metin veriyor; Excel bunu toplamaz. Sayı olması için o formülü SAYIYAÇEVİR içine al."); bekle(cihaz + ' formül notunda düğme yok', not_().locator('button').count(), 0)
            if len(sys.argv) > 1: s.screenshot(path=f'{sys.argv[1]}/{cihaz}-formul.png')
            # Kod sütunu: söylenir, çevirme önerilmez
            yaz(K, 'F2', '=TOPLA(FİLTRE(D3:D4;D3:D4<>""))'); bekle(cihaz + ' süzgeç notu', not_().locator('span').inner_text(), "D3 ve D4'te metin olarak yazılmış sayı var; Excel bunları toplamaz.")
            yaz(K, 'F2', '=D3+1'); bekle(cihaz + ' işleçte not yok', not_().is_visible(), False)
            bekle(cihaz + ' yatay taşma', s.evaluate('document.documentElement.scrollWidth <= innerWidth'), True)
            # Müşteri no sütunu: söylenir, çevirme önerilmez
            s.select_option('#at-sayfa', 'Müşteri ham'); s.wait_for_timeout(150); yaz(K, 'H2', '=MAK(A2:A20)')
            bekle(cihaz + ' kod sütunu', (not_().inner_text().split('; ')[-1], not_().locator('button').count()), ('Excel bunları hesaba katmaz. Bu sütun kod ya da numara gibi duruyor: metin kalsın.', 0))
            if len(sys.argv) > 1: s.screenshot(path=f'{sys.argv[1]}/{cihaz}-kod.png')
            # Ders 9.1: canlı örnekte çıkar, aynı sayfadaki alıştırmada çıkmaz
            s.goto(adres + '#ders/m9-d1'); s.wait_for_selector('#b-ornek .fx'); yaz('#b-ornek', 'G3', '=TOPLA(D3:D13)')
            bekle(cihaz + ' örnekte not', s.locator('#b-ornek .metinsayi button').inner_text(), '8 hücreyi sayıya çevir')
            if len(sys.argv) > 1: s.locator('#b-ornek').screenshot(path=f'{sys.argv[1]}/{cihaz}-ders.png')
            yaz('#al-m9-d1-a1', 'G3', '=TOPLA(D3:D13)'); bekle(cihaz + ' alıştırmada not yok', s.locator('#al-m9-d1-a1 .metinsayi').is_visible(), False)
        # "Hatalı hücreyi bul" dersinin örneğinde E5 seçilince cevap (C5) söylenmez
        ders = s.evaluate("import('./icerik/dersler.js').then(m => m.DERSLER.find(d => d.alistirmalar.some(a => a.tur === 'hucreBul' && a.sayfa === 'Denetim')).id)")
        s.goto(adres + '#ders/' + ders); s.wait_for_selector('#b-ornek .fx'); s.locator('#b-ornek td[data-r="5"][data-c="5"]').click(); s.wait_for_timeout(150)
        bekle('cevabı söylemez', s.locator('#b-ornek .metinsayi').is_visible(), False)
        t.close()
    srv.shutdown()
    if hatalar: sorun.append('sayfa hatası: ' + hatalar[0][:200])
    if sorun: print('METİN SAYI TESTİ: KIRMIZI\n- ' + '\n- '.join(sorun)); sys.exit(1)
    print('METİN SAYI TESTİ: TEMİZ (telefon ve masaüstü: not, çevir, geri al, alıştırmada yok)')


if __name__ == '__main__': main()
