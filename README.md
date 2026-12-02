# Soliga Staden

Ett svenskt 3D-spel för mobil och dator. Utforska staden, provkör 37 fordon eller starta vid rymdhamnen och flyg med Aurora. Projektet kan publiceras direkt på GitHub Pages.

## Publicera på GitHub

1. Packa upp ZIP-filen på din mobil eller dator.
2. Skapa ett publikt GitHub-repo, exempelvis `soliga-staden`.
3. Välj **Add file → Upload files**. I ett tomt repo kan du välja **uploading an existing file**. Markera alla uppackade filer och välj **Commit changes**. Du ska kunna se `index.html`, `sw.js` och `app.webmanifest` direkt i repots fillista.
4. Öppna **Settings → Pages**. Under **Build and deployment**, välj **Deploy from a branch**, grenen **main** och mappen **/(root)**. Klicka på **Save**.
5. När publiceringen är klar, öppna **Visit site** från samma sida. För repoexemplet får adressen formen `https://DITT-ANVÄNDARNAMN.github.io/soliga-staden/`.

[GitHubs guide till publicering från en gren](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## Installera och spela offline

Öppna spelets publicerade adress med internetanslutning första gången och vänta tills startsidan visar **Redo för offlinespel**.

- **Android** — öppna sidan i Chrome och tryck på **Installera spelet**. Du kan också välja **⋮ → Installera och skapa genväg → Installera** i Chrome.
- **iPhone och iPad** — öppna sidan i Safari, välj **Dela → Lägg till på hemskärmen** och bekräfta.
- **Dator** — i Chrome eller Edge kan du använda installationsknappen i spelet eller installationsikonen i adressfältet.

Starta sedan **Soliga Staden** från appikonen. Hela spelvärlden och fordonsparken sparas lokalt för offlinespel. Spelaren behöver en webbläsare med WebGL.

## Uppdatera en publicerad version

Byt ut de ändrade filerna i samma repo. Räkna också upp versionsnumret i raden `const cacheName = prefix + '…';` i `sw.js` (till exempel från `'2'` till `'3'`) och spara ändringarna tillsammans. Då hämtar spelet nästa version när spelaren är online. En öppen spelomgång kan avslutas i lugn och ro. Stäng alla öppna fönster med spelet och öppna det igen för att börja använda den nya versionen.

## Medverkande

- Ferrari 458 Italia av [vicent091036](https://sketchfab.com/models/57bf6cc56931426e87494f554df1dab6), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Modellen har förenklats och fått animerade hjul och anpassade material.
- Miljöfotografier och ytmaterial från [Poly Haven](https://polyhaven.com/), CC0.
- Jordtextur från [Solar System Scope](https://www.solarsystemscope.com/textures/), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Bilden har förminskats och komprimerats.
- 3D-motor från Three.js. MIT-licensen finns i [THREE-LICENSE.txt](THREE-LICENSE.txt).
