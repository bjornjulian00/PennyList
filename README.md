# Pennylist

One list, on one iPhone. Tap an item to tick it off, ticked items sink to the bottom,
and it works with no signal. Installs to the Home Screen.

The list never leaves the phone. The host hands out six static files, behind a password,
and nothing else.

## Files

```
public/.htaccess           the whole server config: password, HTTPS, security headers
public/index.html          the page
public/app.js              the app: add, tick, delete, save to the phone
public/style.css           how it looks, light and dark
public/sw.js               keeps every file on the phone so it opens offline
public/manifest.json       name and icon for the Home Screen
public/icon-180.png        the icon
```

## Put it online (OVH Starter web hosting)

Plain shared hosting is all this needs: Apache serving files. No CMS, no database,
no PHP code of our own.

1. **No WordPress.** When ordering, don't pick a module. If WordPress got installed
   anyway, remove it in the OVH Control Panel (Web Cloud → Hosting plans → your plan →
   *Modules in 1 click*), delete its database under *Databases*, and empty `www/`.
2. **HTTPS.** In the same plan, under *Multisite*, make sure your domain points at
   `www/` and has SSL (Let's Encrypt, free) turned on.
3. **The password file.** On your computer (macOS has `htpasswd` built in):

   ```sh
   htpasswd -cB .htpasswd me          # "me" is the username; it asks for a password
   ```

   Pick a long password; your phone will remember it.
4. **Point the config at it.** In `public/.htaccess`, change `LOGIN` in
   `/home/LOGIN/.htpasswd` to your FTP login (shown under the *FTP-SSH* tab).
5. **Upload** over SFTP (or FTPS, never plain FTP), using the details from the *FTP-SSH* tab:
   - `.htpasswd` into your home folder, next to `www/`, **not** inside it
   - everything in `public/`, including the hidden `.htaccess`, into `www/`
     (replace OVH's placeholder `index.html`)
6. Open `https://your.domain` in Safari on the phone, enter the password, then
   Share → *Add to Home Screen*. Open the Home Screen app once while online so it can
   store its files (it may ask for the password again; it has its own storage). After
   that it opens from the icon and works with no signal.

Check it from a computer:

```sh
curl -sI https://your.domain/               # 401 and the security headers
curl -sI -u me https://your.domain/         # 200 once you type the password
curl -sI http://your.domain/                # 301 to https
```

If the site shows a 500 error, the `AuthUserFile` path is wrong: use the full home
path from the *FTP-SSH* tab.

## Changing the app

Edit the files, bump `VERSION` at the top of `public/sw.js`, and upload the changed
files to `www/`. The phone notices `sw.js` changed, downloads the files once, and shows
the new version the next time it opens. If you forget to bump `VERSION`, the phone keeps
the old files.

To try it on a computer: `python3 -m http.server -d public 8080`, then open
http://localhost:8080 (no password or headers locally; service workers are allowed on
localhost without HTTPS).

## Why it is built this way

**The list lives on the phone, in `localStorage`, not in a cookie.** Both stay on the
device, but a browser attaches every cookie to every request it sends to the site, so a
cookie would carry your whole list to the server each time the app checks for an
update. That is the opposite of a clean network footprint, and cookies are also capped at
about 4 KB. `localStorage` is only ever read by the page itself and never sent anywhere.
The list is plain json: `[{"text":"Milk","done":false}]`.

**No app server, just a web host and a password.** There used to be a Node server
with a `/api/list` endpoint storing the list on disk. With the data on the phone there
is nothing for code on the server to do, so it is gone. Shared hosting means OVH patches
the operating system and Apache, not you. The `.htaccess` asks for a password before
handing out any file, only ever over HTTPS (plain http is redirected first), refuses
anything but GET and HEAD, and hides dotfiles and folder listings. The password protects
the app from strangers; your list is not on the server either way.

**Almost no network traffic.** On install, `sw.js` stores every file on the phone.
After that the app opens entirely from the phone; the only request it makes is iOS
checking whether `sw.js` changed, which is answered with a few hundred bytes (or
refused, if iOS has forgotten the password, in which case the app simply keeps the
version it has). No fonts, no analytics, no third-party anything.

**Strict security headers** (all in `public/.htaccess`, each one commented):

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
