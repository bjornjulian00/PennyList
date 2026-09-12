# ListEase

A grocery list for one phone. Tap an item to tick it off, ticked items sink to the bottom,
and it keeps working in the shop with no signal. Installs to the iOS home screen.

Node's standard library only, so there is nothing to `npm install` and nothing to keep
patched. Caddy does HTTPS and the password; fail2ban handles anyone knocking.

## Try it locally

```sh
npm start                   # http://localhost:8080
npm test                    # 15 checks against a throwaway server
```

## Put it on the VPS

```sh
# 1. Node and Caddy (see caddyserver.com/docs/install for their apt repo)
sudo apt install -y nodejs caddy

# 2. the app: systemd invents its user and makes /var/lib/listease for the list
sudo git clone https://github.com/bjornjulian00/ListEase2.git /srv/listease
sudo cp /srv/listease/deploy/listease.service /etc/systemd/system/
sudo systemctl enable --now listease

# 3. the password, the certificate and the domain
caddy hash-password                                    # paste the hash into the Caddyfile
sudoedit /srv/listease/deploy/Caddyfile                # set your domain and that hash
sudo cp /srv/listease/deploy/Caddyfile /etc/caddy/Caddyfile
sudo systemctl reload caddy
```

That is the whole deployment. Caddy gets the certificate on first request and renews it
by itself, so there is no certbot and no cron.

Open the site on the phone, enter the password once, then Share → *Add to Home Screen*.

### Locking out guessers (optional)

```sh
sudo cp /srv/listease/deploy/fail2ban-filter.conf /etc/fail2ban/filter.d/listease.conf
sudo cp /srv/listease/deploy/fail2ban-jail.conf /etc/fail2ban/jail.d/listease.conf
sudo systemctl restart fail2ban
fail2ban-regex /var/log/caddy/listease.log /etc/fail2ban/filter.d/listease.conf
```

That last line checks the filter against your own log: get one password wrong on purpose
first, and it should report one match. Needs fail2ban 0.10 or newer to ban IPv6.

### Updating

```sh
cd /srv/listease && sudo git pull && sudo systemctl restart listease
```

The phone picks up a new version the second time it is opened.

## Day to day

| | |
|---|---|
| Your list | `/var/lib/listease/list.json` - the only thing worth backing up |
| Change the password | `caddy hash-password`, paste into `/etc/caddy/Caddyfile`, reload caddy |
| Logs | `journalctl -u listease -f` and `/var/log/caddy/listease.log` |

## How it works

The phone owns the list. It keeps it in `localStorage`, draws from there the moment the app
opens, and PUTs the whole list to the server after every change. If there is no signal the
header says *not saved* and it tries again when the signal, or the app, comes back. The
server never parses the list: it hands the file over on GET and writes it on PUT, which is
why an item is only `{"text": "Milk", "done": false}` and the file is readable by hand.

Last write wins, which is correct for one phone and wrong for two. If you ever add an iPad,
that is the part to revisit.

## Files

```
server.js                  serve the app, keep the list        (103 lines)
public/index.html          the whole app: markup, styles, logic (255 lines)
public/sw.js               opens the app without a signal       (25 lines)
public/icon-180.png        the home screen icon
tools/smoke.js             npm test
deploy/                    systemd unit, Caddyfile, fail2ban
```
