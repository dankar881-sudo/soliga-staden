# Soliga Staden

Ett svenskt 3D-spel för mobil och dator. Utforska staden med en djurkompis, kör 40 fordon, ta jobb, tävla i cupen, dyk i havet och flyg till månen med Aurora.

| Adress | Innehåll |
| --- | --- |
| **<https://soliga-staden.dankar881.workers.dev>** | Hela spelet, med Spela ihop och Molnet |
| <https://dankar881-sudo.github.io/soliga-staden/> | Samma spel utan server, så Spela ihop och Molnet fungerar inte här |

Sparningar ligger på enheten och är knutna till adressen man spelar på.

## Så publiceras spelet

En push till `main` räcker.

- **Cloudflare** — GitHub Actions kör testerna, publicerar och kontrollerar att rätt version ligger ute (`.github/workflows/deploy.yml`). Det kräver hemligheten `CLOUDFLARE_API_TOKEN` under **Settings → Secrets and variables → Actions**. Skapa nyckeln på Cloudflare med mallen **Edit Cloudflare Workers**.
- **GitHub Pages** — publicerar filerna i repots rot av sig själv.

## Ny version

1. Ändra versionen på fyra ställen: `index.html` (sidans titel och `updateMark131`), `sw.js`, `uppdatera.html` och `package.json`.
2. Kör `npm test`. Testet säger till om något ställe är glömt.
3. Pusha till `main`.

Den som redan har spelet får frågan i spelet: **Meny → Paus & hjälp → Uppdatera och starta om**. Om spelet inte startar finns en reservsida på `/uppdatera`, som hämtar den senaste versionen utan att röra sparningarna.

## Filerna

| Fil | Uppgift |
| --- | --- |
| `index.html` | Hela spelet: grafik, ljud, värld och menyer |
| `installation.js` | Installationsknappen, offlinekopian och uppdateringar |
| `sw.js` | Sparar spelet på enheten så att det går att spela utan internet |
| `uppdatera.html` | Reservsidan för uppdatering |
| `server/worker.mjs` | Servern på Cloudflare: rum för Spela ihop och krypterad molnsparning |
| `wrangler.jsonc` | Kopplar servern till databasen `soliga-staden` och rummen |
| `tools/`, `test/` | Bygge, kontroll av den publicerade versionen och tester |

Listan med passagerarplatser finns både i spelet (`seats14`) och i servern (`seats`). Ordningen på fordonen får inte ändras utan att båda ändras.

## Installera och spela offline

Öppna spelets adress med internet första gången och vänta tills startsidan visar **Redo för offlinespel**.

- **Android** — öppna sidan i Chrome och tryck på **Installera spelet**.
- **iPhone och iPad** — öppna sidan i Safari, välj **Dela → Lägg till på hemskärmen**.
- **Dator** — använd installationsknappen i spelet eller ikonen i adressfältet i Chrome eller Edge.

## Medverkande

- Människorna och deras inspelade rörelser från [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox), MIT-licens i [ROCKETBOX-LICENSE.txt](ROCKETBOX-LICENSE.txt). Figurerna har förenklats och packats för spelet.
- Djur, träd, gräs och bark är gjorda för spelet.
- 1959 Cadillac Eldorado Biarritz Convertible av [OUTPISTON](https://sketchfab.com/3d-models/1959-cadillac-eldorado-biarritz-convertible-49d115809f8649de9fcd06d8d88d4c21), [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/).
- 1970 Buick GSX av [OUTPISTON](https://sketchfab.com/3d-models/1970-buick-gsx-121bbfc2b4ef4c72a52f4c664765e69c), [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/).
- 2000 Ford Mustang SVT Cobra R av [Ddiaz Design](https://sketchfab.com/3d-models/2000-ford-mustang-svt-cobra-r-b47749527ffe47ef987bb0f50561afb7), [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/).
- Lamborghini Aventador Roadster av [vecarz](https://sketchfab.com/3d-models/lamborghini-aventador-roadster-wwwvecarzcom-f2d7da886a6840b6a1e9ccc6e09675f4), [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/).
- Su-27SM Flanker av [Jeyhun1985](https://sketchfab.com/3d-models/su-27sm-flanker-with-r-77-3bf06ca3ca4e4028a19d25cc35488f74), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Robotarna är borttagna och landningsstället är gjort för spelet.
- De fem modellerna ovan är förenklade, har fått inbakad skuggning, nya material och (bilarna) svenska skyltar. De bearbetade bilmodellerna från OUTPISTON och Ddiaz Design delas under samma licens, CC BY-NC-SA 4.0. NC betyder att spelet inte får användas kommersiellt så länge de modellerna är med.
- Ferrari 458 Italia av [vicent091036](https://sketchfab.com/models/57bf6cc56931426e87494f554df1dab6), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Modellen har förenklats och fått animerade hjul och anpassade material.
- Miljöfotografier och ytmaterial från [Poly Haven](https://polyhaven.com/), CC0.
- Jordtextur från [Solar System Scope](https://www.solarsystemscope.com/textures/), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Bilden har förminskats och komprimerats.
- 3D-motor från Three.js. MIT-licensen finns i [THREE-LICENSE.txt](THREE-LICENSE.txt).
