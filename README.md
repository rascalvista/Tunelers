# Tunnelers

## Tunnelers Online 1.2.1

Klasika a Deathmatch podporují 2 až 8 hráčů. Samostatná nabídka Battle Royale umožňuje 2 až 16 hráčů, od 9 hráčů jde o experimentální režim. Vyber velikost mapy, délku stahování a počet členů týmu. Týmy se tvoří podle pořadí v místnosti. Volné pozice může hostitel doplnit boty.

Každý tank má vlastní základnu. Po 20 sekundách se začne zóna stahovat, skončí na průměru 360 jednotek. Mimo kruh ubývá pancíř. Tři čtvrtiny počátečních beden skrývají štít a čtvrtina minu. Zóna se přehrává i na mapě po zápase.

## Battle Royale

V hlavní nabídce vyber **Battle Royale**. Hraj s boty, založ místnost nebo se připoj kódem od spoluhráče. Pro týmovou hru vyber dvojice, čtveřice nebo 8 proti 8. Zápas má jediné kolo. Můžeš zapnout i Černočernou tmu.

Každý začíná s kanónem bez omezení munice. Základny neopravují a tanky nespotřebovávají energii. Každý ze tří štítů pohltí jeden zásah. Mimo bezpečný kruh ubývá 20 bodů pancíře za sekundu i se štíty.

## Telefon

- Na iPhonu otevři hru v Safari, vyber **Sdílet → Přidat na plochu** a ponech zapnuté **Otevřít jako webovou aplikaci**, pokud se tato volba zobrazí. Hru pouštěj z nové ikony. Lišty prohlížeče zmizí.
- Na telefonu s podporou celé obrazovky se hra při startu pokusí skrýt ovládací prvky prohlížeče. Přepnout zobrazení můžeš i tlačítkem vpravo nahoře.
- Vlevo táhni prstem pro pohyb, vpravo podrž prst pro střelbu. Na počítači použij šipky nebo WASD a mezerník.

## Online hra

Všichni otevřete tuto verzi hry. Zakladatel zvolí počet hráčů a pošle ostatním šestimístný kód. Volná místa může doplnit boty.

GitHub Pages hostuje statické soubory. Při online hře zprostředkuje navázání spojení veřejný PeerServer služby PeerJS. Hru simuluje zakladatel, ostatní hráči se připojují přes WebRTC. Hráči si mohou navzájem zpřístupnit síťové adresy. Pokud síť přímé spojení blokuje, zkuste stejnou Wi-Fi. Tato verze nemá vlastní záložní přenosový server. Hra s boty se k párovací službě nepřipojuje.

Součástí je [PeerJS 1.5.5](https://github.com/peers/peerjs) pod [licencí MIT](game/peerjs.LICENSE).

Hudbu v menu spustíš klepnutím na notu. Písmo Jersey 10 je součástí hry pod [licencí SIL OFL](game/fonts/OFL.txt).
