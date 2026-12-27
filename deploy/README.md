# Despliegue en 143.47.52.87

El acceso al servidor es con el usuario **`ubuntu`** (`ssh ubuntu@143.47.52.87`), que ya
está en el grupo `docker`: ningún comando de este documento necesita `sudo`, ni los de la
web ni los del proxy, que también corre en Docker. No se entra como `root`. La máquina es
**aarch64 (ARM)**, así que la imagen se construye nativamente en arm64 — otra razón para no
construirla fuera del servidor.

## Cómo llega una visita hasta la web

```
visitante ──HTTPS──> Caddy (contenedor `caddy`, red de host, :80 y :443)
                       └──> 127.0.0.1:3001 ──> contenedor `web-swarthy` (:3000)
```

- **El proxy es Caddy, no nginx.** Vive en `/opt/proxy/` (su `compose.yaml`, su `Dockerfile`
  —una imagen propia con el plugin de rate limit— y el `Caddyfile` de todo el servidor) y
  atiende también a n8n, la radio y los paneles. Saca y renueva solo los certificados: no
  hay certbot. nginx no está en uso.
- El contenedor de la web escucha en el `3000` y lo publica **sólo en el loopback del host**
  (`127.0.0.1:3001`): desde fuera no se llega a él si no es a través de Caddy.
- El bloque de este dominio está copiado en [`Caddyfile.djswarthy`](./Caddyfile.djswarthy),
  como referencia. El Caddyfile real no es de este repo y **el despliegue nunca lo toca**.

## Prerequisitos en el servidor

1. DNS: `djswarthy.es` y `www.djswarthy.es` con A-record apuntando a `143.47.52.87`. Caddy
   no puede emitir el certificado hasta que resuelvan.
2. El stack del proxy (`/opt/proxy`) levantado.
3. Tener libre el puerto `3001` en el loopback del host (`127.0.0.1`). Es el que publica el
   contenedor y al que Caddy hace `reverse_proxy`:
   ```
   ss -ltnp | grep 127.0.0.1:3001
   ```
   Si ya está ocupado, cambia el mapeo en `docker-compose.yml` (`services.web.ports`),
   el `reverse_proxy` del bloque en el Caddyfile y la variable `HEALTH_URL`.

## Primer despliegue

```bash
ssh ubuntu@143.47.52.87
cd /opt/   # es donde viven el resto de stacks (proxy, n8n-stack, vaul, swarthy-twitchbot)
git clone https://github.com/fjhornero/web-swarthy.git
cd web-swarthy

# build + levantar
docker compose build
docker compose up -d
curl -fsS http://127.0.0.1:3001/api/health   # {"ok":true}
```

Después, el bloque del dominio en el Caddyfile: ver *Cambios en el proxy*.

## Despliegue automático (GitHub Actions)

Cada push a `main` dispara `.github/workflows/deploy.yml`: primero corre el CI
(lint + tipos + tests + auditoría + build) y, sólo si pasa, entra por SSH a este servidor
y hace el build de la imagen **aquí mismo**. No hay registry: la imagen se construye y se
queda en `143.47.52.87`.

Secuencia exacta en el servidor:

1. `git fetch --prune origin` y `git reset --hard <sha-del-push>`
2. `docker compose build`
3. `docker compose up -d --remove-orphans`
4. Sondea `http://127.0.0.1:3001/api/health` cada 3s hasta 90s
5. Si no responde: vuelca los últimos 80 logs, hace `git reset --hard` al commit
   anterior, reconstruye, y el workflow falla en rojo

Es decir, una web rota nunca se queda publicada.

### Secrets a crear en GitHub

En `Settings -> Secrets and variables -> Actions -> New repository secret`:

