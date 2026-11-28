# ListEase

One list, on one iPhone. Tap an item to tick it off, ticked items sink to the bottom,
and it works with no signal. Installs to the Home Screen.

The list never leaves the phone. The server hands out six static files and nothing else.

## Files

```
Caddyfile                  the whole server: HTTPS, static files, security headers
public/index.html          the page
public/app.js              the app: add, tick, delete, save to the phone
public/style.css           how it looks, light and dark
public/sw.js               keeps every file on the phone so it opens offline
public/manifest.json       name and icon for the Home Screen
public/icon-180.png        the icon
```

## Put it online

You need a server with ports 80 and 443 open and a domain pointing at it.

```sh
sudo apt install -y caddy              # or see caddyserver.com/docs/install
sudo git clone https://github.com/bjornjulian00/ListEase2.git /srv/listease
sudoedit /srv/listease/Caddyfile       # change list.example.com to your domain
sudo cp /srv/listease/Caddyfile /etc/caddy/Caddyfile
sudo systemctl reload caddy
```

Caddy fetches the certificate on the first visit and renews it by itself.
Then open the site in Safari on the phone and tap Share → *Add to Home Screen*.
Always open it from the Home Screen icon (see *Where the list lives* for why).

To check the headers: `curl -sI https://your.domain/`

## Changing the app

Edit the files, bump `VERSION` at the top of `public/sw.js`, then on the server
`cd /srv/listease && sudo git pull`. The phone notices `sw.js` changed, downloads the
files once, and shows the new version next time it opens. If you forget to bump
`VERSION`, the phone keeps the old files.

To try it on a computer: `caddy file-server --root public --listen :8080`, then open
http://localhost:8080 (service workers are allowed on localhost without HTTPS).

## Why it is built this way

**The list lives on the phone, in `localStorage`, not in a cookie.** Both stay on the
device, but a browser attaches every cookie to every request it sends to the site, so a
cookie would carry your whole list to the server each time the app checks for an
update. That is the opposite of a clean network footprint, and cookies are also capped at
about 4 KB. `localStorage` is only ever read by the page itself and never sent anywhere.
The list is plain json: `[{"text":"Milk","done":false}]`.

**No app server, just Caddy.** There used to be a Node server with a `/api/list`
endpoint storing the list on disk. With the data on the phone there is nothing for code
on the server to do, so it is gone. Caddy only reads files from `public/`, answers
anything but GET and HEAD with 405, and has no directory listings and no logs. Nothing on
the server is secret and nothing can be written, so there is very little to attack. That
is also why the password (basic auth) and fail2ban are gone: they protected the list,
and the list is no longer there. Anyone who finds the domain gets an empty list of their
own.

**Almost no network traffic.** On install, `sw.js` stores every file on the phone.
After that the app opens entirely from the phone; the only request it makes is iOS
checking whether `sw.js` changed, which is answered with a few hundred bytes. No fonts,
no analytics, no third-party anything.

**Strict security headers** (all in the `Caddyfile`, each one commented):

| Header | What it stops |
|---|---|
| `Content-Security-Policy` | Code, styles or images from anywhere but this site, inline scripts, `eval`, plugins, being framed, form posts |
| `Strict-Transport-Security` | Ever loading the site over plain http |
| `X-Content-Type-Options: nosniff` | Browsers guessing a file is something more dangerous than we said |
| `Referrer-Policy: no-referrer` | Telling other sites you came from here |
| `Cross-Origin-Opener/Resource-Policy` | Other sites opening this page in a window they control, or embedding its files |
| `Permissions-Policy` | Camera, microphone, location and the like |

The CSP is why the styles and script are separate files: inline ones would be blocked.

**Text is always text.** Items are put on screen with `textContent`, never
`innerHTML`, so typing `<script>` into the list just shows those characters. The CSP
would block it anyway.

## Where the list lives, and how not to lose it

- Safari keeps a Home Screen app's storage separate from Safari's own. A list made in a
  Safari tab will not appear in the Home Screen app, and vice versa. Use the icon.
- Safari can clear storage for sites you have not visited in 7 days, but Home Screen
  apps are exempt. The app also asks iOS to keep its storage (`navigator.storage.persist`).
- Deleting the Home Screen icon, or *Settings → Safari → Clear History and Website
  Data*, deletes the list. There is no backup and no sync, by design.
