# ghostdev_arenaweb · GHOST ARENA ↔ arena.ghostdev.store

Conecta el server con la web:

- **Ranking real:** cada minuto manda a la web los jugadores de `ghostdev_pvp` (puntos, kills, victorias, partidas y stats por modo: Hopouts, Duelo, Crossfire, Facecheck).
- **En vivo:** jugadores conectados, máximo del server y cuántos están en partida.
- **Perfil web:** guarda el Discord de cada personaje para que, al entrar con Discord en la web, el jugador vea su rango y sus stats.
- **Tokens:** recoge los pedidos que el staff aprobó en `arena.ghostdev.store/admin` y se los da al jugador cuando está conectado. Le avisa con una notificación.

No hace falta tocar `ghostdev_pvp`: lee sus tablas (`ghostdev_pvp_players` y `ghostdev_pvp_history`).

## Instalación

1. Copia `ghostdev_arenaweb` a tus resources.
2. En `server.cfg` (ver `install/server.cfg.txt`):
   ```
   set arena_api_key "LA_MISMA_CLAVE_QUE_EN_CLOUDFLARE"
   ensure ghostdev_arenaweb
   ```
3. En Cloudflare → Worker **ghost-arena** → Settings → Variables and Secrets → añade el secreto **`ARENA_SERVER_KEY`** con esa misma clave.
4. Si entregas un item: pega `install/ox_inventory_item.lua` en `ox_inventory/data/items.lua` y copia `install/tokens.png` a `ox_inventory/web/images/`.
5. Reinicia y prueba en la consola del server: `arenaweb test` → debe decir **conexión OK**.

## Qué entrega (config.lua)

```lua
Config.Delivery = {
    type = 'item',      -- 'item' | 'account' | 'custom'
    item = 'tokens',    -- nombre del item si type = 'item'
    account = 'crypto', -- cuenta si type = 'account'
}
```
Con `custom` defines `Config.CustomDeliver(src, cantidad, pedido)` y devuelves `true` si entregó.

## Cómo funciona un pedido

1. El jugador entra con Discord en la web y pide un paquete → **Pendiente**.
2. Paga por ticket en Discord. El staff lo aprueba en `/admin` → **Aprobado · por entregar**.
3. En cuanto ese jugador está conectado (se busca por su Discord), el script le da los tokens → **Entregado**.
   - Si no está conectado, el pedido espera. Se revisa cada 30 s y al cargar personaje.
   - Si no tiene espacio, se le avisa y se vuelve a intentar.
   - Cada entrega se guarda en `ghostdev_arenaweb_deliveries`, así que **nunca se entrega dos veces**, aunque se caiga la conexión con la web.
   - Si falla por otra causa, pasa a **Falló la entrega** y el staff puede darle a Reintentar.

El jugador necesita tener **Discord abierto** al entrar a FiveM para que el server vea su ID de Discord.

## Comandos (consola del server)

| Comando | Qué hace |
|---|---|
| `arenaweb test` | Comprueba la conexión y la clave |
| `arenaweb sync` | Manda el ranking ya |
| `arenaweb ranking` | Muestra cuántos jugadores/partidas ve en ghostdev_pvp |
| `arenaweb entregas` | Revisa pedidos aprobados ya |

## Tablas que crea

- `ghostdev_arenaweb_links` — Discord de cada personaje.
- `ghostdev_arenaweb_deliveries` — pedidos ya entregados (protección contra entregas dobles).