| Secret | Valor |
| --- | --- |
| `DEPLOY_HOST` | `143.47.52.87` |
| `DEPLOY_USER` | `ubuntu` (ya está en el grupo `docker`, no necesita sudo) |
| `DEPLOY_PATH` | `/opt/web-swarthy` |
| `DEPLOY_SSH_KEY` | clave **privada** ed25519 sin passphrase, entera con cabecera y pie |
| `DEPLOY_SSH_KNOWN_HOSTS` | salida de `ssh-keyscan 143.47.52.87` |
| `DEPLOY_PORT` | opcional, sólo si SSH no escucha en el 22 |

Y opcionalmente, en la pestaña *Variables*, `HEALTH_URL` si cambias el puerto
publicado en `docker-compose.yml`.

### Generar la clave de despliegue

En tu máquina (no reutilices tu clave personal):

```bash
ssh-keygen -t ed25519 -C "github-actions-web-swarthy" -f ~/.ssh/web_swarthy_deploy -N ""

# autorizarla en el servidor
ssh-copy-id -i ~/.ssh/web_swarthy_deploy.pub ubuntu@143.47.52.87

# el contenido de estos dos comandos es lo que pegas en los secrets
cat ~/.ssh/web_swarthy_deploy        # -> DEPLOY_SSH_KEY
ssh-keyscan 143.47.52.87             # -> DEPLOY_SSH_KNOWN_HOSTS
```

> **Si cambias de servidor, regenera `DEPLOY_SSH_KNOWN_HOSTS`.** Es el error más fácil de
> cometer: al migrar de máquina se actualizan `DEPLOY_HOST`/`DEPLOY_USER`/`DEPLOY_PATH`,
> se olvida el `known_hosts`, y el despliegue muere con un escueto
> `Host key verification failed` (exit 255) sin llegar a ejecutar nada. El paso
> *Comprobar acceso al servidor* del workflow detecta ahora ese caso y lo dice.

Para actualizarlo desde la línea de comandos:

```bash
ssh-keyscan 143.47.52.87 | gh secret set DEPLOY_SSH_KNOWN_HOSTS
```

### Requisitos en el servidor antes del primer push

```bash
ssh ubuntu@143.47.52.87
cd /opt/web-swarthy
git remote -v                 # debe ser HTTPS: https://github.com/fjhornero/web-swarthy.git
git checkout main
ls -la .env.local             # TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID y,
                              # opcionalmente, SPOTIFY_CLIENT_ID/SECRET
                              # (plantilla en .env.example)
which curl || apt-get install -y curl
```

`.env.local` está en `.gitignore`, así que `git reset --hard` no lo toca: se
queda entre despliegues.

**El remote tiene que ser HTTPS, no SSH.** El repo es público, así que por HTTPS se lee
sin credenciales de ningún tipo. Con un remote `git@github.com:...` el usuario `ubuntu`
necesitaría su propia clave privada y su propio `known_hosts` con github.com — y si le
faltan, el despliegue revienta a mitad del script remoto con un `Host key verification
failed` que parece del servidor pero en realidad es de github.com. Para corregirlo:

```bash
git -C /opt/web-swarthy remote set-url origin https://github.com/fjhornero/web-swarthy.git
```

El paso *Comprobar acceso al servidor* del workflow verifica esto antes de tocar nada.

### Lanzarlo a mano

Actions -> Deploy -> *Run workflow*. Útil para redesplegar sin commit nuevo.

## Actualizaciones manuales

```bash
ssh ubuntu@143.47.52.87
cd /opt/web-swarthy
git pull
docker compose build
docker compose up -d
```

El paso `up -d` sólo recrea el contenedor si la imagen cambió. Si quieres forzar:

```bash
docker compose up -d --force-recreate
```

## Cambios en el proxy

El despliegue automático sólo reconstruye el contenedor de la web: **no toca Caddy**. Un
cambio en `deploy/Caddyfile.djswarthy` no llega a producción hasta que se lleva a mano al
bloque `djswarthy.es` de `/opt/proxy/Caddyfile`.

