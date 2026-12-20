# Why Make this?

A friend of mine asked me way back to make a roman numeral clock that he could run on his desktop without being served anywhere. This ended up being a single index.html file that lived on his pc that he could just click and open. This was probably made in the early 2000s. After recently finding that file, this is a more modern, feature rich, and colorful version of that simple file. 

See [romanclock](https://her0zer0.github.io/romanclock/) 

## What it is

### Horologium Romanum

A Roman numeral clock. Static site, no build step, no dependencies.

- **Modern hours**: the time as Roman numerals (zero shown as N, for *nulla*).
- **Roman hours**: daylight and night each split into 12 hours that change length with the seasons, with a sun/moon arc.
- **Roman date**: Kalends, Nones and Ides, Latin day names, and the year *ab urbe condita*.
- **Learn as you go**: tap any numeral to see what it means, or open the `?` panel for the full guide.
- **Themes**: Marble, Pompeii and Night, or Auto, which follows the sun.
- **Installable PWA**: works offline once opened.

### Run it locally

Open `index.html` in a browser. To test the PWA/offline parts, serve the folder over http:

```
python3 -m http.server 8000      # then visit http://localhost:8000
```

### Layout

```
index.html        page and help panel
style.css         themes and layout
js/numerals.js    number <-> Roman numeral
js/calendar.js    Kalends/Nones/Ides, Latin names, A.U.C. year
js/hours.js       sunrise/sunset and Roman hours
js/app.js         UI, settings, geolocation, themes
sw.js             offline cache
manifest.json     PWA manifest
fonts/            Cinzel (SIL Open Font License)
icons/            app icons
```

Location is only used on your device to compute sunrise and sunset. It is rounded to about 1 km, stored in the browser, and never sent anywhere.

### Updating after you change files

The service worker serves cached files instantly and refreshes them in the background, so changes show up on the *next* launch. To force every installed copy to re-download everything, change `CACHE = 'horologium-v1'` in `sw.js` to `v2`, `v3`, and so on.

## PWA Install 

- Chrome / Edge: open the site, then use the **Install** button in the settings menu (or the install icon in the address bar).
- iPhone / iPad: Safari, Share, **Add to Home Screen**.

###

##