El Caddyfile lleva `admin off`, así que **no hay recarga en caliente**: aplicar un cambio
es reiniciar el contenedor, y eso corta unos segundos **todos** los sitios del servidor.
Por eso se valida antes, con la misma imagen (es la que trae el plugin `rate_limit`):

```bash
cd /opt/proxy
cp -p Caddyfile "Caddyfile.bak-$(date +%Y%m%d-%H%M%S)"   # para volver atrás
# …editar el bloque de djswarthy.es…

docker run --rm -v /opt/proxy/Caddyfile:/etc/caddy/Caddyfile:ro caddy-ratelimit:local \
  caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile

docker restart caddy
curl -sI https://djswarthy.es/ | head -1    # HTTP/2 200
```

Si `caddy validate` falla, no reinicies: Caddy no arrancaría y se caerían todos los
dominios. Si arranca pero algo va mal, restaura la copia y reinicia otra vez.

### Límite de envíos de los formularios

Quien frena el abuso de los formularios es **la aplicación** (`lib/rate-limit.ts`): 3
solicitudes de booking y 5 mensajes de contacto por IP cada 10 minutos. Vive en memoria y
se pone a cero en cada despliegue.

La IP la saca del **último valor de `X-Forwarded-For`**, que es el que escribe Caddy con la
dirección de quien se conecta. No usa `X-Real-IP` (salvo que falte la otra) porque Caddy
reenvía tal cual el que mande el visitante: hasta diciembre de 2026 la app sólo miraba esa
cabecera, que en producción no llegaba nunca, y todos los visitantes compartían un único
cupo.

Caddy no añade hoy ningún límite propio para este dominio. `Caddyfile.djswarthy` trae,
marcados como *Recomendado*, un `rate_limit` que cuenta sólo los POST (10 por minuto e IP)
y un `header_up X-Real-IP`. Son opcionales: el límite de la app funciona sin ellos.

## Vigilancia

En el servidor ya hay un Uptime Kuma (`status.djswarthy.es`). Dos URL que merece la pena
tener en él:

| Monitor | URL | Qué detecta |
| --- | --- | --- |
| Web | `https://djswarthy.es/api/health` | El contenedor o el proxy han caído. |
| Feeds de música | `https://djswarthy.es/api/health/feeds` | YouTube o SoundCloud han dejado de responder o han cambiado de formato: la portada se quedaría sin sesiones. |

El segundo devuelve **200** si todo va bien y **503** si no, con el motivo en el campo
`problems` del JSON. Basta un monitor de tipo *HTTP(s)* con los códigos aceptados por
defecto (200-299). Como los feeds se refrescan cada hora, un intervalo de 30 minutos y dos
reintentos son de sobra; más frecuencia no detecta nada antes.

```bash
curl -s https://djswarthy.es/api/health/feeds
# {"ok":true,"problems":[],"youtube":{"videos":30,"withDuration":30},"soundcloud":{"tracks":30},"sets":30,"checkedAt":"…"}
```

Uptime Kuma corre en esta misma máquina: si se cae el servidor entero, no avisa nadie. Para
eso hace falta un monitor de fuera.

## Logs y troubleshooting

```bash
docker compose logs -f web                 # logs de la web en vivo
docker compose ps                          # estado del servicio
docker compose exec web sh                 # entrar al contenedor
ss -ltnp | grep 127.0.0.1:3001             # comprobar que el puerto está publicado
curl -fsS http://127.0.0.1:3001/api/health # probar el contenedor sin pasar por Caddy
docker logs --tail 50 caddy                # arranque y errores del proxy
tail -f /opt/proxy/logs/djswarthy.log      # accesos a este dominio (JSON)
```

Si Caddy devuelve 502: no consigue hablar con `127.0.0.1:3001`. Por orden, comprueba que el
contenedor está arriba (`docker compose ps`), que el puerto aparece publicado en el loopback
(`ss -ltnp`) y que el `curl` directo responde. Si el `curl` va pero Caddy no, el problema
está en el `reverse_proxy` del bloque, no en el contenedor.
